/**
 * Progress: which Steps of which Lessons the learner has finished. Pure and immutable; storage is
 * separate (see storage.ts).
 */
import type { Catalog } from '../lessons/load.ts'
import type { Lesson, Path, Step } from '../lessons/schema.ts'

export type StepOutcome = 'done' | 'skipped'

export type Progress = {
  version: 1
  /** lessonId → stepId → outcome. Steps not listed are still to do. */
  lessons: Record<string, Record<string, StepOutcome>>
}

export type LessonStatus = 'not-started' | 'in-progress' | 'complete'

export function emptyProgress(): Progress {
  return { version: 1, lessons: {} }
}

function outcomes(lesson: Lesson, progress: Progress) {
  return progress.lessons[lesson.id] ?? {}
}

function stepById(lesson: Lesson, stepId: string): Step {
  const step = lesson.steps.find((s) => s.id === stepId)
  if (!step) throw new Error(`Lesson "${lesson.id}" has no step "${stepId}"`)
  return step
}

function record(
  progress: Progress,
  lesson: Lesson,
  stepId: string,
  outcome: StepOutcome,
): Progress {
  return {
    ...progress,
    lessons: {
      ...progress.lessons,
      [lesson.id]: { ...outcomes(lesson, progress), [stepId]: outcome },
    },
  }
}

export function completeStep(progress: Progress, lesson: Lesson, stepId: string): Progress {
  stepById(lesson, stepId)
  return record(progress, lesson, stepId, 'done')
}

export function skipStep(progress: Progress, lesson: Lesson, stepId: string): Progress {
  const step = stepById(lesson, stepId)
  if (!step.optional) throw new Error(`Step "${stepId}" is not optional, so it can't be skipped`)
  return record(progress, lesson, stepId, 'skipped')
}

export function resetLesson(progress: Progress, lesson: Lesson): Progress {
  const { [lesson.id]: _removed, ...rest } = progress.lessons
  return { ...progress, lessons: rest }
}

export function stepOutcome(
  lesson: Lesson,
  progress: Progress,
  stepId: string,
): StepOutcome | undefined {
  return outcomes(lesson, progress)[stepId]
}

/** The first Step not yet done or skipped, or undefined when the Lesson is complete. */
export function currentStep(lesson: Lesson, progress: Progress): Step | undefined {
  const done = outcomes(lesson, progress)
  return lesson.steps.find((s) => !done[s.id])
}

export function isLessonComplete(lesson: Lesson, progress: Progress): boolean {
  return currentStep(lesson, progress) === undefined
}

export function lessonStatus(lesson: Lesson, progress: Progress): LessonStatus {
  if (isLessonComplete(lesson, progress)) return 'complete'
  const done = outcomes(lesson, progress)
  return lesson.steps.some((s) => done[s.id]) ? 'in-progress' : 'not-started'
}

/** The first Lesson in the Path that isn't complete. */
export function nextLesson(path: Path, catalog: Catalog, progress: Progress): Lesson | undefined {
  return path.lessons
    .map((id) => catalog.lessons[id])
    .find(
      (lesson): lesson is NonNullable<typeof lesson> =>
        !!lesson && !isLessonComplete(lesson, progress),
    )
}
