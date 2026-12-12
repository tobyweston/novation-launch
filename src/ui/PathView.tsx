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
}: {
  path: Path
  catalog: Catalog
  progress: Progress
}) {
  const next = nextLesson(path, catalog, progress)
  const nextStatus = next && lessonStatus(next, progress)

  return (
    <section aria-labelledby={`path-title-${path.id}`} className="path">
      <h2 id={`path-title-${path.id}`}>{path.title}</h2>
      <p>{path.summary}</p>

      {next ? (
        <div className="next-up">
          <span className="eyebrow">Next up</span>
          <strong>{next.title}</strong>
          <a
            className="button primary"
            href={lessonHref(next.id)}
            aria-label={`${nextStatus === 'in-progress' ? 'Continue' : 'Start'}: ${next.title}`}
          >
            {nextStatus === 'in-progress' ? 'Continue' : 'Start'}
          </a>
        </div>
      ) : (
        <p className="next-up">You've finished this Path. 🎉</p>
      )}

      <ol className="lessons">
        {path.lessons.map((id) => {
          const lesson = catalog.lessons[id]
          if (!lesson) return null
          const status = lessonStatus(lesson, progress)
          return (
            <li key={id} aria-label={lesson.title} className={`lesson ${status}`}>
              <a href={lessonHref(id)}>
                <strong>{lesson.title}</strong>
              </a>
              {lesson.estimatedMinutes && (
                <span className="muted"> · {lesson.estimatedMinutes} min</span>
              )}
              <span className={`status ${status}`}>{statusLabel[status]}</span>
              <p>{lesson.summary}</p>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
