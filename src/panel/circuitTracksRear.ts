/**
 * The sockets and power button on the back of the Circuit Tracks: each one's Control name, label
 * and place on the rear photo (`public/media/circuit-tracks-back.jpg`, 1600 × 353), in that
 * image's pixels. Each spot takes in the label printed above the socket. The photo is taken from
 * behind, so the order runs R then L/Mono, and Input 2 then Input 1.
 *
 * Photo: Novation (Focusrite Audio Engineering Ltd.). See docs/image-credits.md.
 */
import type { PhotoSpot } from './circuitTracksPhoto.ts'

export const REAR_PHOTO = {
  src: 'media/circuit-tracks-back.jpg',
  width: 1600,
  height: 353,
}

export const rearControls: Record<string, PhotoSpot & { label: string }> = {
  'power-button': { label: 'Power button', x: 182, y: 238, w: 66, h: 62 },
  'usb-c': { label: 'USB-C port', x: 261, y: 236, w: 69, h: 61 },
  'micro-sd': { label: 'microSD card slot', x: 338, y: 236, w: 85, h: 70 },
  'midi-thru': { label: 'MIDI Thru', x: 428, y: 172, w: 140, h: 116 },
  'midi-out': { label: 'MIDI Out', x: 569, y: 172, w: 135, h: 116 },
  'midi-in': { label: 'MIDI In', x: 714, y: 172, w: 125, h: 116 },
  'sync-out': { label: 'Sync socket', x: 844, y: 197, w: 52, h: 76 },
  'out-right': { label: 'Output R', x: 918, y: 197, w: 77, h: 94 },
  'out-left': { label: 'Output L/Mono', x: 1022, y: 197, w: 79, h: 94 },
  headphones: { label: 'Headphone socket', x: 1129, y: 197, w: 52, h: 76 },
  'input-2': { label: 'Input 2', x: 1202, y: 197, w: 80, h: 94 },
  'input-1': { label: 'Input 1', x: 1309, y: 197, w: 79, h: 94 },
}
