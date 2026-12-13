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
import { DeviceCheckPage } from './DeviceCheckPage.tsx'
import { ConnectPage } from './ConnectPage.tsx'
import { EmulatorPage } from './EmulatorPage.tsx'
import { GenrePage } from './GenrePage.tsx'
import { PreviewContext } from './HearTarget.tsx'
import { Landing } from './Landing.tsx'
import { LearnPage } from './LearnPage.tsx'
import { LessonPlayer } from './LessonPlayer.tsx'
import { PanelReference } from './PanelReference.tsx'
import { ProgressFile } from './ProgressFile.tsx'
import { useHashRoute } from './useHashRoute.ts'
import { useProgress } from './useProgress.ts'

const defaultDevices = {
  circuit: createWebMidiAdapter(),
  emulator: createEmulator({ sound: createWebAudioSound() }),
}
const defaultPreview = createEmulator({ sound: createWebAudioSound() })

const CHOICE_KEY = 'novation-launch.device'

function useChoice(): [DeviceChoice, (choice: DeviceChoice) => void] {
  const [choice, setChoice] = useState<DeviceChoice>(() =>
    localStorage.getItem(CHOICE_KEY) === 'emulator' ? 'emulator' : 'circuit',
  )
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
  const notFound = (what: string) => (
    <p>
      There's no {what} at this address. <a href="#/learn">Go to your lessons</a>
    </p>
  )

  let page
  if (route.page === 'landing') {
    page = null
  } else if (route.page === 'genre') {
    const genre = catalog.genres[route.genreId]
    page = genre ? <GenrePage genre={genre} catalog={catalog} /> : notFound('genre')
  } else if (route.page === 'capture') {
    page = <CapturePage />
  } else if (route.page === 'check') {
    page = <DeviceCheckPage />
  } else if (route.page === 'emulator') {
    page = <EmulatorPage />
  } else if (route.page === 'panel') {
    page = <PanelReference />
  } else if (route.page === 'start') {
    page = <ConnectPage catalog={catalog} />
  } else if (route.page === 'lesson') {
    const lesson = catalog.lessons[route.lessonId]
    page = lesson ? (
      <LessonPlayer
        key={lesson.id}
        lesson={lesson}
        catalog={catalog}
        progress={progress}
        update={update}
      />
    ) : (
      notFound('lesson')
    )
  } else {
    page = <LearnPage catalog={catalog} progress={progress} pathId={route.pathId} />
  }

  return (
    <PreviewContext.Provider value={preview}>
      <DeviceChoiceContext.Provider value={switcher}>
        <DeviceContext.Provider value={device}>
          {route.page === 'landing' ? (
            <Landing catalog={catalog} progress={progress} />
          ) : (
            <div className="app">
              <a className="skip-link" href="#main">
                Skip to content
              </a>
              <header className="app-bar">
                <a href="#/" className="wordmark-small" translate="no">
                  Launch
                </a>
                <nav className="app-nav" aria-label="Main">
                  <a
                    href="#/learn"
                    aria-current={route.page === 'learn' && !route.pathId ? 'page' : undefined}
                  >
                    Lessons
                  </a>
                  <a href="#/panel" aria-current={route.page === 'panel' ? 'page' : undefined}>
                    Panel reference
                  </a>
                </nav>
                <DeviceStatusBar />
              </header>
              <main id="main" className={`page-${route.page}`}>
                {page}
              </main>
              <footer className="app-footer">
                <ProgressFile progress={progress} update={update} />
                <a href="#/check">Check your device</a>
                <p className="muted">
                  An independent project, not made or endorsed by Novation or Focusrite.
                </p>
              </footer>
            </div>
          )}
        </DeviceContext.Provider>
      </DeviceChoiceContext.Provider>
    </PreviewContext.Provider>
  )
}
