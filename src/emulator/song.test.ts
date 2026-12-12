import { describe, expect, it, vi } from 'vitest'
import type { Song } from '../lessons/target.ts'
import { createEmulator, type EmulatorSound } from './emulator.ts'

function setup(song: Song) {
  const sound: EmulatorSound = { drum: vi.fn(), synth: vi.fn() }
  const emulator = createEmulator({ sound, autoClock: false })
  emulator.loadSong(song)
  emulator.play()
  const ticks = (n: number) => {
    for (let i = 0; i < n; i++) emulator.tick()
  }
  return { emulator, sound, ticks }
}

describe('playing a Song in the Emulator', () => {
  it('sets the tempo and plays drum hits with their samples and velocities', () => {
    const { emulator, sound, ticks } = setup({
      bpm: 128,
      drums: [{ track: 2, sample: 12, length: 16, hits: [{ step: 2, velocity: 48 }] }],
      synths: [],
    })
    expect(emulator.state().tempo).toBe(128)
    ticks(2)
    expect(sound.drum).toHaveBeenCalledWith(12, 48)
    expect(emulator.state().drums[1]!.sample).toBe(12)
  })

  it('loops each drum track over its own length', () => {
    const { sound, ticks } = setup({
      bpm: 120,
      drums: [
        { track: 1, sample: 0, length: 16, hits: [{ step: 1, velocity: 96 }] },
        { track: 2, sample: 2, length: 32, hits: [{ step: 1, velocity: 96 }] },
      ],
      synths: [],
    })
    ticks(32)
    expect(vi.mocked(sound.drum).mock.calls.filter(([s]) => s === 0)).toHaveLength(2)
    expect(vi.mocked(sound.drum).mock.calls.filter(([s]) => s === 2)).toHaveLength(1)
  })

  it('plays synth notes for their gate length, then releases them', () => {
    const { sound, ticks } = setup({
      bpm: 120,
      drums: [],
      synths: [
        {
          track: 1,
          chain: [{ length: 16, notes: [{ step: 1, midi: 50, gate: 2, velocity: 96 }] }],
        },
      ],
    })
    ticks(1)
    expect(sound.synth).toHaveBeenLastCalledWith(1, 50, 96)
    ticks(1)
    expect(sound.synth).toHaveBeenCalledTimes(1)
    ticks(1)
    expect(sound.synth).toHaveBeenLastCalledWith(1, 50, 0)
  })

  it('plays chained patterns one after another', () => {
    const { sound, ticks } = setup({
      bpm: 120,
      drums: [],
      synths: [
        {
          track: 2,
          chain: [
            { length: 16, notes: [{ step: 1, midi: 60, gate: 1, velocity: 96 }] },
            { length: 32, notes: [{ step: 17, midi: 67, gate: 1, velocity: 96 }] },
          ],
        },
      ],
    })
    ticks(16 + 17)
    const ons = vi
      .mocked(sound.synth)
      .mock.calls.filter(([, , v]) => v > 0)
      .map(([, note]) => note)
    expect(ons).toEqual([60, 67])
    ticks(16) // the 48-step chain wraps back to pattern 1
    expect(
      vi
        .mocked(sound.synth)
        .mock.calls.filter(([, , v]) => v > 0)
        .map(([, n]) => n),
    ).toEqual([60, 67, 60])
  })

  it('plays chords: several notes on one step', () => {
    const { sound, ticks } = setup({
      bpm: 120,
      drums: [],
      synths: [
        {
          track: 2,
          chain: [
            {
              length: 16,
              notes: [60, 64, 67].map((midi) => ({ step: 1, midi, gate: 8, velocity: 96 })),
            },
          ],
        },
      ],
    })
    ticks(1)
    expect(sound.synth).toHaveBeenCalledTimes(3)
  })

  it('releases held notes when stopped', () => {
    const { emulator, sound, ticks } = setup({
      bpm: 120,
      drums: [],
      synths: [
        {
          track: 1,
          chain: [{ length: 16, notes: [{ step: 1, midi: 50, gate: 8, velocity: 96 }] }],
        },
      ],
    })
    ticks(1)
    emulator.stop()
    expect(sound.synth).toHaveBeenLastCalledWith(1, 50, 0)
  })
})
