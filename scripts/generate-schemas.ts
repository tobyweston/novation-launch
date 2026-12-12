// Writes the JSON Schemas in schemas/ from the Zod schemas. Run with `npm run schemas`.
import { writeFileSync } from 'node:fs'
import { jsonSchemas } from '../src/lessons/jsonSchemas.ts'

for (const [file, text] of Object.entries(jsonSchemas())) {
  writeFileSync(new URL(`../schemas/${file}`, import.meta.url), text)
  console.log(`wrote schemas/${file}`)
}
