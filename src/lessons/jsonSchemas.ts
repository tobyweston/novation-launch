import { z } from 'zod'
import { GenreCard, Lesson, PackManifest, Path } from './schema.ts'

/** JSON Schemas for each content file type, keyed by file name under `schemas/`. */
export function jsonSchemas(): Record<string, string> {
  const entries = {
    'pack.schema.json': PackManifest,
    'path.schema.json': Path,
    'lesson.schema.json': Lesson,
    'genre.schema.json': GenreCard,
  }
  return Object.fromEntries(
    Object.entries(entries).map(([file, schema]) => [
      file,
      JSON.stringify(z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }), null, 2) +
        '\n',
    ]),
  )
}
