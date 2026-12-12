import { readdirSync, readFileSync } from 'node:fs'
import { join, relative } from 'node:path'
import { describe, expect, it } from 'vitest'
import { formatLoadError, loadPacks } from './load.ts'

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

  it('include the Getting started Path', () => {
    expect(catalog.paths['getting-started']?.lessons.length).toBeGreaterThan(0)
  })
})
