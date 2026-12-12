import { useEffect, useState } from 'react'
import type { DeviceAdapter } from '../device/adapter.ts'
import { createWebMidiAdapter } from '../device/webMidi.ts'
import { createEmulator, type Emulator } from '../emulator/emulator.ts'
import { createWebAudioSound } from '../emulator/webAudioSound.ts'
import { bundledCatalog } from '../lessons/bundled.ts'
import type { Catalog } from '../lessons/load.ts'
import {
  DeviceChoiceContext,
  DeviceContext,
  DeviceStatusBar,
  type DeviceChoice,
} from './device.tsx'
import { CapturePage } from './CapturePage.tsx'
import { EmulatorPage } from './EmulatorPage.tsx'
import { GenrePage } from './GenrePage.tsx'
import { PreviewContext } from './HearTarget.tsx'
import { LessonPlayer } from './LessonPlayer.tsx'
import { PanelReference } from './PanelReference.tsx'
import { PathView } from './PathView.tsx'
import { ProgressFile } from './ProgressFile.tsx'
import { useHashRoute } from './useHashRoute.ts'
import { useProgress } from './useProgress.ts'

const defaultDevices = {
  circuit: createWebMidiAdapter(),
  emulator: createEmulator({ sound: createWebAudioSound() }),
}
const defaultPreview = createEmulator({ sound: createWebAudioSound() })

const CHOICE_KEY = 'novation-launch.device'
const LEGACY_CHOICE_KEY = 'circuit-tracks-coach.device'

function useChoice(): [DeviceChoice, (choice: DeviceChoice) => void] {
  const [choice, setChoice] = useState<DeviceChoice>(() => {
    const saved = localStorage.getItem(CHOICE_KEY) ?? localStorage.getItem(LEGACY_CHOICE_KEY)
    if (saved) localStorage.setItem(CHOICE_KEY, saved)
    return saved === 'emulator' ? 'emulator' : 'circuit'
  })
  const choose = (next: DeviceChoice) => {
    localStorage.setItem(CHOICE_KEY, next)
    setChoice(next)
  }
  return [choice, choose]
}

type Props = {
  catalog?: Catalog
  /** Use this one Device, with no switching (for tests). */
  device?: DeviceAdapter
  /** The Circuit Tracks and the Emulator, to switch between. */
  devices?: { circuit: DeviceAdapter; emulator: Emulator }
  /** Plays Lesson targets. */
  preview?: Emulator
}

export function App({
  catalog = bundledCatalog,
  device: fixedDevice,
  devices = defaultDevices,
  preview = defaultPreview,
}: Props) {
  const [choice, choose] = useChoice()
  const device = fixedDevice ?? (choice === 'emulator' ? devices.emulator : devices.circuit)
  useEffect(() => {
    if (!fixedDevice && choice === 'emulator') void devices.emulator.connect()
  }, [fixedDevice, choice, devices.emulator])
  const switcher = fixedDevice ? null : { choice, choose, emulator: devices.emulator }
  const route = useHashRoute()
  const [progress, update] = useProgress()
  const paths = orderedPaths(catalog)

  let page
  if (route.page === 'genre') {
    const genre = catalog.genres[route.genreId]
    page = genre ? (
      <GenrePage genre={genre} catalog={catalog} />
    ) : (
      <p>
        Sorry, we couldn't find that genre. <a href="#/">Back to the start</a>
      </p>
    )
  } else if (route.page === 'capture') {
    page = <CapturePage />
  } else if (route.page === 'emulator') {
    page = <EmulatorPage />
  } else if (route.page === 'panel') {
    page = <PanelReference />
  } else if (route.page === 'lesson') {
    const lesson = catalog.lessons[route.lessonId]
    page = lesson ? (
      <LessonPlayer lesson={lesson} catalog={catalog} progress={progress} update={update} />
    ) : (
      <p>
        Sorry, we couldn't find that lesson. <a href="#/">Back to the start</a>
      </p>
    )
  } else {
    page = paths.length ? (
      paths.map((path) => (
        <PathView key={path.id} path={path} catalog={catalog} progress={progress} />
      ))
    ) : (
      <p>No lessons yet.</p>
    )
  }

  return (
    <PreviewContext.Provider value={preview}>
      <DeviceChoiceContext.Provider value={switcher}>
        <DeviceContext.Provider value={device}>
          <div className="app">
            <header className="site-header">
              <h1>
                <a href="#/">Novation Launch</a>
              </h1>
              <p className="muted">Learn the Novation Circuit Tracks by following along.</p>
              <nav className="site-nav">
                <a href="#/">Lessons</a>
                <a href="#/panel">Panel reference</a>
                {switcher && <a href="#/emulator">Emulator</a>}
                <a href="#/capture">MIDI capture</a>
              </nav>
              <DeviceStatusBar />
            </header>
            <main>{page}</main>
            <ProgressFile progress={progress} update={update} />
          </div>
        </DeviceContext.Provider>
      </DeviceChoiceContext.Provider>
    </PreviewContext.Provider>
  )
}

/** Getting started first, then by `order` (Paths without one last), then by title. */
function orderedPaths(catalog: Catalog) {
  const rank = (p: { id: string; order?: number }) =>
    p.id === 'getting-started' ? -Infinity : (p.order ?? Infinity)
  return Object.values(catalog.paths).sort(
    (a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title),
  )
}
