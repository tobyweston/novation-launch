/**
 * Where each Control sits on the top-down photo of the Circuit Tracks (`public/media/
 * circuit-tracks-top.jpg`, 1600 × 1418), in that image's pixels. Measured from the photo, so it
 * follows the real panel (staggered knob rows, side columns level with the pads) rather than the
 * rougher positions in the Panel Map. Every Control in the Panel Map has a spot here; a test checks that.
 *
 * Photo: Novation (Focusrite Audio Engineering Ltd.). See docs/image-credits.md.
 */
export type PhotoSpot = { x: number; y: number; w: number; h: number; round?: boolean }

export const PHOTO = { src: 'media/circuit-tracks-top.jpg', width: 1600, height: 1418 }

/** Centres of the ten grid columns, left to right. */
const COL = [152, 296, 430, 564, 698, 832, 966, 1100, 1234, 1378]
const CELL = 118

/** Tops of the button and pad rows. */
const TOP_ROW = 533
const TRACK_ROW = 618
const PAD_ROWS = [762, 896, 1030, 1164]

const cell = (col: number, top: number, h: number): PhotoSpot => ({
  x: COL[col]! - CELL / 2,
  y: top,
  w: CELL,
  h,
})

const knob = (cx: number, cy: number, r: number): PhotoSpot => ({
  x: cx - r,
  y: cy - r,
  w: r * 2,
  h: r * 2,
  round: true,
})

const topButtons = [
  'scales',
  'down',
  'up',
  'step-page',
  'tempo-swing',
  'clear',
  'duplicate',
  'save',
  'projects',
  'shift',
]
const trackButtons = [
  'preset',
  'synth-1',
  'synth-2',
  'midi-1',
  'midi-2',
  'drum-1',
  'drum-2',
  'drum-3',
  'drum-4',
  'patterns',
]
const leftColumn = ['note', 'velocity', 'gate', 'pattern-settings']
const rightColumn = ['mixer', 'fx', 'record', 'play']

/** Macros alternate between the lower row (odd) and the upper row (even). */
const UPPER_KNOBS = 232
const LOWER_KNOBS = 390

export const photoSpots: Record<string, PhotoSpot> = {
  'master-volume': knob(COL[0]!, UPPER_KNOBS, 70),
  ...Object.fromEntries(
    Array.from({ length: 8 }, (_, i) => [
      `macro-${i + 1}`,
      knob(COL[i + 1]!, i % 2 === 0 ? LOWER_KNOBS : UPPER_KNOBS, 70),
    ]),
  ),
  'master-filter': knob(COL[9]!, 392, 80),
  ...Object.fromEntries(topButtons.map((id, col) => [id, cell(col, TOP_ROW, 58)])),
  ...Object.fromEntries(trackButtons.map((id, col) => [id, cell(col, TRACK_ROW, 120)])),
  ...Object.fromEntries(leftColumn.map((id, row) => [id, cell(0, PAD_ROWS[row]!, CELL)])),
  ...Object.fromEntries(rightColumn.map((id, row) => [id, cell(9, PAD_ROWS[row]!, CELL)])),
  ...Object.fromEntries(
    Array.from({ length: 32 }, (_, i) => [
      `pad-${i + 1}`,
      cell((i % 8) + 1, PAD_ROWS[Math.floor(i / 8)]!, CELL),
    ]),
  ),
}

/** The part of the photo the Device fills, without the black border around it. */
export const PHOTO_CROP = { x: 0, y: 12, w: 1532, h: 1358 }
