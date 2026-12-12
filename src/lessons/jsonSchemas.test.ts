import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { jsonSchemas } from './jsonSchemas.ts'

describe('generated JSON Schemas', () => {
  it.each(Object.entries(jsonSchemas()))(
    'schemas/%s is up to date (run `npm run schemas`)',
    (file, text) => {
      const onDisk = readFileSync(join(process.cwd(), 'schemas', file), 'utf8')
      expect(JSON.parse(onDisk)).toEqual(JSON.parse(text))
    },
  )
})
