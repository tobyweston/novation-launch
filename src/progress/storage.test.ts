import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyProgress, type Progress } from './progress.ts'
import {
  STORAGE_KEY,
  exportProgress,
  importProgress,
  loadProgress,
  saveProgress,
} from './storage.ts'

const some: Progress = { version: 1, lessons: { first: { a: 'done', extra: 'skipped' } } }

describe('progress storage', () => {
  beforeEach(() => localStorage.clear())

  it('starts empty when nothing is saved', () => {
    expect(loadProgress()).toEqual(emptyProgress())
  })

  it('saves and loads progress', () => {
    saveProgress(some)
    expect(loadProgress()).toEqual(some)
  })

  it('starts empty, with a warning, when saved progress is corrupt', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    localStorage.setItem(STORAGE_KEY, '{"version": 99}')
    expect(loadProgress()).toEqual(emptyProgress())
    expect(warn).toHaveBeenCalled()
    warn.mockRestore()
  })

  it('exports progress as JSON that imports back', () => {
    const json = exportProgress(some)
    expect(JSON.parse(json)).toMatchObject({ app: 'novation-launch', progress: some })
    expect(importProgress(json)).toEqual({ ok: true, progress: some })
  })

  it('loads progress saved under the previous storage key', () => {
    localStorage.setItem('circuit-tracks-coach.progress', JSON.stringify(some))
    expect(loadProgress()).toEqual(some)
    expect(localStorage.getItem(STORAGE_KEY)).toBe(JSON.stringify(some))
  })

  it('rejects an import that is not JSON', () => {
    expect(importProgress('not json')).toEqual({
      ok: false,
      error: expect.stringMatching(/not valid JSON/),
    })
  })

  it('rejects an import that is not a progress file', () => {
    expect(importProgress('{"hello": 1}')).toEqual({
      ok: false,
      error: expect.stringMatching(/not a Novation Launch progress file/),
    })
  })

  it('imports progress files exported by the previous app name', () => {
    const json = JSON.stringify({
      app: 'circuit-tracks-coach',
      exportedAt: new Date().toISOString(),
      progress: some,
    })
    expect(importProgress(json)).toEqual({ ok: true, progress: some })
  })
})
