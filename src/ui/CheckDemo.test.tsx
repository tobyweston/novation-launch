import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { checks } from '../check/checks.ts'
import { CheckDemo, demos } from './CheckDemo.tsx'

afterEach(() => vi.useRealTimers())

describe('the pictures beside the Device checks', () => {
  it('has one for every check that needs the learner', () => {
    const needed = checks.filter((c) => c.kind !== 'auto').map((c) => c.id)
    expect(Object.keys(demos).sort()).toEqual(needed.sort())
  })

  it('stays still until played, steps through in order, and pauses', () => {
    vi.useFakeTimers()
    render(<CheckDemo frames={demos['track-buttons']!} />)
    expect(screen.getByText('Press Synth 1')).toBeInTheDocument()
    act(() => void vi.advanceTimersByTime(5000))
    expect(screen.getByText('Press Synth 1')).toBeInTheDocument()
    act(() => screen.getByRole('button', { name: 'Play' }).click())
    act(() => void vi.advanceTimersByTime(1100))
    expect(screen.getByText('Press Synth 2')).toBeInTheDocument()
    act(() => screen.getByRole('button', { name: 'Pause' }).click())
    act(() => void vi.advanceTimersByTime(5000))
    expect(screen.getByText('Press Synth 2')).toBeInTheDocument()
  })
})
