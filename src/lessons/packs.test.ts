import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { rearControls } from '../panel/circuitTracksRear.ts'
import { formatLoadError, loadPacks } from './load.ts'
import { toSong } from './target.ts'

function readPackFiles(root: string) {
  return readdirSync(join(root, 'packs'), { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith('.yaml'))
    .map((name) => {
      const file = join(root, 'packs', name)
      return { path: relative(root, file).split('\\').join('/'), text: readFileSync(file, 'utf8') }
    })
}

describe('the packs in this repo', () => {
  const { catalog, errors } = loadPacks(readPackFiles(process.cwd()))

  it('all load without errors', () => {
    expect(errors.map(formatLoadError)).toEqual([])
  })

  it('only highlight Controls that are on the Panel Map', () => {
    const known = new Set([
      ...circuitTracksPanel.controls.map((c) => c.id),
      ...Object.keys(rearControls),
    ])
    const unknown = Object.values(catalog.lessons).flatMap((lesson) =>
      lesson.steps.flatMap((step) =>
        (step.highlight ?? [])
          .filter((id) => !known.has(id))
          .map((id) => `${lesson.source}: step "${step.id}" highlights unknown Control "${id}"`),
      ),
    )
    expect(unknown).toEqual([])
  })

  it('have targets that resolve to playable notes', () => {
    const problems = Object.values(catalog.lessons).flatMap((lesson) => {
      if (!lesson.target) return []
      const song = toSong(lesson.target)
      return song.synths.flatMap((synth) =>
        synth.chain.flatMap((p) =>
          p.notes
            .filter((n) => n.midi < 24 || n.midi > 96)
            .map(
              (n) =>
                `${lesson.id}: synth ${synth.track} note ${n.midi} on step ${n.step} is out of range`,
            ),
        ),
      )
    })
    expect(problems).toEqual([])
  })

  it('give every genre lesson and track build a target', () => {
    const missing = Object.values(catalog.lessons)
      .filter((l) => (l.genre || l.kind === 'track-build') && !l.target)
      .map((l) => l.id)
    expect(missing).toEqual([])
  })

  it('include the Getting started Path', () => {
    expect(catalog.paths['getting-started']?.lessons.length).toBeGreaterThan(0)
  })

  it('only show screenshots that are in public/', () => {
    const missing = Object.values(catalog.lessons).flatMap((lesson) =>
      lesson.steps.flatMap((step) =>
        (step.screenshots ?? [])
          .filter((shot) => !existsSync(`${process.cwd()}/public/${shot.src}`))
          .map((shot) => `${lesson.source}: step "${step.id}" has no file ${shot.src}`),
      ),
    )
    expect(missing).toEqual([])
  })
})
