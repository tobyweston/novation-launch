import { describe, expect, it } from 'vitest'
import { circuitTracksPanel } from './circuitTracks.ts'
import { PHOTO, photoSpots } from './circuitTracksPhoto.ts'

describe('the photo spots', () => {
  it('place every Control in the Panel Map, and nothing else', () => {
    const ids = circuitTracksPanel.controls.map((c) => c.id).sort()
    expect(Object.keys(photoSpots).sort()).toEqual(ids)
  })

  it('stay inside the photo', () => {
    for (const [id, s] of Object.entries(photoSpots)) {
      expect(s.x, id).toBeGreaterThanOrEqual(0)
      expect(s.y, id).toBeGreaterThanOrEqual(0)
      expect(s.x + s.w, id).toBeLessThanOrEqual(PHOTO.width)
      expect(s.y + s.h, id).toBeLessThanOrEqual(PHOTO.height)
    }
  })

  it('do not overlap', () => {
    const spots = Object.entries(photoSpots)
    for (const [i, [a, p]] of spots.entries())
      for (const [b, q] of spots.slice(i + 1)) {
        const overlap = p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h
        expect(overlap, `${a} overlaps ${b}`).toBe(false)
      }
  })
})
