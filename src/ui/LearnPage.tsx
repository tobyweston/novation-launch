import type { Catalog } from '../lessons/load.ts'
import type { Path } from '../lessons/schema.ts'
import { currentStep, lessonStatus, nextLesson, type Progress } from '../progress/progress.ts'
import { hasStarted, orderedPaths, resumePoint, type Resume } from './learning.ts'
import { PathView } from './PathView.tsx'
import { learnHref, lessonHref } from './useHashRoute.ts'

/** Where to pick up within one Path: a Lesson under way, else the next one not done. */
function resumeIn(path: Path, catalog: Catalog, progress: Progress): Resume | undefined {
  for (const id of path.lessons) {
    const lesson = catalog.lessons[id]
    if (lesson && lessonStatus(lesson, progress) === 'in-progress') {
      const step = currentStep(lesson, progress)
      return { lesson, path, step: step ? lesson.steps.indexOf(step) + 1 : undefined }
    }
  }
  const lesson = nextLesson(path, catalog, progress)
  return lesson && { lesson, path }
}

/**
 * The learner's lessons: one clear next action, then the Paths. A Path filter (from the landing
 * page or the filter row) narrows both to that Path.
 */
export function LearnPage({
  catalog,
  progress,
  pathId,
}: {
  catalog: Catalog
  progress: Progress
  pathId?: string
}) {
  const paths = orderedPaths(catalog)
  const selected = pathId ? catalog.paths[pathId] : undefined

  if (!paths.length) return <p>No lessons yet.</p>
  if (pathId && !selected)
    return (
      <p>
        There's no set of lessons at this address. <a href="#/learn">See all lessons</a>
      </p>
    )

  const shown = selected ? [selected] : paths
  const resume = selected ? resumeIn(selected, catalog, progress) : resumePoint(catalog, progress)
  const started = selected
    ? selected.lessons.some((id) => {
        const lesson = catalog.lessons[id]
        return lesson && lessonStatus(lesson, progress) !== 'not-started'
      })
    : hasStarted(progress)

  return (
    <div className="learn">
      <h1 className="page-title">{selected ? selected.title : 'Your lessons'}</h1>
      {selected && <p className="lead learn-summary">{selected.summary}</p>}

      <nav className="path-filter" aria-label="Lesson sets">
        <a href={learnHref()} aria-current={!selected ? 'page' : undefined}>
          All
        </a>
        {paths.map((path) => (
          <a
            key={path.id}
            href={learnHref(path.id)}
            aria-current={path.id === selected?.id ? 'page' : undefined}
          >
            {path.title}
          </a>
        ))}
      </nav>

      {resume ? (
        <section className="resume" aria-labelledby="resume-title">
          <p className="muted">
            {started ? 'Pick up where you left off' : 'Start here'}
            {selected ? '' : `, in ${resume.path.title}`}
          </p>
          <h2 id="resume-title">{resume.lesson.title}</h2>
          <p>{resume.lesson.summary}</p>
          <div className="resume-actions">
            <a
              className="button primary large"
              href={lessonHref(resume.lesson.id)}
              aria-label={`${resume.step ? 'Continue' : 'Start'}: ${resume.lesson.title}`}
            >
              {resume.step ? 'Continue' : 'Start'}
            </a>
            <span className="muted">
              {resume.step
                ? `Step ${resume.step} of ${resume.lesson.steps.length}`
                : resume.lesson.estimatedMinutes
                  ? `About ${resume.lesson.estimatedMinutes} minutes`
                  : null}
            </span>
          </div>
        </section>
      ) : (
        <p className="resume">
          {selected
            ? `You've finished ${selected.title}.`
            : "You've finished every lesson. Time to make your own tracks."}
        </p>
      )}

      {shown.map((path) => (
        <PathView
          key={path.id}
          path={path}
          catalog={catalog}
          progress={progress}
          titled={!selected}
        />
      ))}
    </div>
  )
}
