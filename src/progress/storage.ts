/** Saves Progress in the browser, and exports or imports it as a JSON file. */
import { z } from 'zod'
import { emptyProgress, type Progress } from './progress.ts'

export const STORAGE_KEY = 'novation-launch.progress'
const LEGACY_STORAGE_KEY = 'circuit-tracks-coach.progress'

const ProgressSchema = z.strictObject({
  version: z.literal(1),
  lessons: z.record(z.string(), z.record(z.string(), z.enum(['done', 'skipped']))),
})

const ExportFile = z.object({
  app: z.union([z.literal('novation-launch'), z.literal('circuit-tracks-coach')]),
  exportedAt: z.string(),
  progress: ProgressSchema,
})

export function loadProgress(): Progress {
  const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
  if (!saved) return emptyProgress()
  if (!localStorage.getItem(STORAGE_KEY)) localStorage.setItem(STORAGE_KEY, saved)
  try {
    return ProgressSchema.parse(JSON.parse(saved))
  } catch (e) {
    console.warn('Saved progress could not be read, starting fresh.', e)
    return emptyProgress()
  }
}

export function saveProgress(progress: Progress): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress))
}

export function exportProgress(progress: Progress): string {
  const file: z.infer<typeof ExportFile> = {
    app: 'novation-launch',
    exportedAt: new Date().toISOString(),
    progress,
  }
  return JSON.stringify(file, null, 2)
}

export function importProgress(
  json: string,
): { ok: true; progress: Progress } | { ok: false; error: string } {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    return { ok: false, error: 'That file is not valid JSON.' }
  }
  const result = ExportFile.safeParse(data)
  if (!result.success) return { ok: false, error: 'That is not a Novation Launch progress file.' }
  return { ok: true, progress: result.data.progress }
}
