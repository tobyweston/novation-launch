import { useState } from 'react'
import { ROOTS } from '../lessons/target.ts'
import type { PanelControl } from '../panel/panelMap.ts'
import { padView, SCALE_NAMES, VIEWS, type ViewId, type ViewState } from '../panel/views.ts'
import { PanelPhoto } from './PanelPhoto.tsx'

/** Pressing one of these on the picture changes view, as it would on the Device. */
const OPENS: Record<string, ViewId> = {
  note: 'synth',
  'synth-1': 'synth',
  'synth-2': 'synth',
  'drum-1': 'drum',
  'drum-2': 'drum',
  'drum-3': 'drum',
  'drum-4': 'drum',
  scales: 'scales',
  gate: 'gate',
  patterns: 'patterns',
  mixer: 'mixer',
}

export function PanelReference() {
  const [selected, setSelected] = useState<PanelControl>()
  const [state, setState] = useState<ViewState>({ view: 'overview', root: 'C', scale: 0 })
  const { labels, tones, about } = padView(state)

  const select = (control: PanelControl) => {
    setSelected(control)
    const view = OPENS[control.id]
    if (view) return setState((s) => ({ ...s, view }))
    const pad = Number(/^pad-(\d+)$/.exec(control.id)?.[1])
    if (state.view !== 'scales' || !pad) return
    // The key's name is on the pad; the scales run along the bottom two rows.
    const key = ROOTS.find((r) => r === labels[control.id])
    if (pad <= 16 && key) setState((s) => ({ ...s, root: key }))
    if (pad > 16) setState((s) => ({ ...s, scale: pad - 17 }))
  }

  return (
    <section aria-labelledby="panel-title" className="panel-reference">
      <h1 id="panel-title" className="page-title">
        Panel reference
      </h1>
      <p className="muted">
        Every control on the Circuit Tracks. Select one to see its name. Choose a view, or press its
        button on the picture, to see what the pads mean there.
      </p>
      <p role="status" aria-label="Selected control" className="selected-control">
        {selected
          ? `${selected.label}.${selected.shift ? ` With Shift: ${selected.shift}` : ''}`
          : 'Click a control to see what it is.'}
      </p>
      <PanelPhoto selected={selected?.id} onSelect={select} labels={labels} tones={tones} />
      <div className="view-tabs" role="group" aria-label="Pad view">
        {VIEWS.map((v) => (
          <button
            key={v.id}
            type="button"
            aria-pressed={state.view === v.id}
            onClick={() => setState((s) => ({ ...s, view: v.id }))}
          >
            {v.name}
          </button>
        ))}
        <span className="view-key">
          Key: {state.root} {SCALE_NAMES[state.scale]}
        </span>
      </div>
      <p className="view-about">{about}</p>
    </section>
  )
}
