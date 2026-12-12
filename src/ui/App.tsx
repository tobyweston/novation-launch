import type { DeviceAdapter } from '../device/adapter.ts'
import { createWebMidiAdapter } from '../device/webMidi.ts'
import { bundledCatalog } from '../lessons/bundled.ts'
import type { Catalog } from '../lessons/load.ts'
import { DeviceContext, DeviceStatusBar } from './device.tsx'
import { LessonPlayer } from './LessonPlayer.tsx'
import { PanelReference } from './PanelReference.tsx'
import { PathView } from './PathView.tsx'
import { ProgressFile } from './ProgressFile.tsx'
import { useHashRoute } from './useHashRoute.ts'
import { useProgress } from './useProgress.ts'

const defaultDevice = createWebMidiAdapter()

export function App({
  catalog = bundledCatalog,
  device = defaultDevice,
}: {
  catalog?: Catalog
  device?: DeviceAdapter
}) {
  const route = useHashRoute()
  const [progress, update] = useProgress()
  const path = catalog.paths['getting-started']

  let page
  if (route.page === 'panel') {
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
    page = path ? (
      <PathView path={path} catalog={catalog} progress={progress} />
    ) : (
      <p>No lessons yet.</p>
    )
  }

  return (
    <DeviceContext.Provider value={device}>
      <div className="app">
        <header className="site-header">
          <h1>
            <a href="#/">Circuit Tracks Coach</a>
          </h1>
          <p className="muted">Learn the Novation Circuit Tracks by following along.</p>
          <nav className="site-nav">
            <a href="#/">Lessons</a>
            <a href="#/panel">Panel reference</a>
          </nav>
          <DeviceStatusBar />
        </header>
        <main>{page}</main>
        <ProgressFile progress={progress} update={update} />
      </div>
    </DeviceContext.Provider>
  )
}
