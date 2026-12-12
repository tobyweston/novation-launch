import { describe, expect, it } from 'vitest'
import { circuitTracksPanel } from './circuitTracks.ts'
import { REAR_PHOTO, rearControls } from './circuitTracksRear.ts'

describe('the rear photo spots', () => {
  const spots = Object.entries(rearControls)

  it('use names that no top-panel Control has', () => {
    const top = new Set(circuitTracksPanel.controls.map((c) => c.id))
    expect(spots.filter(([id]) => top.has(id))).toEqual([])
  })

  it('stay inside the photo', () => {
    for (const [id, s] of spots) {
      expect(s.x, id).toBeGreaterThanOrEqual(0)
      expect(s.y, id).toBeGreaterThanOrEqual(0)
      expect(s.x + s.w, id).toBeLessThanOrEqual(REAR_PHOTO.width)
      expect(s.y + s.h, id).toBeLessThanOrEqual(REAR_PHOTO.height)
    }
  })

  it('do not overlap', () => {
    for (const [i, [a, p]] of spots.entries())
      for (const [b, q] of spots.slice(i + 1)) {
        const overlap = p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h
        expect(overlap, `${a} overlaps ${b}`).toBe(false)
      }
  })
})
