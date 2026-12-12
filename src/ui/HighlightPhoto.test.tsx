import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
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

  it('leaves the photo undimmed when nothing is highlighted', () => {
    render(<HighlightPhoto highlight={[]} />)
    expect(document.querySelector('.dim')).toBeNull()
    expect(rings()).toEqual([])
  })
})
