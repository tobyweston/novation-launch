import { describe, expect, it } from 'vitest'
import { circuitTracksPanel } from './circuitTracks.ts'

const ids = circuitTracksPanel.controls.map((c) => c.id)

describe('the Circuit Tracks Panel Map', () => {
  it('has unique Control names', () => {
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('has the 32-pad grid, 8 macros and the master controls', () => {
    expect(ids.filter((id) => /^pad-\d+$/.test(id))).toHaveLength(32)
    expect(ids.filter((id) => /^macro-\d$/.test(id))).toHaveLength(8)
    expect(ids).toEqual(expect.arrayContaining(['master-volume', 'master-filter']))
  })

  it('has every button named in the user guide', () => {
    expect(ids).toEqual(
      expect.arrayContaining([
        'synth-1',
        'synth-2',
        'midi-1',
        'midi-2',
        'drum-1',
        'drum-2',
        'drum-3',
        'drum-4',
        'note',
        'velocity',
        'gate',
        'pattern-settings',
        'step-page',
        'scales',
        'patterns',
        'mixer',
        'fx',
        'record',
        'play',
        'preset',
        'up',
        'down',
        'tempo-swing',
        'clear',
        'duplicate',
        'save',
        'projects',
        'shift',
      ]),
    )
  })

  it('numbers the pads left to right, top to bottom', () => {
    const pad = (n: number) => circuitTracksPanel.controls.find((c) => c.id === `pad-${n}`)!
    expect(pad(2).x).toBeGreaterThan(pad(1).x)
    expect(pad(9).y).toBeGreaterThan(pad(1).y)
    expect(pad(9).x).toBe(pad(1).x)
  })

  it('keeps every Control inside the panel without overlaps', () => {
    const { width, height, controls } = circuitTracksPanel
    for (const c of controls) {
      expect(c.x, c.id).toBeGreaterThanOrEqual(0)
      expect(c.y, c.id).toBeGreaterThanOrEqual(0)
      expect(c.x + c.w, c.id).toBeLessThanOrEqual(width)
      expect(c.y + c.h, c.id).toBeLessThanOrEqual(height)
    }
    for (const a of controls)
      for (const b of controls) {
        if (a === b) continue
        const overlap = a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h
        expect(overlap, `${a.id} overlaps ${b.id}`).toBe(false)
      }
  })
})
