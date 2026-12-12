import { act, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { createEmulator } from '../emulator/emulator.ts'
import { testCatalog } from '../test/catalog.ts'
import { createFakeDevice } from '../test/fakeDevice.ts'
import { App } from './App.tsx'

const catalog = testCatalog()
let devices = { circuit: createFakeDevice(), emulator: createEmulator({ autoClock: false }) }
const renderApp = () => render(<App catalog={catalog} devices={devices} />)

beforeEach(() => {
  devices = { circuit: createFakeDevice(), emulator: createEmulator({ autoClock: false }) }
  localStorage.clear()
  window.location.hash = '#/learn'
})

describe('switching to the Emulator', () => {
  it('can use the Emulator instead of a Circuit Tracks, and switch back', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Use the emulator' }))
    expect(screen.getByRole('status', { name: 'Device' })).toHaveTextContent('Emulator connected')
    await user.click(screen.getByRole('button', { name: 'Use your Circuit Tracks' }))
    expect(screen.getByRole('status', { name: 'Device' })).toHaveTextContent('Not connected')
  })

  it('remembers the choice', async () => {
    const user = userEvent.setup()
    const { unmount } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Use the emulator' }))
    unmount()
    renderApp()
    expect(screen.getByRole('status', { name: 'Device' })).toHaveTextContent('Emulator connected')
  })

  it('ticks off detected steps from the Emulator', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/third'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Use the emulator' }))
    act(() => devices.emulator.hitDrum(1))
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
  })
})

describe('the Emulator page', () => {
  it('asks you to switch when the Emulator is not in use', () => {
    window.location.hash = '#/emulator'
    renderApp()
    expect(screen.getAllByRole('button', { name: 'Use the emulator' })).toHaveLength(2)
    expect(screen.queryByRole('group', { name: 'Drum 1 steps' })).toBeNull()
  })

  it('programs steps, plays and sets the tempo', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/emulator'
    renderApp()
    await user.click(screen.getAllByRole('button', { name: 'Use the emulator' })[0]!)

    const drum1 = screen.getByRole('group', { name: 'Drum 1 steps' })
    const step1 = within(drum1).getByRole('button', { name: 'Step 1' })
    await user.click(step1)
    expect(step1).toHaveAttribute('aria-pressed', 'true')
    expect(devices.emulator.state().drums[0]!.steps[0]).toBe(true)

    await user.click(screen.getByRole('button', { name: 'Play' }))
    expect(devices.emulator.state().playing).toBe(true)
    act(() => devices.emulator.tick())
    expect(step1).toHaveClass('playing')
    await user.click(screen.getByRole('button', { name: 'Stop' }))

    const tempo = screen.getByRole('spinbutton', { name: 'Tempo (BPM)' })
    await user.clear(tempo)
    await user.type(tempo, '128')
    expect(devices.emulator.state().tempo).toBe(128)
  })

  it('hits drum pads', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/emulator'
    renderApp()
    await user.click(screen.getAllByRole('button', { name: 'Use the emulator' })[0]!)
    const heard: unknown[] = []
    devices.emulator.subscribe((e) => heard.push(e))
    await user.click(screen.getByRole('button', { name: 'Hit Drum 2' }))
    expect(heard).toContainEqual({
      type: 'message',
      message: { type: 'note-on', channel: 10, note: 62, velocity: 100 },
    })
  })
})
