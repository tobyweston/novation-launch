import { bundledCatalog } from '../lessons/bundled.ts'
import type { Catalog } from '../lessons/load.ts'

export function App({ catalog = bundledCatalog }: { catalog?: Catalog }) {
  const path = catalog.paths['getting-started']

  return (
    <main className="app">
      <header>
        <h1>Circuit Tracks Coach</h1>
        <p>Learn the Novation Circuit Tracks by following along.</p>
      </header>
      {path && (
        <section aria-labelledby="path-title">
          <h2 id="path-title">{path.title}</h2>
          <p>{path.summary}</p>
          <ol className="lessons">
            {path.lessons.map((id) => {
              const lesson = catalog.lessons[id]
              if (!lesson) return null
              return (
                <li key={id} aria-label={lesson.title}>
                  <strong>{lesson.title}</strong>
                  {lesson.estimatedMinutes && <span> · {lesson.estimatedMinutes} min</span>}
                  <p>{lesson.summary}</p>
                </li>
              )
            })}
          </ol>
        </section>
      )}
    </main>
  )
}
