import type { Catalog } from '../lessons/load.ts'
import type { Path } from '../lessons/schema.ts'
import { lessonStatus, nextLesson, type LessonStatus, type Progress } from '../progress/progress.ts'
import { lessonHref } from './useHashRoute.ts'

const statusLabel: Record<LessonStatus, string> = {
  'not-started': 'Not started',
  'in-progress': 'In progress',
  complete: 'Done',
}

export function PathView({
  path,
  catalog,
  progress,
  titled = true,
}: {
  path: Path
  catalog: Catalog
  progress: Progress
  /** Show the Path's title and summary; off when the page is already about this one Path. */
  titled?: boolean
}) {
  const next = nextLesson(path, catalog, progress)
  const nextStatus = next && lessonStatus(next, progress)
  const lessons = path.lessons.flatMap((id) => catalog.lessons[id] ?? [])
  const done = lessons.filter((l) => lessonStatus(l, progress) === 'complete').length

  return (
    <section aria-labelledby={`path-title-${path.id}`} className="path">
      <header className="path-header">
        <div>
          <h2 id={`path-title-${path.id}`} className={titled ? undefined : 'visually-hidden'}>
            {path.title}
          </h2>
          {titled ? <p className="muted">{path.summary}</p> : <p className="muted">Lessons</p>}
        </div>
        <div className="path-meta">
          <span className="muted">
            {done} of {lessons.length} done
          </span>
          {next ? (
            <a
              className="button"
              href={lessonHref(next.id)}
              aria-label={`${nextStatus === 'in-progress' ? 'Continue' : 'Start'}: ${next.title}`}
            >
              {nextStatus === 'in-progress' ? 'Continue' : 'Start'}
            </a>
          ) : (
            <span className="path-finished">Finished</span>
          )}
        </div>
      </header>

      <ol className="lessons">
        {lessons.map((lesson) => {
          const status = lessonStatus(lesson, progress)
          return (
            <li
              key={lesson.id}
              aria-label={lesson.title}
              className={`lesson ${status}${lesson.id === next?.id ? ' next' : ''}`}
            >
              <span className="lesson-marker" aria-hidden="true">
                {status === 'complete' && (
                  <svg viewBox="0 0 20 20" fill="none">
                    <path
                      d="M5.5 10.5l3 3 6-6.5"
                      stroke="currentColor"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </span>
              <div className="lesson-text">
                <a href={lessonHref(lesson.id)}>{lesson.title}</a>
                <p>{lesson.summary}</p>
              </div>
              <span className="lesson-side">
                <span className={`status ${status}`}>{statusLabel[status]}</span>
                {lesson.estimatedMinutes && (
                  <span className="muted">{lesson.estimatedMinutes} min</span>
                )}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
