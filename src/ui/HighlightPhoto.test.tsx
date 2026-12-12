import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { REAR_PHOTO, rearControls } from '../panel/circuitTracksRear.ts'
import { HighlightPhoto } from './HighlightPhoto.tsx'

const rings = () =>
  [...document.querySelectorAll('.ring[data-control]')].map((el) => el.getAttribute('data-control'))

describe('HighlightPhoto', () => {
  it('rings the named Controls and says what to look for', () => {
    render(<HighlightPhoto highlight={['shift', 'pad-17', 'macro-1']} />)
    expect(rings()).toEqual(['shift', 'pad-17', 'macro-1'])
    expect(
      screen.getByRole('img', { name: 'Circuit Tracks panel. Look for: Shift, Pad 17, Macro 1' }),
    ).toBeInTheDocument()
  })

  it('dims the rest of the photo through a mask with a hole for each Control', () => {
    render(<HighlightPhoto highlight={['shift', 'pad-17']} />)
    const dim = document.querySelector('.dim')!
    const mask = document.querySelector('mask')!
    expect(dim.getAttribute('mask')).toBe(`url(#${mask.id})`)
    expect(mask.querySelectorAll('[fill="black"]')).toHaveLength(2)
  })

  it('shows the back of the Device for sockets and the power button', () => {
    render(<HighlightPhoto highlight={['usb-c', 'power-button']} />)
    expect(rings()).toEqual(['usb-c', 'power-button'])
    expect(
      screen.getByRole('img', {
        name: 'Back of the Circuit Tracks. Look for: USB-C port, Power button',
      }),
    ).toBeInTheDocument()
    expect(screen.getAllByRole('img')).toHaveLength(1)
  })

  it('zooms the rear photo in on the sockets, staying inside it', () => {
    for (const id of ['power-button', 'sync-out', 'input-1']) {
      const { unmount } = render(<HighlightPhoto highlight={[id]} />)
      const [x, , width] = screen.getByRole('img').getAttribute('viewBox')!.split(' ').map(Number)
      const spot = rearControls[id]!
      expect(width).toBe(900)
      expect(x).toBeGreaterThanOrEqual(0)
      expect(x! + width!).toBeLessThanOrEqual(REAR_PHOTO.width)
      expect(spot.x).toBeGreaterThanOrEqual(x!)
      expect(spot.x + spot.w).toBeLessThanOrEqual(x! + width!)
      unmount()
    }
  })

  it('shows both photos when a Step names Controls on both', () => {
    render(<HighlightPhoto highlight={['master-volume', 'headphones']} />)
    expect(screen.getAllByRole('img')).toHaveLength(2)
    expect(rings()).toEqual(['headphones', 'master-volume'])
  })

  it('leaves the photo undimmed when nothing is highlighted', () => {
    render(<HighlightPhoto highlight={[]} />)
    expect(document.querySelector('.dim')).toBeNull()
    expect(rings()).toEqual([])
  })
})
