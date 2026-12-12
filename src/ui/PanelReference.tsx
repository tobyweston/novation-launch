import { useState } from 'react'
import type { PanelControl } from '../panel/panelMap.ts'
import { PanelPhoto } from './PanelPhoto.tsx'

export function PanelReference() {
  const [selected, setSelected] = useState<PanelControl>()

  return (
    <section aria-labelledby="panel-title" className="panel-reference">
      <h1 id="panel-title" className="page-title">
        Panel reference
      </h1>
      <p className="muted">
        Every control on the Circuit Tracks. Click or tab to one to see its name and what it does
        with Shift held.
      </p>
      <p role="status" aria-label="Selected control" className="selected-control">
        {selected
          ? `${selected.label}.${selected.shift ? ` With Shift: ${selected.shift}` : ''}`
          : 'Click a control to see what it is.'}
      </p>
      <PanelPhoto selected={selected?.id} onSelect={setSelected} />
    </section>
  )
}
