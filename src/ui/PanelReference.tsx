import { useState } from 'react'
import type { PanelControl } from '../panel/panelMap.ts'
import { PanelView } from './PanelView.tsx'

export function PanelReference() {
  const [selected, setSelected] = useState<PanelControl>()

  return (
    <section aria-labelledby="panel-title">
      <h1 id="panel-title" className="page-title">
        Panel reference
      </h1>
      <p className="muted">
        Every control on the Circuit Tracks, with its Shift function above it where there is one.
        Click a control to pick it out. This is a schematic drawn from the user guide, not to scale.
      </p>
      <p role="status" aria-label="Selected control" className="selected-control">
        {selected
          ? `${selected.label}.${selected.shift ? ` With Shift: ${selected.shift}` : ''}`
          : 'Click a control to see what it is.'}
      </p>
      <PanelView showLabels highlight={selected ? [selected.id] : []} onSelect={setSelected} />
    </section>
  )
}
