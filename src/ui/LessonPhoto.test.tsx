import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { LessonPhoto } from './LessonPhoto.tsx'

const rings = () =>
  [...document.querySelectorAll('.ring[data-control]')].map((el) => el.getAttribute('data-control'))

describe('LessonPhoto', () => {
  it('rings the named Controls and says what to look for', () => {
    render(<LessonPhoto highlight={['shift', 'pad-17', 'macro-1']} />)
    expect(rings()).toEqual(['shift', 'pad-17', 'macro-1'])
    expect(
      screen.getByRole('img', { name: 'Circuit Tracks panel. Look for: Shift, Pad 17, Macro 1' }),
    ).toBeInTheDocument()
  })

  it('dims the rest of the photo through a mask with a hole for each Control', () => {
    render(<LessonPhoto highlight={['shift', 'pad-17']} />)
    const dim = document.querySelector('.dim')!
    const mask = document.querySelector('mask')!
    expect(dim.getAttribute('mask')).toBe(`url(#${mask.id})`)
    expect(mask.querySelectorAll('[fill="black"]')).toHaveLength(2)
  })

  it('leaves the photo undimmed when nothing is highlighted', () => {
    render(<LessonPhoto highlight={[]} />)
    expect(document.querySelector('.dim')).toBeNull()
    expect(rings()).toEqual([])
  })
})
