import { formatLoadError, loadPacks } from './load.ts'

// Every pack under packs/ is bundled into the app at build time.
const raw = import.meta.glob<string>('/packs/**/*.yaml', {
  query: '?raw',
  import: 'default',
  eager: true,
})

const files = Object.entries(raw).map(([path, text]) => ({ path: path.replace(/^\//, ''), text }))

export const { catalog: bundledCatalog, errors: bundledErrors } = loadPacks(files)

for (const error of bundledErrors) console.error(`Lesson content: ${formatLoadError(error)}`)
