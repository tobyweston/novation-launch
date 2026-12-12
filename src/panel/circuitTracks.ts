/**
 * The Circuit Tracks top panel, laid out from the Hardware Overview in the official user guide.
 * Positions are a schematic, not to scale: they keep each Control's place relative to the others
 * (top row of knobs, row of buttons, track buttons, 4 × 8 pad grid, side columns).
 */
import type { PanelControl, PanelMap } from './panelMap.ts'

const button = (
  id: string,
  label: string,
  x: number,
  y: number,
  w: number,
  h: number,
  shift?: string,
) =>
  ({ id, label, shape: 'button', x, y, w, h, ...(shift ? { shift } : {}) }) satisfies PanelControl

const knob = (id: string, label: string, x: number, y: number, size: number): PanelControl => ({
  id,
  label,
  shape: 'knob',
  x,
  y,
  w: size,
  h: size,
})

const COLUMN = 86 // pad pitch, shared by the track buttons above the grid
const GRID_X = 150
const GRID_Y = 274
const PAD = 74

const macros = Array.from({ length: 8 }, (_, i) =>
  knob(`macro-${i + 1}`, `Macro ${i + 1}`, 160 + i * 85, 28, 64),
)

const tracks = [
  'Synth 1',
  'Synth 2',
  'MIDI 1',
  'MIDI 2',
  'Drum 1',
  'Drum 2',
  'Drum 3',
  'Drum 4',
].map((label, i) =>
  button(label.toLowerCase().replace(' ', '-'), label, GRID_X + i * COLUMN, 214, PAD, 36),
)

const pads = Array.from({ length: 32 }, (_, i): PanelControl => ({
  id: `pad-${i + 1}`,
  label: `Pad ${i + 1}`,
  shape: 'pad',
  x: GRID_X + (i % 8) * COLUMN,
  y: GRID_Y + Math.floor(i / 8) * COLUMN,
  w: PAD,
  h: PAD,
}))

export const circuitTracksPanel: PanelMap = {
  width: 1000,
  height: 624,
  controls: [
    knob('master-volume', 'Master Volume', 20, 20, 80),
    ...macros,
    knob('master-filter', 'Master Filter', 880, 10, 100),

    button('scales', 'Scales', 20, 154, 80, 36),
    button('up', 'Up', 120, 154, 50, 36),
    button('down', 'Down', 180, 154, 50, 36),
    button('step-page', 'Step Page', 300, 154, 80, 36),
    button('tempo-swing', 'Tempo/Swing', 420, 154, 80, 36, 'Tap tempo'),
    button('clear', 'Clear', 520, 154, 70, 36, 'Click'),
    button('duplicate', 'Duplicate', 610, 154, 80, 36, 'Mutate'),
    button('save', 'Save', 710, 154, 70, 36, 'Setup'),
    button('projects', 'Projects', 790, 154, 80, 36, 'Packs'),
    button('shift', 'Shift', 900, 154, 80, 36),

    button('preset', 'Preset', 20, 214, 80, 36),
    ...tracks,
    button('patterns', 'Patterns', 900, 214, 80, 36),

    button('note', 'Note', 20, 274, 80, 50),
    button('velocity', 'Velocity', 20, 344, 80, 50),
    button('gate', 'Gate', 20, 414, 80, 50, 'Micro step'),
    button('pattern-settings', 'Pattern Settings', 20, 544, 80, 50, 'Probability'),

    ...pads,

    button('mixer', 'Mixer', 900, 274, 80, 50),
    button('fx', 'FX', 900, 344, 80, 50, 'Sidechain'),
    button('record', 'Record', 900, 474, 80, 50),
    button('play', 'Play', 900, 544, 80, 50),
  ],
}
