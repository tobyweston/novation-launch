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
    'master-filter': { ok: true, date: '2026-12-13' },
    'drum-pads': { ok: true, date: '2026-12-13' },
    'track-buttons': { ok: true, date: '2026-12-13' },
    'play-drums': { ok: true, date: '2026-12-13' },
    'sample-select-loop': { ok: true, date: '2026-12-13' },
    'sample-select-lights': { ok: true, date: '2026-12-13' },
    'arrows-change-page': { ok: true, date: '2026-12-13' },
  },
}
