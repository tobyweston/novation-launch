import type { Catalog } from '../lessons/load.ts'
import type { Lesson, Path } from '../lessons/schema.ts'
import { currentStep, lessonStatus, nextLesson, type Progress } from '../progress/progress.ts'

/** Getting started first, then by `order` (Paths without one last), then by title. */
export function orderedPaths(catalog: Catalog): Path[] {
  const rank = (p: { id: string; order?: number }) =>
    p.id === 'getting-started' ? -Infinity : (p.order ?? Infinity)
  return Object.values(catalog.paths).sort(
    (a, b) => rank(a) - rank(b) || a.title.localeCompare(b.title),
  )
}

export type Resume = {
  lesson: Lesson
  path: Path
  /** 1-based number of the Step to pick up at, when the Lesson is under way. */
  step?: number
}

export function hasStarted(progress: Progress): boolean {
  return Object.keys(progress.lessons).length > 0
}

/**
 * Where the learner should go next: a Lesson they have started, else the next Lesson of the first
 * Path they have started, else the first Lesson of Getting started.
 */
export function resumePoint(catalog: Catalog, progress: Progress): Resume | undefined {
  const paths = orderedPaths(catalog)
  for (const path of paths) {
    for (const id of path.lessons) {
      const lesson = catalog.lessons[id]
      if (lesson && lessonStatus(lesson, progress) === 'in-progress') {
        const step = currentStep(lesson, progress)
        return { lesson, path, step: step ? lesson.steps.indexOf(step) + 1 : undefined }
      }
    }
  }
  const started = paths.find((p) =>
    p.lessons.some((id) => {
      const lesson = catalog.lessons[id]
      return lesson && lessonStatus(lesson, progress) !== 'not-started'
    }),
  )
  for (const path of started ? [started, ...paths] : paths) {
    const lesson = nextLesson(path, catalog, progress)
    if (lesson) return { lesson, path }
  }
  return undefined
}

export function pathOf(catalog: Catalog, lesson: Lesson): Path | undefined {
  return Object.values(catalog.paths).find((p) => p.lessons.includes(lesson.id))
}
