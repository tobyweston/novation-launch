import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { PanelView } from './PanelView.tsx'

const highlighted = () =>
  [...document.querySelectorAll('[data-control][data-highlighted="true"]')].map((el) =>
    el.getAttribute('data-control'),
  )

describe('PanelView', () => {
  it('draws every Control on the panel', () => {
    render(<PanelView />)
    expect(document.querySelectorAll('[data-control]')).toHaveLength(70)
  })

  it('highlights the named Controls and says what to look for', () => {
    render(<PanelView highlight={['shift', 'pad-17']} />)
    expect(highlighted()).toEqual(['shift', 'pad-17'])
    expect(
      screen.getByRole('img', { name: 'Circuit Tracks panel. Look for: Shift, Pad 17' }),
    ).toBeInTheDocument()
  })

  it('can show every label, for a reference view', () => {
    render(<PanelView showLabels />)
    expect(screen.getByText('Master Filter', { selector: 'text' })).toBeInTheDocument()
    expect(screen.getByText('Probability', { selector: 'text' })).toBeInTheDocument()
  })
})
