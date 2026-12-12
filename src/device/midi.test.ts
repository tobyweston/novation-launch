import { describe, expect, it } from 'vitest'
import { createMidiParser, encodeMidi, parseMidi, type MidiMessage } from './midi.ts'

const roundTrips: [MidiMessage, number[]][] = [
  [{ type: 'note-on', channel: 1, note: 60, velocity: 100 }, [0x90, 60, 100]],
  [{ type: 'note-on', channel: 10, note: 62, velocity: 1 }, [0x99, 62, 1]],
  [{ type: 'note-off', channel: 2, note: 64, velocity: 0 }, [0x81, 64, 0]],
  [{ type: 'poly-pressure', channel: 1, note: 60, pressure: 30 }, [0xa0, 60, 30]],
  [{ type: 'cc', channel: 16, controller: 74, value: 127 }, [0xbf, 74, 127]],
  [{ type: 'program-change', channel: 16, program: 5 }, [0xcf, 5]],
  [{ type: 'channel-pressure', channel: 3, pressure: 64 }, [0xd2, 64]],
  [{ type: 'pitch-bend', channel: 1, value: 8192 }, [0xe0, 0x00, 0x40]],
  [{ type: 'pitch-bend', channel: 1, value: 16383 }, [0xe0, 0x7f, 0x7f]],
  [{ type: 'song-position', beats: 300 }, [0xf2, 300 & 0x7f, 300 >> 7]],
  [{ type: 'clock' }, [0xf8]],
  [{ type: 'start' }, [0xfa]],
  [{ type: 'continue' }, [0xfb]],
  [{ type: 'stop' }, [0xfc]],
  [{ type: 'active-sensing' }, [0xfe]],
  [{ type: 'reset' }, [0xff]],
  [
    { type: 'sysex', data: [0x00, 0x20, 0x29, 0x01, 0x64, 0x40, 0x00] },
    [0xf0, 0x00, 0x20, 0x29, 0x01, 0x64, 0x40, 0x00, 0xf7],
  ],
]

describe('encodeMidi and parseMidi', () => {
  it.each(roundTrips)('round-trips %o', (message, bytes) => {
    expect(encodeMidi(message)).toEqual(bytes)
    expect(parseMidi(bytes)).toEqual([message])
  })

  it('reads note-on with velocity 0 as note-off', () => {
    expect(parseMidi([0x90, 60, 0])).toEqual([
      { type: 'note-off', channel: 1, note: 60, velocity: 0 },
    ])
  })

  it('refuses to encode values out of range', () => {
    expect(() => encodeMidi({ type: 'cc', channel: 17, controller: 1, value: 1 })).toThrow(
      /channel/,
    )
    expect(() => encodeMidi({ type: 'cc', channel: 1, controller: 128, value: 1 })).toThrow(
      /controller/,
    )
    expect(() => encodeMidi({ type: 'note-on', channel: 1, note: 60, velocity: -1 })).toThrow(
      /velocity/,
    )
    expect(() => encodeMidi({ type: 'sysex', data: [0x80] })).toThrow(/sysex/)
  })
})

describe('createMidiParser', () => {
  it('handles running status', () => {
    expect(parseMidi([0x99, 60, 100, 62, 90, 64, 0])).toEqual([
      { type: 'note-on', channel: 10, note: 60, velocity: 100 },
      { type: 'note-on', channel: 10, note: 62, velocity: 90 },
      { type: 'note-off', channel: 10, note: 64, velocity: 0 },
    ])
  })

  it('handles realtime bytes in the middle of other messages', () => {
    expect(parseMidi([0x90, 60, 0xf8, 100])).toEqual([
      { type: 'clock' },
      { type: 'note-on', channel: 1, note: 60, velocity: 100 },
    ])
  })

  it('keeps messages split across chunks together', () => {
    const parser = createMidiParser()
    expect(parser.feed([0xb0, 74])).toEqual([])
    expect(parser.feed([64])).toEqual([{ type: 'cc', channel: 1, controller: 74, value: 64 }])
  })

  it('keeps SysEx split across chunks together, ignoring realtime inside it', () => {
    const parser = createMidiParser()
    expect(parser.feed([0xf0, 0x00, 0x20])).toEqual([])
    expect(parser.feed([0xf8, 0x29, 0xf7])).toEqual([
      { type: 'clock' },
      { type: 'sysex', data: [0x00, 0x20, 0x29] },
    ])
  })

  it('drops a SysEx interrupted by a new status byte', () => {
    expect(parseMidi([0xf0, 0x01, 0x02, 0x90, 60, 100])).toEqual([
      { type: 'note-on', channel: 1, note: 60, velocity: 100 },
    ])
  })

  it('ignores stray data bytes with no status', () => {
    expect(parseMidi([60, 100, 0xc0, 3])).toEqual([
      { type: 'program-change', channel: 1, program: 3 },
    ])
  })

  it('accepts Uint8Array input, as Web MIDI delivers', () => {
    expect(parseMidi(new Uint8Array([0xfa]))).toEqual([{ type: 'start' }])
  })
})
