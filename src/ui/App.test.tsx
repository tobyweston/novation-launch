import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act } from 'react'
import { createEmulator } from '../emulator/emulator.ts'
import { STORAGE_KEY } from '../progress/storage.ts'
import { testCatalog } from '../test/catalog.ts'
import { createFakeDevice } from '../test/fakeDevice.ts'
import { App } from './App.tsx'

const catalog = testCatalog()
let device = createFakeDevice()
let preview = createEmulator({ autoClock: false })
const renderApp = () => render(<App catalog={catalog} device={device} preview={preview} />)
const saveProgress = (lessons: Record<string, Record<string, 'done' | 'skipped'>>) =>
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, lessons }))

beforeEach(() => {
  device = createFakeDevice()
  preview = createEmulator({ autoClock: false })
  localStorage.clear()
  window.location.hash = ''
})

describe('Landing page', () => {
  it('introduces the app and starts new learners from the box', () => {
    render(<App device={device} />)
    expect(screen.getByRole('heading', { level: 1, name: 'Launch' })).toBeInTheDocument()
    expect(screen.getByText(/Not made or endorsed by Novation/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start with unboxing' })).toHaveAttribute(
      'href',
      '#/start',
    )
    expect(screen.queryByRole('link', { name: 'Continue learning' })).toBeNull()
  })

  it('offers returning learners the step they left off at', () => {
    saveProgress({ first: { a: 'done' } })
    renderApp()
    expect(screen.getByRole('link', { name: 'Continue learning' })).toHaveAttribute(
      'href',
      '#/lesson/first',
    )
    expect(screen.getByText('First lesson, step 2 of 2')).toBeInTheDocument()
  })

  it('lets you pause the hero video', async () => {
    // jsdom has no media playback.
    vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
    vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue()
    const user = userEvent.setup()
    renderApp()
    const pause = screen.getByRole('button', { name: 'Pause video' })
    await user.click(pause)
    expect(screen.getByRole('button', { name: 'Play video' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

describe('Connect page', () => {
  it('connects the Circuit Tracks, then starts the first lesson', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/start'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Connect Circuit Tracks' }))
    expect(device.connectCalls()).toBe(1)
    act(() => device.setStatus('connected'))
    expect(
      screen.getByRole('heading', { level: 1, name: 'Your Circuit Tracks is connected' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Start the first lesson' })).toHaveAttribute(
      'href',
      '#/lesson/first',
    )
  })

  it('lets you start without connecting', () => {
    window.location.hash = '#/start'
    renderApp()
    expect(
      screen.getByRole('link', { name: 'Not unboxed yet? Start without connecting' }),
    ).toHaveAttribute('href', '#/lesson/first')
  })

  it('explains how to recover when MIDI access is blocked', () => {
    device = createFakeDevice('denied')
    window.location.hash = '#/start'
    renderApp()
    expect(screen.getByText(/Allow it in your browser’s site settings/)).toBeInTheDocument()
  })
})

describe('Your lessons', () => {
  it('shows just one set of lessons when filtered, with its own next lesson', () => {
    saveProgress({ first: { a: 'done' } })
    window.location.hash = '#/learn/house'
    renderApp()
    expect(screen.getByRole('heading', { level: 1, name: 'House' })).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Getting started' })).toBeNull()
    const resume = screen.getByRole('region', { name: 'House beat' })
    expect(within(resume).getByRole('link', { name: 'Start: House beat' })).toBeInTheDocument()
    const filter = screen.getByRole('navigation', { name: 'Lesson sets' })
    expect(within(filter).getByRole('link', { name: 'House' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    expect(within(filter).getByRole('link', { name: 'All' })).toHaveAttribute('href', '#/learn')
  })

  it('says so for an unknown set of lessons', () => {
    window.location.hash = '#/learn/missing'
    renderApp()
    expect(screen.getByText(/no set of lessons at this address/)).toBeInTheDocument()
  })

  it('shows the Getting started Path from the bundled packs', () => {
    window.location.hash = '#/learn'
    render(<App device={device} />)
    const path = screen.getByRole('region', { name: 'Getting started' })
    expect(within(path).getByRole('listitem', { name: /Unboxing/ })).toBeInTheDocument()
  })

  it('leads with one next lesson, and lists every lesson with its status', () => {
    window.location.hash = '#/learn'
    renderApp()
    const resume = screen.getByRole('region', { name: 'First lesson' })
    expect(within(resume).getByRole('link', { name: 'Start: First lesson' })).toHaveAttribute(
      'href',
      '#/lesson/first',
    )
    expect(screen.getByRole('listitem', { name: /First lesson/ })).toHaveTextContent('Not started')
  })

  it('orders Paths: Getting started first, then by order, then title', () => {
    const custom = testCatalog()
    custom.paths.zebra = { ...custom.paths.house!, id: 'zebra', title: 'Zebra', order: 1 }
    window.location.hash = '#/learn'
    const { container } = render(<App catalog={custom} device={device} />)
    const headings = [...container.querySelectorAll('.path h2')].map((h) => h.textContent)
    expect(headings).toEqual(['Getting started', 'Zebra', 'House'])
  })
})

describe('Panel reference page', () => {
  it('shows the photo of the panel with every Control as a button', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/learn'
    renderApp()
    await user.click(screen.getByRole('link', { name: 'Panel reference' }))
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Panel reference' }),
    ).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /Circuit Tracks seen from above/ })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Master Filter' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pad 32' })).toBeInTheDocument()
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
    expect(screen.getByRole('button', { name: 'Pattern Settings' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})

describe('Lesson player', () => {
  it('walks through self-tick steps and completes the lesson', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/learn'
    renderApp()
    await user.click(screen.getAllByRole('link', { name: 'Start: First lesson' })[0]!)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'First lesson' }),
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

  describe('when the step’s button is off screen', () => {
    beforeEach(() => {
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          report: (entries: { intersectionRatio: number }[]) => void
          constructor(report: (entries: { intersectionRatio: number }[]) => void) {
            this.report = report
          }
          observe() {
            this.report([{ intersectionRatio: 0 }])
          }
          disconnect() {}
        },
      )
    })
    afterEach(() => {
      vi.unstubAllGlobals()
    })

    it('puts a copy of it in the step bar, which finishes the step', async () => {
      const user = userEvent.setup()
      window.location.hash = '#/lesson/first'
      renderApp()
      const bar = screen.getByRole('navigation', { name: 'Steps' })

      await user.click(within(bar).getByRole('button', { name: 'Done' }))

      expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()
    })

    it('adds nothing to the bar for a step already finished', async () => {
      const user = userEvent.setup()
      saveProgress({ first: { a: 'done' } })
      window.location.hash = '#/lesson/first'
      renderApp()
      await user.click(screen.getByRole('button', { name: 'Previous step' }))

      const bar = screen.getByRole('navigation', { name: 'Steps' })
      expect(within(bar).queryByRole('button', { name: 'Done' })).not.toBeInTheDocument()
    })
  })

  it('says how long the lesson takes', () => {
    window.location.hash = '#/lesson/first'
    renderApp()
    expect(screen.getByText('Takes about 5 minutes')).toBeInTheDocument()
  })

  it('says how to tell a step worked, and what to try when it does not', () => {
    window.location.hash = '#/lesson/first'
    renderApp()
    expect(screen.getByText("You'll know it's right when")).toBeInTheDocument()
    expect(screen.getByText('the Shift button lights up.')).toBeInTheDocument()
    expect(screen.getByText('Not working?')).toBeInTheDocument()
    expect(screen.getByText(/Nothing lit\?/)).toBeInTheDocument()
  })

  it('shows progress through the steps', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    renderApp()
    const stepA = screen.getByRole('button', { name: 'Step 1: Step A, not done' })
    expect(stepA).toHaveAttribute('aria-current', 'step')
    await user.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.getByRole('button', { name: 'Step 1: Step A, done' })).not.toHaveAttribute(
      'aria-current',
    )
    expect(screen.getByRole('button', { name: 'Step 2: Step B, not done' })).toHaveAttribute(
      'aria-current',
      'step',
    )
  })

  it('moves back and forward between steps without changing progress', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    renderApp()
    expect(screen.getByRole('button', { name: 'Previous step' })).toBeDisabled()

    await user.click(screen.getByRole('button', { name: 'Next step' }))
    expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Step 1: Step A, not done' })).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Previous step' }))
    expect(screen.getByText('Step 1 of 2')).toBeInTheDocument()
  })

  it('jumps to a step from the step strip', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Step 2: Step B, not done' }))
    expect(screen.getByRole('heading', { level: 2, name: 'Step B' })).toBeInTheDocument()
  })

  it('revisits a finished step and carries on from the next unfinished one', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Done' }))
    await user.click(screen.getByRole('button', { name: 'Previous step' }))

    expect(screen.getByText('You’ve done this step')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Done' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Continue' }))
    expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()
  })

  it('shows the tick on the same line as "Lesson complete"', () => {
    saveProgress({ first: { a: 'done', b: 'done' } })
    window.location.hash = '#/lesson/first'
    renderApp()
    const heading = screen.getByRole('heading', { name: 'Lesson complete' })
    expect(heading.querySelector('svg')).not.toBeNull()
  })

  it('can look back at the steps after finishing the lesson', async () => {
    const user = userEvent.setup()
    saveProgress({ first: { a: 'done', b: 'done' } })
    window.location.hash = '#/lesson/first'
    renderApp()
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Previous step' }))
    expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Finish' }))
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
  })

  it('links back to its own set of lessons', () => {
    window.location.hash = '#/lesson/first'
    renderApp()
    expect(screen.getByRole('link', { name: /Getting started, lesson 1 of 3/ })).toHaveAttribute(
      'href',
      '#/learn/getting-started',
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

    expect(screen.getByText(/the app can tick this off for you/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Skip' })).toBeNull()
    await user.click(screen.getByRole('button', { name: 'Mark as done' }))
    expect(screen.queryByText(/Heard it/)).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Skip' }))

    expect(screen.getByRole('button', { name: 'Set it up for me' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'I did it myself' }))
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
  })

  it('remembers progress across visits', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/first'
    const { unmount } = renderApp()
    await user.click(screen.getByRole('button', { name: 'Done' }))
    unmount()

    window.location.hash = '#/learn'
    renderApp()
    expect(screen.getByRole('listitem', { name: /First lesson/ })).toHaveTextContent('In progress')
    expect(screen.getAllByRole('link', { name: 'Continue: First lesson' })).not.toHaveLength(0)
    expect(screen.getByText('Step 2 of 2')).toBeInTheDocument()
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

  it('stays on the lesson when the skip link changes the hash', () => {
    window.location.hash = '#/lesson/first'
    renderApp()
    act(() => {
      window.location.hash = '#main'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('heading', { level: 1, name: 'First lesson' })).toBeInTheDocument()
  })

  it('says so when a lesson does not exist', () => {
    window.location.hash = '#/lesson/missing'
    renderApp()
    expect(screen.getByText(/no lesson at this address/i)).toBeInTheDocument()
  })
})

describe('Progress export and import', () => {
  beforeEach(() => {
    window.location.hash = '#/learn'
  })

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
    expect(
      (await screen.findAllByRole('link', { name: 'Start: Second lesson' })).length,
    ).toBeGreaterThan(0)
    expect(screen.getByRole('listitem', { name: /First lesson/ })).toHaveTextContent('Done')
  })
})

describe('Device connection', () => {
  beforeEach(() => {
    window.location.hash = '#/learn'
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

  it('ticks off a "device connected" step when the Circuit Tracks connects, and says so', () => {
    window.location.hash = '#/lesson/second'
    renderApp()
    expect(screen.getByText('Step 1 of 3')).toBeInTheDocument()
    act(() => device.setStatus('connected'))
    expect(screen.getByText(/Step 2 of 3/)).toBeInTheDocument()
    expect(screen.getByText(/Heard it: Circuit Tracks connected/)).toBeInTheDocument()
  })

  it('ticks off a "device connected" step at once if already connected', () => {
    device = createFakeDevice('connected')
    window.location.hash = '#/lesson/second'
    renderApp()
    expect(screen.getByText(/Step 2 of 3/)).toBeInTheDocument()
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
    saveProgress({ second: { 'plug-in': 'done', extra: 'skipped' } })
    window.location.hash = '#/lesson/second'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Set it up for me' }))
    expect(device.sent).toEqual([{ type: 'cc', channel: 10, controller: 8, value: 0 }])
    expect(screen.getByRole('heading', { name: 'Lesson complete' })).toBeInTheDocument()
  })
})

describe('Genres', () => {
  it('links a genre lesson to its Genre Card', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/house-beat'
    renderApp()
    await user.click(screen.getByRole('link', { name: 'About House' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'House' })).toBeInTheDocument()
    expect(screen.getByText('Chicago', { selector: 'strong' })).toBeInTheDocument()
    expect(screen.getByText('120–128 BPM')).toBeInTheDocument()
    expect(screen.getByText(/Some Artist/)).toHaveTextContent('Some Artist – Some Track (1988)')
    expect(screen.getByRole('link', { name: 'Start: House beat' })).toBeInTheDocument()
  })

  it('says so when a genre does not exist', () => {
    window.location.hash = '#/genre/missing'
    renderApp()
    expect(screen.getByText(/no genre at this address/i)).toBeInTheDocument()
  })
})

describe('Hearing the target', () => {
  it('plays the finished parts of a lesson, and stops', async () => {
    const user = userEvent.setup()
    window.location.hash = '#/lesson/house-beat'
    renderApp()
    await user.click(screen.getByRole('button', { name: 'Hear the whole track' }))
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
    await user.click(screen.getByRole('button', { name: 'Hear the whole track' }))
    unmount()
    expect(preview.state().playing).toBe(false)
  })

  it('offers nothing for lessons without a target', () => {
    window.location.hash = '#/lesson/first'
    renderApp()
    expect(screen.queryByRole('button', { name: 'Hear the whole track' })).toBeNull()
  })
})
