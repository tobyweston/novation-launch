import { describe, expect, it } from 'vitest'
import { testCatalog } from '../test/catalog.ts'
import {
  completeStep,
  currentStep,
  emptyProgress,
  isLessonComplete,
  lessonStatus,
  nextLesson,
  resetLesson,
  skipStep,
} from './progress.ts'

const catalog = testCatalog()
const first = catalog.lessons.first!
const second = catalog.lessons.second!
const third = catalog.lessons.third!
const path = catalog.paths['getting-started']!

describe('progress', () => {
  it('starts at the first step of the first lesson', () => {
    const p = emptyProgress()
    expect(currentStep(first, p)?.id).toBe('a')
    expect(nextLesson(path, catalog, p)?.id).toBe('first')
    expect(lessonStatus(first, p)).toBe('not-started')
  })

  it('moves to the next step when one is completed', () => {
    const p = completeStep(emptyProgress(), first, 'a')
    expect(currentStep(first, p)?.id).toBe('b')
    expect(lessonStatus(first, p)).toBe('in-progress')
  })

  it('completes a lesson when every step is done, and moves the Path on', () => {
    let p = completeStep(emptyProgress(), first, 'a')
    p = completeStep(p, first, 'b')
    expect(isLessonComplete(first, p)).toBe(true)
    expect(currentStep(first, p)).toBeUndefined()
    expect(lessonStatus(first, p)).toBe('complete')
    expect(nextLesson(path, catalog, p)?.id).toBe('second')
  })

  it('lets optional steps be skipped and counts them as finished', () => {
    let p = completeStep(emptyProgress(), second, 'plug-in')
    p = skipStep(p, second, 'extra')
    expect(currentStep(second, p)?.id).toBe('kit')
    p = completeStep(p, second, 'kit')
    expect(isLessonComplete(second, p)).toBe(true)
  })

  it('refuses to skip a required step', () => {
    expect(() => skipStep(emptyProgress(), first, 'a')).toThrow(/not optional/)
  })

  it('refuses unknown steps', () => {
    expect(() => completeStep(emptyProgress(), first, 'nope')).toThrow(/no step "nope"/)
  })

  it('has no next lesson once the Path is finished', () => {
    let p = emptyProgress()
    for (const step of first.steps) p = completeStep(p, first, step.id)
    for (const step of second.steps) p = completeStep(p, second, step.id)
    for (const step of third.steps) p = completeStep(p, third, step.id)
    expect(nextLesson(path, catalog, p)).toBeUndefined()
  })

  it('resets one lesson without touching others', () => {
    let p = completeStep(emptyProgress(), first, 'a')
    p = completeStep(p, second, 'plug-in')
    p = resetLesson(p, first)
    expect(lessonStatus(first, p)).toBe('not-started')
    expect(lessonStatus(second, p)).toBe('in-progress')
  })

  it('does not mutate the progress it is given', () => {
    const p = emptyProgress()
    completeStep(p, first, 'a')
    expect(p).toEqual(emptyProgress())
  })

  it('ignores records of steps that no longer exist in the lesson', () => {
    const p = {
      ...emptyProgress(),
      lessons: { first: { a: 'done' as const, removed: 'done' as const } },
    }
    expect(currentStep(first, p)?.id).toBe('b')
  })
})
