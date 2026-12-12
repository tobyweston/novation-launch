/** A Panel Map: every named Control on the Device and its place on the panel (see CONTEXT.md). */
export type ControlShape = 'knob' | 'button' | 'pad'

export type PanelControl = {
  /** The Control name lessons use, such as `shift` or `pad-17`. */
  id: string
  label: string
  /** What the Control does when Shift is held, where the user guide says. */
  shift?: string
  shape: ControlShape
  x: number
  y: number
  w: number
  h: number
}

export type PanelMap = {
  width: number
  height: number
  controls: PanelControl[]
}

export function findControl(map: PanelMap, id: string): PanelControl | undefined {
  return map.controls.find((c) => c.id === id)
}
