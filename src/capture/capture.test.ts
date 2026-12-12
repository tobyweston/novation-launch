import { describe, expect, it } from 'vitest'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { buildCapturePlan, toFixture, type Capture } from './capture.ts'

describe('the capture plan', () => {
  const plan = buildCapturePlan(circuitTracksPanel)

  it('asks for every button and knob on the panel', () => {
    expect(plan.find((a) => a.id === 'press-shift')).toMatchObject({
      label: 'Press Shift',
      control: 'shift',
    })
    expect(plan.find((a) => a.id === 'turn-macro-1')).toMatchObject({
      label: 'Turn Macro 1',
      control: 'macro-1',
    })
    expect(plan.find((a) => a.id === 'turn-master-filter')).toBeDefined()
    const buttons = circuitTracksPanel.controls.filter((c) => c.shape === 'button').length
    const knobs = circuitTracksPanel.controls.filter((c) => c.shape === 'knob').length
    expect(
      plan.filter((a) => a.id.startsWith('press-') || a.id.startsWith('turn-')).length,
    ).toBeGreaterThanOrEqual(buttons + knobs)
  })

  it('includes the actions that answer open questions about the Device', () => {
    const ids = plan.map((a) => a.id)
    expect(ids).toEqual(
      expect.arrayContaining([
        'drum-pad-in-drum-view',
        'synth-pad-in-note-view',
        'switch-project',
        'change-patch',
      ]),
    )
  })

  it('has unique ids', () => {
    expect(new Set(plan.map((a) => a.id)).size).toBe(plan.length)
  })
})

describe('toFixture', () => {
  it('makes a fixture file with the device, time and each capture', () => {
    const captures: Capture[] = [
      { actionId: 'press-shift', label: 'Press Shift', messages: [] },
      {
        actionId: 'turn-master-filter',
        label: 'Turn Master Filter',
        messages: [{ type: 'cc', channel: 16, controller: 74, value: 40 }],
      },
    ]
    const fixture = JSON.parse(
      toFixture(captures, {
        device: 'Circuit Tracks',
        firmware: '1.2.1',
        now: new Date('2026-12-12T10:00:00Z'),
      }),
    )
    expect(fixture).toEqual({
      kind: 'circuit-tracks-coach/midi-captures',
      version: 1,
      device: 'Circuit Tracks',
      firmware: '1.2.1',
      capturedAt: '2026-12-12T10:00:00.000Z',
      captures,
    })
  })
})
