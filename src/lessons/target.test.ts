import { describe, expect, it } from 'vitest'
import { padToMidi, toSong } from './target.ts'

describe('padToMidi', () => {
  it('maps the bottom keyboard row to the scale from the root, and the top row an octave up', () => {
    const cMinor = { name: 'natural-minor', root: 'C' } as const
    expect([25, 26, 27, 28, 29, 30, 31, 32].map((p) => padToMidi(p, cMinor, 0))).toEqual([
      60, 62, 63, 65, 67, 68, 70, 72,
    ])
    expect(padToMidi(17, cMinor, 0)).toBe(72)
    expect(padToMidi(24, cMinor, 0)).toBe(84)
  })

  it('starts from the root note and applies the octave offset', () => {
    const dDorian = { name: 'dorian', root: 'D' } as const
    expect(padToMidi(25, dDorian, 0)).toBe(62)
    expect(padToMidi(30, dDorian, 0)).toBe(71) // B natural: Dorian's raised sixth
    expect(padToMidi(19, dDorian, -1)).toBe(65 - 12 + 12) // F above the octave, keyboard one octave down
  })

  it('rejects pads that are not on the keyboard', () => {
    expect(() => padToMidi(16, { name: 'major', root: 'C' }, 0)).toThrow(/keyboard/)
  })
})

describe('toSong', () => {
  it('resolves a target into tempo, drum hits and synth notes', () => {
    const song = toSong({
      bpm: 124,
      scale: { name: 'major', root: 'A' },
      drums: [{ track: 1, sample: 0, length: 16, hits: [1, { step: 5, velocity: 48 }] }],
      synths: [
        { track: 1, octave: -1, chain: [{ length: 32, notes: [{ step: 17, pad: 25, gate: 2 }] }] },
      ],
    })
    expect(song).toEqual({
      bpm: 124,
      drums: [
        {
          track: 1,
          sample: 0,
          length: 16,
          hits: [
            { step: 1, velocity: 96 },
            { step: 5, velocity: 48 },
          ],
        },
      ],
      synths: [
        {
          track: 1,
          chain: [{ length: 32, notes: [{ step: 17, midi: 57, gate: 2, velocity: 96 }] }],
        },
      ],
    })
  })
})
