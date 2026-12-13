/**
 * What the pads mean in each of the Device's views, from the user guide: Note View (p.26), Scales
 * View (pp.31–33), Gate View (p.46), Drum Note View (p.62), Patterns View (p.74) and Mixer View
 * (p.82). Only views whose layout we have read are here.
 */
import { padToMidi, ROOTS, SCALES, type Root, type ScaleName } from '../lessons/target.ts'

/** Scales View pads 17–32, in order. */
export const SCALE_NAMES = [
  'Natural Minor',
  'Major',
  'Dorian',
  'Phrygian',
  'Mixolydian',
  'Melodic Minor',
  'Harmonic Minor',
  'Bebop Dorian',
  'Blues',
  'Minor Pentatonic',
  'Hungarian Minor',
  'Ukrainian Dorian',
  'Marva',
  'Todi',
  'Whole Tone',
  'Chromatic',
]

/** The scales whose notes the app knows, by their place in `SCALE_NAMES`. */
export const scaleId = (index: number): ScaleName | undefined => {
  const id = SCALE_NAMES[index]!.toLowerCase().replace(' ', '-')
  return id in SCALES ? (id as ScaleName) : undefined
}

/** Scales View lays the keys out like a piano: pads 9–15 white, 2–7 black. */
const KEY_PADS: Partial<Record<number, Root>> = {
  2: 'C#',
  3: 'D#',
  5: 'F#',
  6: 'G#',
  7: 'A#',
  9: 'C',
  10: 'D',
  11: 'E',
  12: 'F',
  13: 'G',
  14: 'A',
  15: 'B',
}

export const VIEWS = [
  { id: 'overview', name: 'Numbers' },
  { id: 'synth', name: 'Synth notes' },
  { id: 'drum', name: 'Drums' },
  { id: 'scales', name: 'Scales' },
  { id: 'gate', name: 'Gate' },
  { id: 'patterns', name: 'Patterns' },
  { id: 'mixer', name: 'Mixer' },
] as const
export type ViewId = (typeof VIEWS)[number]['id']

/** How a pad is shaded: lit, dimmed, the key itself, or chosen. */
export type Tone = 'lit' | 'dim' | 'root' | 'chosen'
export type ViewState = { view: ViewId; root: Root; scale: number }
export type PadView = {
  labels: Record<string, string>
  tones: Record<string, Tone>
  about: string
}

const pads = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

export function padView({ view, root, scale }: ViewState): PadView {
  const labels: Record<string, string> = {}
  const tones: Record<string, Tone> = {}
  const set = (pad: number, label?: string, tone?: Tone) => {
    if (label) labels[`pad-${pad}`] = label
    if (tone) tones[`pad-${pad}`] = tone
  }
  const steps = () => pads(1, 16).forEach((p) => set(p, String(p)))
  const id = scaleId(scale)
  const keyed = `${root} ${SCALE_NAMES[scale]}`
  const noteName = (midi: number) => ROOTS[midi % 12]!

  if (view === 'overview') {
    for (const p of [1, 5, 9, 13, 17, 21, 25, 29]) set(p, String(p))
    return { labels, tones, about: 'Pads are numbered 1 to 32, left to right, top to bottom.' }
  }
  if (view === 'synth') {
    steps()
    if (!id)
      return {
        labels,
        tones,
        about: `Top two rows: steps. Bottom two: the keyboard. The app doesn’t know ${SCALE_NAMES[scale]}’s notes, so none are named.`,
      }
    for (const p of pads(17, 32)) {
      const name = noteName(padToMidi(p, { name: id, root }, 0))
      set(p, name, name === root ? 'root' : 'lit')
    }
    return {
      labels,
      tones,
      about: `Top two rows: steps. Bottom two: the keyboard in ${keyed}. The bottom row climbs from ${root}; the row above carries on an octave higher.`,
    }
  }
  if (view === 'drum') {
    steps()
    const kit = ['Kick', 'Kick', 'Snare', 'Snare', 'Hat', 'Hat', 'Open', 'Open']
    for (const p of pads(17, 32))
      set(p, kit[p - 17] ?? (p <= 28 ? 'Perc' : 'Tonal'), p % 2 ? 'lit' : 'dim')
    return {
      labels,
      tones,
      about:
        'Top two rows: steps. Bottom two: sixteen samples, one page of four. Factory sounds are grouped like this.',
    }
  }
  if (view === 'scales') {
    const inScale = id ? new Set(SCALES[id].map((n) => (n + ROOTS.indexOf(root)) % 12)) : undefined
    for (const [pad, key] of Object.entries(KEY_PADS)) {
      const member = inScale?.has(ROOTS.indexOf(key!))
      set(Number(pad), key, key === root ? 'root' : member === false ? 'dim' : 'lit')
    }
    for (const unused of [1, 4, 8, 16]) set(unused, undefined, 'dim')
    SCALE_NAMES.forEach((name, i) => set(17 + i, name, i === scale ? 'chosen' : 'dim'))
    return {
      labels,
      tones,
      about: `Top two rows: the key, laid out like a piano. Bottom two: the scale. Now ${keyed}: tap a pad to change it${
        inScale ? '; bright keys are in the scale.' : '.'
      }`,
    }
  }
  if (view === 'gate') {
    steps()
    for (const p of pads(17, 32)) set(p, String(p - 16))
    return {
      labels,
      tones,
      about: 'Top two rows: steps. Bottom two: how many steps the chosen step’s note lasts.',
    }
  }
  if (view === 'patterns') {
    const tracks = ['S1', 'S2', 'M1', 'M2', 'D1', 'D2', 'D3', 'D4']
    for (const p of pads(1, 32)) set(p, `${tracks[(p - 1) % 8]} ${Math.ceil(p / 8)}`)
    return {
      labels,
      tones,
      about:
        'A column per track, a row per pattern: “S1 2” is Synth 1, pattern 2. The arrows show patterns 5 to 8.',
    }
  }
  for (const p of pads(17, 32)) set(p, `Sc ${p - 16}`)
  return { labels, tones, about: 'Bottom two rows: Scenes 1 to 16.' }
}
