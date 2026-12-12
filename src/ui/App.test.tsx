import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { App } from './App.tsx'

describe('App', () => {
  it('names the app', () => {
    render(<App />)
    expect(
      screen.getByRole('heading', { level: 1, name: 'Circuit Tracks Coach' }),
    ).toBeInTheDocument()
  })

  it('points the learner at the Getting started Path', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 2, name: 'Getting started' })).toBeInTheDocument()
  })
})
