/**
 * What the checks answered last time, so a later run can point out what has changed. Only answers
 * that were seen on a real Device belong here (see docs/sound-selection.md).
 */
export const baseline: {
  firmware: string
  results: Record<string, { ok: boolean; date: string }>
} = {
  firmware: '01 01 23 06',
  results: {
    firmware: { ok: true, date: '2026-12-13' },
    'patch-names': { ok: true, date: '2026-12-13' },
    pack: { ok: true, date: '2026-12-13' },
    // Seen before the version bytes were being recorded.
    'play-drums': { ok: true, date: '2026-12-12' },
    'sample-select-sound': { ok: false, date: '2026-12-12' },
    'arrows-change-page': { ok: true, date: '2026-12-13' },
  },
}
