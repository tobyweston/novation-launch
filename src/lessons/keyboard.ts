/**
 * The note names to write on the bottom two pad rows of a Step's photo, where they are a synth's
 * keyboard: a synth is in play, and nothing has put the Device in a view that reuses those pads.
 */
import { padView, SCALE_NAMES, scaleId } from '../panel/views.ts'
import type { Target } from './schema.ts'

/** Buttons whose view gives the bottom rows another meaning. */
const OTHER_VIEW =
  /^(scales|preset|patterns|gate|velocity|pattern-settings|mixer|fx|projects|drum-\d)$/

export function keyboardLabels(
  target: Target | undefined,
  /** The Controls on show: the Step's, or those the line under the pointer names. */
  controls: string[],
  /** What the Step plays, which says it is a synth Step even if no button is named. */
  parts: string[] = [],
): Record<string, string> {
  const scale = target?.scale
  const synth = [...controls, ...parts].some((name) => name.startsWith('synth-'))
  if (!scale || !synth || controls.some((id) => OTHER_VIEW.test(id))) return {}
  const index = SCALE_NAMES.findIndex((_, i) => scaleId(i) === scale.name)
  const { labels } = padView({ view: 'synth', root: scale.root, scale: index })
  return Object.fromEntries(Object.entries(labels).filter(([id]) => Number(id.slice(4)) > 16))
}
