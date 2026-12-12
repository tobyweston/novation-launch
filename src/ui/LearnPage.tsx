import type { Catalog } from '../lessons/load.ts'
import type { Progress } from '../progress/progress.ts'
import { hasStarted, orderedPaths, resumePoint } from './learning.ts'
import { PathView } from './PathView.tsx'
import { lessonHref } from './useHashRoute.ts'

/** The learner's home: one clear next action, then every Path. */
export function LearnPage({ catalog, progress }: { catalog: Catalog; progress: Progress }) {
  const paths = orderedPaths(catalog)
  const resume = resumePoint(catalog, progress)
  const started = hasStarted(progress)

  if (!paths.length) return <p>No lessons yet.</p>

  return (
    <div className="learn">
      <h1 className="page-title">Your lessons</h1>
      {resume ? (
        <section className="resume" aria-labelledby="resume-title">
          <p className="muted">
            {started ? 'Pick up where you left off' : 'Start here'}, in {resume.path.title}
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
        <p className="resume">You've finished every lesson. Time to make your own tracks.</p>
      )}
      {paths.map((path) => (
        <PathView key={path.id} path={path} catalog={catalog} progress={progress} />
      ))}
    </div>
  )
}
