import { describe, expect, it } from 'vitest'
import { matchesExpectation } from './match.ts'

describe('matchesExpectation', () => {
  it('matches device-connected against a connected status', () => {
    expect(
      matchesExpectation({ type: 'device-connected' }, { type: 'status', status: 'connected' }),
    ).toBe(true)
    expect(
      matchesExpectation({ type: 'device-connected' }, { type: 'status', status: 'disconnected' }),
    ).toBe(false)
  })

  it('matches note-on by channel and note, treating missing fields as "any"', () => {
    const drum1 = {
      type: 'message' as const,
      message: { type: 'note-on' as const, channel: 10, note: 60, velocity: 90 },
    }
    expect(matchesExpectation({ type: 'note-on', channel: 10, note: 60 }, drum1)).toBe(true)
    expect(matchesExpectation({ type: 'note-on', channel: 10 }, drum1)).toBe(true)
    expect(matchesExpectation({ type: 'note-on' }, drum1)).toBe(true)
    expect(matchesExpectation({ type: 'note-on', note: 62 }, drum1)).toBe(false)
    expect(matchesExpectation({ type: 'note-on', channel: 1 }, drum1)).toBe(false)
  })

  it('matches cc and program-change', () => {
    const filter = {
      type: 'message' as const,
      message: { type: 'cc' as const, channel: 16, controller: 74, value: 40 },
    }
    expect(matchesExpectation({ type: 'cc', channel: 16, controller: 74 }, filter)).toBe(true)
    expect(matchesExpectation({ type: 'cc', controller: 71 }, filter)).toBe(false)
    const project = {
      type: 'message' as const,
      message: { type: 'program-change' as const, channel: 16, program: 3 },
    }
    expect(matchesExpectation({ type: 'program-change', channel: 16 }, project)).toBe(true)
    expect(matchesExpectation({ type: 'program-change', program: 4 }, project)).toBe(false)
  })

  it('does not match other message types', () => {
    expect(
      matchesExpectation({ type: 'note-on' }, { type: 'message', message: { type: 'clock' } }),
    ).toBe(false)
  })
})
