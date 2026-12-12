import { render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App.tsx'

describe('App', () => {
  it('names the app', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Circuit Tracks Coach' }),
    ).toBeInTheDocument()
  })

  it('shows the Getting started Path and its lessons from the bundled packs', () => {
    render(<App />)
    const path = screen.getByRole('region', { name: 'Getting started' })
    expect(within(path).getByRole('listitem', { name: /Unboxing/ })).toBeInTheDocument()
  })
})
