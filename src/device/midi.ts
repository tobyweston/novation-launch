/**
 * MIDI codec: typed messages to bytes and back. Pure, with no browser APIs, so it is shared by the
 * Web MIDI backend, the Emulator and the tests. Channels are 1–16, as musicians and the Circuit
 * Tracks Programmer's Reference Guide number them.
 */

export type ChannelMessage =
  | { type: 'note-on'; channel: number; note: number; velocity: number }
  | { type: 'note-off'; channel: number; note: number; velocity: number }
  | { type: 'poly-pressure'; channel: number; note: number; pressure: number }
  | { type: 'cc'; channel: number; controller: number; value: number }
  | { type: 'program-change'; channel: number; program: number }
  | { type: 'channel-pressure'; channel: number; pressure: number }
  | { type: 'pitch-bend'; channel: number; value: number }

export type SystemMessage =
  | { type: 'song-position'; beats: number }
  | { type: 'clock' }
  | { type: 'start' }
  | { type: 'continue' }
  | { type: 'stop' }
  | { type: 'active-sensing' }
  | { type: 'reset' }
  /** The bytes between F0 and F7, not including them. */
  | { type: 'sysex'; data: number[] }

export type MidiMessage = ChannelMessage | SystemMessage

const STATUS = {
  'note-off': 0x80,
  'note-on': 0x90,
  'poly-pressure': 0xa0,
  cc: 0xb0,
  'program-change': 0xc0,
  'channel-pressure': 0xd0,
  'pitch-bend': 0xe0,
} as const

const REALTIME: Record<number, SystemMessage['type']> = {
  0xf8: 'clock',
  0xfa: 'start',
  0xfb: 'continue',
  0xfc: 'stop',
  0xfe: 'active-sensing',
  0xff: 'reset',
}
const REALTIME_BYTE = Object.fromEntries(
  Object.entries(REALTIME).map(([b, t]) => [t, Number(b)]),
) as Record<string, number>

function check(name: string, value: number, min: number, max: number): number {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`MIDI ${name} must be an integer ${min}–${max}, got ${value}`)
  }
  return value
}
const data = (name: string, value: number) => check(name, value, 0, 127)

export function encodeMidi(message: MidiMessage): number[] {
  switch (message.type) {
    case 'note-on':
    case 'note-off':
      return [status(message), data('note', message.note), data('velocity', message.velocity)]
    case 'poly-pressure':
      return [status(message), data('note', message.note), data('pressure', message.pressure)]
    case 'cc':
      return [status(message), data('controller', message.controller), data('value', message.value)]
    case 'program-change':
      return [status(message), data('program', message.program)]
    case 'channel-pressure':
      return [status(message), data('pressure', message.pressure)]
    case 'pitch-bend': {
      const value = check('pitch-bend value', message.value, 0, 16383)
      return [status(message), value & 0x7f, value >> 7]
    }
    case 'song-position': {
      const beats = check('song position', message.beats, 0, 16383)
      return [0xf2, beats & 0x7f, beats >> 7]
    }
    case 'sysex':
      message.data.forEach((b) => check('sysex data byte', b, 0, 127))
      return [0xf0, ...message.data, 0xf7]
    default:
      return [REALTIME_BYTE[message.type]!]
  }
}

function status(message: ChannelMessage): number {
  return STATUS[message.type] | (check('channel', message.channel, 1, 16) - 1)
}

/** How many data bytes follow each channel status nibble. */
const DATA_LENGTH: Record<number, number> = {
  0x8: 2,
  0x9: 2,
  0xa: 2,
  0xb: 2,
  0xc: 1,
  0xd: 1,
  0xe: 2,
}

function decodeChannel(statusByte: number, d: number[]): ChannelMessage {
  const channel = (statusByte & 0x0f) + 1
  switch (statusByte >> 4) {
    case 0x8:
      return { type: 'note-off', channel, note: d[0]!, velocity: d[1]! }
    case 0x9:
      return d[1] === 0
        ? { type: 'note-off', channel, note: d[0]!, velocity: 0 }
        : { type: 'note-on', channel, note: d[0]!, velocity: d[1]! }
    case 0xa:
      return { type: 'poly-pressure', channel, note: d[0]!, pressure: d[1]! }
    case 0xb:
      return { type: 'cc', channel, controller: d[0]!, value: d[1]! }
    case 0xc:
      return { type: 'program-change', channel, program: d[0]! }
    case 0xd:
      return { type: 'channel-pressure', channel, pressure: d[0]! }
    default:
      return { type: 'pitch-bend', channel, value: d[0]! | (d[1]! << 7) }
  }
}

export type MidiParser = { feed(bytes: ArrayLike<number>): MidiMessage[] }

/**
 * A streaming parser. Handles running status, realtime bytes anywhere (including inside SysEx),
 * and messages split across chunks. Keeps state between calls to `feed`.
 */
export function createMidiParser(): MidiParser {
  let runningStatus: number | undefined
  let pending: number[] = []
  let sysex: number[] | undefined

  return {
    feed(bytes) {
      const out: MidiMessage[] = []
      for (let i = 0; i < bytes.length; i++) {
        const byte = bytes[i]! & 0xff

        if (byte >= 0xf8) {
          const type = REALTIME[byte]
          if (type) out.push({ type } as SystemMessage)
          continue
        }

        if (sysex) {
          if (byte === 0xf7) {
            out.push({ type: 'sysex', data: sysex })
            sysex = undefined
            continue
          }
          if (byte < 0x80) {
            sysex.push(byte)
            continue
          }
          sysex = undefined // interrupted by another status byte: drop it and read that byte below
        }

        if (byte === 0xf0) {
          sysex = []
          runningStatus = undefined
          pending = []
          continue
        }

        if (byte >= 0x80) {
          runningStatus = byte === 0xf2 || byte < 0xf0 ? byte : undefined
          pending = []
          continue
        }

        if (runningStatus === undefined) continue // stray data byte

        pending.push(byte)
        const needed = runningStatus === 0xf2 ? 2 : DATA_LENGTH[runningStatus >> 4]!
        if (pending.length < needed) continue

        if (runningStatus === 0xf2) {
          out.push({ type: 'song-position', beats: pending[0]! | (pending[1]! << 7) })
          runningStatus = undefined
        } else {
          out.push(decodeChannel(runningStatus, pending))
        }
        pending = []
      }
      return out
    },
  }
}

/** Parse a complete chunk of bytes with a fresh parser. */
export function parseMidi(bytes: ArrayLike<number>): MidiMessage[] {
  return createMidiParser().feed(bytes)
}
