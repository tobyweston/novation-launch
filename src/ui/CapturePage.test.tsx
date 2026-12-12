import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { testCatalog } from '../test/catalog.ts'
import { createFakeDevice } from '../test/fakeDevice.ts'
import { App } from './App.tsx'

let device = createFakeDevice('connected')
const renderApp = () => render(<App catalog={testCatalog()} device={device} />)

beforeEach(() => {
  device = createFakeDevice('connected')
  localStorage.clear()
  window.location.hash = '#/capture'
})

const row = (label: string) => screen.getByRole('listitem', { name: label })

describe('MIDI Capture page', () => {
  it('records what the Device sends for an action, ignoring clock', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(within(row('Turn Master Filter')).getByRole('button', { name: 'Record' }))
    expect(screen.getByRole('img', { name: /Look for: Master Filter/ })).toBeInTheDocument()
    act(() => {
      device.receive({ type: 'clock' })
      device.receive({ type: 'cc', channel: 16, controller: 74, value: 40 })
      device.receive({ type: 'cc', channel: 16, controller: 74, value: 41 })
    })
    await user.click(within(row('Turn Master Filter')).getByRole('button', { name: 'Stop' }))
    expect(row('Turn Master Filter')).toHaveTextContent('2 messages')
    expect(row('Turn Master Filter')).toHaveTextContent('CC 74 on channel 16 (40–41)')
  })

  it('records "no MIDI" when nothing arrives', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(within(row('Press Shift')).getByRole('button', { name: 'Record' }))
    await user.click(within(row('Press Shift')).getByRole('button', { name: 'Stop' }))
    expect(row('Press Shift')).toHaveTextContent('No MIDI')
  })

  it('keeps captures across visits, and counts them', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp()
    await user.click(within(row('Press Shift')).getByRole('button', { name: 'Record' }))
    await user.click(within(row('Press Shift')).getByRole('button', { name: 'Stop' }))
    unmount()
    renderApp()
    expect(row('Press Shift')).toHaveTextContent('No MIDI')
    expect(screen.getByText(/1 of \d+ recorded/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Download captures' })).toBeEnabled()
  })

  it('keeps captures saved under the previous app name', () => {
    localStorage.setItem(
      'circuit-tracks-coach.captures',
      JSON.stringify({
        'press-shift': { actionId: 'press-shift', label: 'Press Shift', messages: [] },
      }),
    )
    renderApp()
    expect(screen.getByText(/1 of \d+ recorded/)).toBeInTheDocument()
    expect(localStorage.getItem('novation-launch.captures')).toBe(
      localStorage.getItem('circuit-tracks-coach.captures'),
    )
  })

  it('asks you to connect first', () => {
    device = createFakeDevice('idle')
    renderApp()
    expect(screen.getByText(/connect your Circuit Tracks/i, { selector: 'p' })).toBeInTheDocument()
  })
})
