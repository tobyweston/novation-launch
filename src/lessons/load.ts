/**
 * Loads Lesson Pack content from YAML files into a validated catalogue.
 *
 * Pure: takes file paths and text, so it runs the same in the browser (bundled packs), in tests and
 * for Private Packs picked from disk. It reports every problem it finds rather than stopping at the
 * first, each with the file and field it concerns.
 *
 * Layout: packs/<open|private>/<pack-id>/pack.yaml, plus paths/, lessons/ and genres/ folders of
 * <id>.yaml files.
 */
import { parseDocument } from 'yaml'
import type { z } from 'zod'
import { GenreCard, Lesson, PackManifest, Path } from './schema.ts'

export type SourceFile = { path: string; text: string }

export type LoadError = {
  file: string
  /** Field path inside the file, such as `steps[2].expect.note`; empty for whole-file problems. */
  field: string
  message: string
}

type Located = { packId: string; source: string }

export type Catalog = {
  packs: Record<string, PackManifest & { source: string }>
  paths: Record<string, Path & Located>
  lessons: Record<string, Lesson & Located>
  genres: Record<string, GenreCard & Located>
}

export function formatLoadError(e: LoadError): string {
  return e.field ? `${e.file}: ${e.field}: ${e.message}` : `${e.file}: ${e.message}`
}

const LAYOUT =
  /^packs\/(open|private)\/([^/]+)\/(?:pack\.yaml|(paths|lessons|genres)\/([^/]+)\.yaml)$/

type Kind = 'pack' | 'paths' | 'lessons' | 'genres'
const schemas = { pack: PackManifest, paths: Path, lessons: Lesson, genres: GenreCard } as const
const nouns = { pack: 'pack', paths: 'path', lessons: 'lesson', genres: 'genre' } as const

export function loadPacks(files: SourceFile[]): { catalog: Catalog; errors: LoadError[] } {
  const errors: LoadError[] = []
  const catalog: Catalog = { packs: {}, paths: {}, lessons: {}, genres: {} }
  const fail = (file: string, field: string, message: string) =>
    errors.push({ file, field, message })

  const sorted = [...files].sort((a, b) => a.path.localeCompare(b.path))
  const content: {
    file: string
    kind: Exclude<Kind, 'pack'>
    packId: string
    data: { id: string }
  }[] = []
  // Ids whose file exists but failed to load: references to them are not reported again.
  const broken = new Set<string>()

  for (const { path, text } of sorted) {
    const match = LAYOUT.exec(path)
    if (!match) {
      fail(path, '', 'not a recognised content file (expected packs/<open|private>/<pack>/...)')
      continue
    }
    const [, visibility, folder, folderKind, fileName] = match
    const kind: Kind = (folderKind as Kind | undefined) ?? 'pack'
    const expectedId = kind === 'pack' ? folder! : fileName!

    const doc = parseDocument(text)
    if (doc.errors.length > 0) {
      for (const e of doc.errors) fail(path, '', `YAML syntax error: ${e.message.split('\n')[0]}`)
      broken.add(`${kind}:${expectedId}`)
      continue
    }

    const result = (schemas[kind] as z.ZodType).safeParse(doc.toJS())
    if (!result.success) {
      for (const issue of result.error.issues) fail(path, formatField(issue.path), issue.message)
      broken.add(`${kind}:${expectedId}`)
      continue
    }
    const data = result.data as { id: string }

    if (data.id !== expectedId) {
      const what = kind === 'pack' ? 'folder' : 'file'
      fail(path, 'id', `id "${data.id}" must match the ${what} name "${expectedId}"`)
      continue
    }

    if (kind === 'pack') {
      const pack = data as PackManifest
      if (pack.visibility !== visibility) {
        fail(path, 'visibility', `a pack in packs/${visibility}/ must be "${visibility}"`)
      }
      catalog.packs[pack.id] = { ...pack, source: path }
    } else {
      content.push({ file: path, kind, packId: folder!, data })
    }
  }

  for (const item of content) {
    if (!catalog.packs[item.packId]) {
      fail(item.file, '', `no pack.yaml found for pack "${item.packId}"`)
      continue
    }
    const table = catalog[item.kind] as Record<string, Located>
    const existing = table[item.data.id]
    if (existing) {
      fail(
        item.file,
        'id',
        `${nouns[item.kind]} id "${item.data.id}" is already used in ${existing.source}`,
      )
      continue
    }
    table[item.data.id] = { ...item.data, packId: item.packId, source: item.file }
  }

  checkReferences(catalog, broken, fail)
  return { catalog, errors }
}

function checkReferences(
  catalog: Catalog,
  broken: Set<string>,
  fail: (file: string, field: string, message: string) => void,
) {
  const taught = new Set(Object.values(catalog.lessons).flatMap((l) => l.skills.teaches))
  const anyBrokenLesson = [...broken].some((key) => key.startsWith('lessons:'))

  for (const path of Object.values(catalog.paths)) {
    path.lessons.forEach((id, i) => {
      if (!catalog.lessons[id] && !broken.has(`lessons:${id}`)) {
        fail(path.source, `lessons[${i}]`, `no lesson with id "${id}"`)
      }
    })
  }

  for (const lesson of Object.values(catalog.lessons)) {
    if (lesson.genre && !catalog.genres[lesson.genre] && !broken.has(`genres:${lesson.genre}`)) {
      fail(lesson.source, 'genre', `no genre with id "${lesson.genre}"`)
    }
    // A broken lesson might be the one that teaches the skill, so only report when none are broken.
    if (anyBrokenLesson) continue
    lesson.skills.requires.forEach((skill, i) => {
      if (!taught.has(skill))
        fail(lesson.source, `skills.requires[${i}]`, `no lesson teaches skill "${skill}"`)
    })
  }
}

function formatField(path: readonly PropertyKey[]): string {
  return path.reduce<string>((out, key) => {
    if (typeof key === 'number') return `${out}[${key}]`
    return out ? `${out}.${String(key)}` : String(key)
  }, '')
}
