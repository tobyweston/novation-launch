/**
 * A Lesson's target: the finished parts, as data, so the app can play what the learner is aiming
 * for. Notes are written as Circuit Tracks keyboard pads (17–32) in the Lesson's scale and key, the
 * same way the instructions describe them, and resolved here to MIDI pitches.
 */
import type { Target } from './schema.ts'

/** Semitone steps of the 7-note scales the Circuit Tracks offers (Scales View, pads 17–23 and 28). */
export const SCALES = {
  'natural-minor': [0, 2, 3, 5, 7, 8, 10],
  major: [0, 2, 4, 5, 7, 9, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  'melodic-minor': [0, 2, 3, 5, 7, 9, 11],
  'harmonic-minor': [0, 2, 3, 5, 7, 8, 11],
  'ukrainian-dorian': [0, 2, 3, 6, 7, 9, 10],
} as const
export type ScaleName = keyof typeof SCALES

export const ROOTS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'] as const
export type Root = (typeof ROOTS)[number]

/** Drum steps tapped in on the Device play at velocity 96 (user guide). */
const DEFAULT_VELOCITY = 96

/**
 * The MIDI note a keyboard pad plays. The bottom row (25–32) climbs the scale from the root, which
 * sits in the octave starting at middle C; the top row (17–24) continues an octave higher.
 */
export function padToMidi(
  pad: number,
  scale: { name: ScaleName; root: Root },
  octave: number,
): number {
  let degree: number
  if (pad >= 25 && pad <= 32) degree = pad - 25
  else if (pad >= 17 && pad <= 24) degree = pad - 17 + 7
  else throw new RangeError(`Pad ${pad} is not on the synth keyboard (pads 17–32)`)
  const intervals = SCALES[scale.name]
  const semitones = intervals[degree % 7]! + 12 * Math.floor(degree / 7)
  return 60 + ROOTS.indexOf(scale.root) + semitones + 12 * octave
}

export type SongDrum = {
  track: number
  sample: number
  length: number
  hits: { step: number; velocity: number }[]
}
export type SongNote = { step: number; midi: number; gate: number; velocity: number }
export type SongSynth = { track: 1 | 2; chain: { length: number; notes: SongNote[] }[] }
export type Song = { bpm: number; drums: SongDrum[]; synths: SongSynth[] }

const DEFAULT_SAMPLES = [0, 2, 4, 6]

export function toSong(target: Target): Song {
  return {
    bpm: target.bpm,
    drums: target.drums.map((d) => ({
      track: d.track,
      sample: d.sample ?? DEFAULT_SAMPLES[d.track - 1]!,
      length: d.length,
      hits: d.hits.map((h) =>
        typeof h === 'number'
          ? { step: h, velocity: DEFAULT_VELOCITY }
          : { step: h.step, velocity: h.velocity ?? DEFAULT_VELOCITY },
      ),
    })),
    synths: target.synths.map((s) => ({
      track: s.track,
      chain: s.chain.map((p) => ({
        length: p.length,
        notes: p.notes.map((n) => ({
          step: n.step,
          midi: padToMidi(n.pad, target.scale!, s.octave),
          gate: n.gate,
          velocity: n.velocity ?? DEFAULT_VELOCITY,
        })),
      })),
    })),
  }
}
