import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createEmulator } from '../emulator/emulator.ts'
import { testCatalog } from '../test/catalog.ts'
import { createFakeDevice } from '../test/fakeDevice.ts'
import { App } from './App.tsx'

const catalog = testCatalog()
let device = createFakeDevice()
let preview = createEmulator({ autoClock: false })
const renderApp = () => render(<App catalog={catalog} device={device} preview={preview} />)

beforeEach(() => {
  device = createFakeDevice()
  preview = createEmulator({ autoClock: false })
  localStorage.clear()
  window.location.hash = ''
})

describe('App with the bundled packs', () => {
  it('shows the Getting started Path', () => {
    render(<App device={device} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Novation Launch' })).toBeInTheDocument()
    const path = screen.getByRole('region', { name: 'Getting started' })
    expect(within(path).getByRole('listitem', { name: /Unboxing/ })).toBeInTheDocument()
  })
})

describe('Panel reference page', () => {
  it('shows the whole panel with every Control labelled', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('link', { name: 'Panel reference' }))
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Panel reference' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Master Filter', { selector: 'text' })).toBeInTheDocument()
  })

  it('names a control and its Shift function when you click it', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/panel'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Pattern Settings' }))
    expect(screen.getByRole('status', { name: 'Selected control' })).toHaveTextContent(
      'Pattern Settings. With Shift: Probability',
    )
    expect(document.querySelector('[data-control="pattern-settings"]')).toHaveAttribute(
      'data-highlighted',
      'true',
    )
  })
})

describe('Path view', () => {
  it('lists the lessons with their status and offers the next one', () => {
    renderApp()
    expect(screen.getByRole('listitem', { name: /First lesson/ })).toHaveTextContent('Not started')
    expect(screen.getByRole('link', { name: 'Start: First lesson' })).toHaveAttribute(
      'href',
      '#/lesson/first',
    )
  })
})

describe('Lesson player', () => {
  it('walks through self-tick steps and completes the lesson', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('link', { name: 'Start: First lesson' }))

    expect(
      await screen.findByRole('heading', { level: 2, name: 'First lesson' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument()
    expect(screen.getByText('A', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Look for: Shift/ })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Next: Second lesson' })).toHaveAttribute(
      'href',
      '#/lesson/second',
    )
  })

  it('shows guide links, and loads the video only when asked', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Done' }))

    expect(screen.queryByRole('img', { name: /Circuit Tracks panel/ })).toBeNull()
    expect(screen.getByRole('link', { name: /User guide/ })).toHaveAttribute(
      'href',
      'https://example.com/guide',
    )
    expect(document.querySelector('iframe')).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Watch video' }))
    expect(document.querySelector('iframe')?.src).toBe(
      'https://www.youtube-nocookie.com/embed/abcdefghijk?start=30',
    )
  })

  it('offers fallbacks for detected and applied steps while no device is connected', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/second'
    renderApp()

    expect(screen.getByText(/ticks this off when it detects/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Mark as done' }))

    await user.click(screen.getByRole('button', { name: 'Skip' }))

    expect(screen.getByRole('button', { name: 'Do it for me' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'I did it myself' }))
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
  })

  it('remembers progress across visits', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    const { unmount } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Done' }))
    unmount()

    window.location.hash = ''
    renderApp()
    expect(screen.getByRole('listitem', { name: /First lesson/ })).toHaveTextContent('In progress')
    expect(screen.getByRole('link', { name: 'Continue: First lesson' })).toBeInTheDocument()
  })

  it('can start a lesson again', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Done' }))
    await user.click(screen.getByRole('button', { name: 'Start again' }))
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument()
  })

  it('lists the sources a lesson was based on', () => {
    window.location.hash = '#/lesson/first'
    renderApp()
    const sources = screen.getByRole('region', { name: 'Based on' })
    expect(within(sources).getByRole('link', { name: /Example tutorial/ })).toHaveAttribute(
      'href',
      'https://example.com/video',
    )
  })

  it('says so when a lesson does not exist', () => {
    window.location.hash = '#/lesson/missing'
    renderApp()
    expect(screen.getByText(/couldn't find that lesson/i)).toBeInTheDocument()
  })
})

describe('Progress export and import', () => {
  it('rejects a file that is not a progress file', async () => {
    const user = userEvent.setup()
    renderApp()
    const file = new File(['{"hello": 1}'], 'progress.json', { type: 'application/json' })
    await user.upload(screen.getByLabelText('Import progress'), file)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      /not a Novation Launch progress file/,
    )
  })

  it('imports a progress file', async () => {
    const user = userEvent.setup()
    renderApp()
    const json = JSON.stringify({
      app: 'circuit-tracks-coach',
      exportedAt: '2026-12-12T00:00:00Z',
      progress: { version: 1, lessons: { first: { a: 'done', b: 'done' } } },
    })
    await user.upload(screen.getByLabelText('Import progress'), new File([json], 'p.json'))
    expect(await screen.findByRole('link', { name: 'Start: Second lesson' })).toBeInTheDocument()
    expect(screen.getByRole('listitem', { name: /First lesson/ })).toHaveTextContent('Done')
  })
})

describe('Device connection', () => {
  it('keeps the previous saved device choice', () => {
    localStorage.setItem('circuit-tracks-coach.device', 'emulator')
    render(<App catalog={catalog} />)
    expect(screen.getByRole('button', { name: 'Use your Circuit Tracks' })).toBeInTheDocument()
    expect(localStorage.getItem('novation-launch.device')).toBe('emulator')
  })

  it('offers to connect, and asks the device to connect when clicked', async () => {
    const user = userEvent.setup()
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Connect your Circuit Tracks' }))
    expect(device.connectCalls()).toBe(1)
  })

  it('shows the connection status', () => {
    renderApp()
    act(() => device.setStatus('disconnected'))
    expect(screen.getByRole('status', { name: 'Device' })).toHaveTextContent(/plug in/i)
    act(() => device.setStatus('connected'))
    expect(screen.getByRole('status', { name: 'Device' })).toHaveTextContent(/connected/i)
  })

  it('explains when the browser has no Web MIDI', () => {
    device = createFakeDevice('unsupported')
    renderApp()
    expect(screen.getByRole('status', { name: 'Device' })).toHaveTextContent(/Chrome or Edge/)
  })

  it('ticks off a "device connected" step when the Circuit Tracks connects', () => {
    window.location.hash = '#/lesson/second'
    renderApp()
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
    act(() => device.setStatus('connected'))
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
  })

  it('ticks off a "device connected" step at once if already connected', () => {
    device = createFakeDevice('connected')
    window.location.hash = '#/lesson/second'
    renderApp()
    expect(screen.getByText('Step 2 of 3')).toBeInTheDocument()
  })

  it('ticks off a detected step when the expected MIDI arrives, and not for other MIDI', () => {
    device = createFakeDevice('connected')
    window.location.hash = '#/lesson/third'
    renderApp()
    expect(screen.getByText(/listening/i)).toBeInTheDocument()
    act(() => device.receive({ type: 'note-on', channel: 10, note: 62, velocity: 100 }))
    expect(screen.queryByRole('heading', { name: 'Lesson complete' })).toBeNull()
    act(() => device.receive({ type: 'note-on', channel: 10, note: 60, velocity: 100 }))
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
  })

  it('lets an applied step send its MIDI when connected', async () => {
    const user = userEvent.setup()
    device = createFakeDevice('connected')
    localStorage.setItem(
      'circuit-tracks-coach.progress',
      JSON.stringify({ version: 1, lessons: { second: { 'plug-in': 'done', extra: 'skipped' } } }),
    )
    window.location.hash = '#/lesson/second'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Do it for me' }))
    expect(device.sent).toEqual([{ type: 'cc', channel: 10, controller: 8, value: 0 }])
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
  })
})

describe('Paths and genres', () => {
  it('orders Paths by their order, then title', () => {
    const custom = testCatalog()
    custom.paths.zebra = { ...custom.paths.house!, id: 'zebra', title: 'Zebra', order: 1 }
    render(<App catalog={custom} device={device} />)
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(['Getting started', 'Zebra', 'House'])
  })

  it('lists every Path on the home page, Getting started first', () => {
    renderApp()
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)
    expect(headings).toEqual(['Getting started', 'House'])
    const house = screen.getByRole('region', { name: 'House' })
    expect(within(house).getByRole('link', { name: 'Start: House beat' })).toBeInTheDocument()
  })

  it('links a genre lesson to its Genre Card', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/house-beat'
    renderApp()
    await user.click(screen.getByRole('link', { name: 'About House' }))
    expect(await screen.findByRole('heading', { level: 2, name: 'House' })).toBeInTheDocument()
    expect(screen.getByText('Chicago', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByText('120–128 BPM')).toBeInTheDocument()
    expect(screen.getByText(/Some Artist/)).toHaveTextContent('Some Artist – Some Track (1988)')
    expect(screen.getByRole('link', { name: 'Start: House beat' })).toBeInTheDocument()
  })

  it('says so when a genre does not exist', () => {
    window.location.hash = '#/genre/missing'
    renderApp()
    expect(screen.getByText(/couldn't find that genre/i)).toBeInTheDocument()
  })
})

describe('Hearing the target', () => {
  it('plays the finished parts of a lesson, and stops', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/house-beat'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Hear the finished part' }))
    expect(preview.state().playing).toBe(true)
    expect(preview.state().tempo).toBe(124)
    expect(preview.state().drums[0]!.steps.filter(Boolean)).toHaveLength(4)
    await user.click(screen.getByRole('button', { name: 'Stop' }))
    expect(preview.state().playing).toBe(false)
  })

  it('stops when you leave the lesson', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/house-beat'
    const { unmount } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Hear the finished part' }))
    unmount()
    expect(preview.state().playing).toBe(false)
  })

  it('offers nothing for lessons without a target', () => {
    window.location.hash = '#/lesson/first'
    renderApp()
    expect(screen.queryByRole('button', { name: 'Hear the finished part' })).toBeNull()
  })
})
