import type React from 'react'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { findControl, type PanelControl, type PanelMap } from '../panel/panelMap.ts'

type Props = {
  highlight?: string[]
  /** Label every Control, not just buttons: for the panel reference page. */
  showLabels?: boolean
  map?: PanelMap
  /** Makes each Control clickable. */
  onSelect?: (control: PanelControl) => void
}

/** A schematic of the Device's top panel, drawn from a Panel Map, with Controls highlighted by name. */
export function PanelView({
  highlight = [],
  showLabels = false,
  map = circuitTracksPanel,
  onSelect,
}: Props) {
  const wanted = new Set(highlight)
  const lookFor = highlight.map((id) => findControl(map, id)?.label ?? id)
  const name = lookFor.length
    ? `Circuit Tracks panel. Look for: ${lookFor.join(', ')}`
    : 'Circuit Tracks panel'

  return (
    <svg
      className={`panel${highlight.length ? ' has-highlight' : ''}`}
      viewBox={`-10 -10 ${map.width + 20} ${map.height + 20}`}
      role="img"
      aria-label={name}
    >
      <rect
        className="panel-body"
        x={-10}
        y={-10}
        width={map.width + 20}
        height={map.height + 20}
        rx={24}
      />
      {map.controls.map((control) => (
        <Control
          key={control.id}
          control={control}
          highlighted={wanted.has(control.id)}
          showLabel={showLabels || control.shape === 'button'}
          onSelect={onSelect}
        />
      ))}
    </svg>
  )
}

function Control({
  control: c,
  highlighted,
  showLabel,
  onSelect,
}: {
  control: PanelControl
  highlighted: boolean
  showLabel: boolean
  onSelect?: (control: PanelControl) => void
}) {
  const cx = c.x + c.w / 2
  const cy = c.y + c.h / 2
  const className = `control ${c.shape}${highlighted ? ' highlighted' : ''}`

  return (
    <g
      data-control={c.id}
      data-highlighted={highlighted}
      className={className}
      {...(onSelect && {
        role: 'button',
        tabIndex: 0,
        'aria-label': c.label,
        onClick: () => onSelect(c),
        onKeyDown: (e: React.KeyboardEvent) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault()
            onSelect(c)
          }
        },
      })}
    >
      <title>{c.shift ? `${c.label} (Shift: ${c.shift})` : c.label}</title>
      {c.shape === 'knob' ? (
        <>
          <circle cx={cx} cy={cy} r={c.w / 2} />
          <line x1={cx} y1={cy} x2={cx} y2={c.y + 6} className="pointer" />
        </>
      ) : (
        <rect x={c.x} y={c.y} width={c.w} height={c.h} rx={c.shape === 'pad' ? 8 : 6} />
      )}
      {showLabel && (
        <Label
          x={cx}
          y={c.shape === 'knob' ? c.y + c.h + 14 : cy}
          text={c.label}
          wrap={c.shape === 'button'}
        />
      )}
      {showLabel && c.shift && (
        <text x={cx} y={c.y - 4} className="shift-label">
          {c.shift}
        </text>
      )}
    </g>
  )
}

/** A label; button labels with long, multi-word names wrap onto two lines. */
function Label({ x, y, text, wrap }: { x: number; y: number; text: string; wrap: boolean }) {
  const words = text.split(' ')
  if (!wrap || text.length <= 12 || words.length < 2) {
    return (
      <text x={x} y={y} className="label">
        {text}
      </text>
    )
  }
  const half = Math.ceil(words.length / 2)
  return (
    <text x={x} y={y} className="label">
      <tspan x={x} dy="-0.6em">
        {words.slice(0, half).join(' ')}
      </tspan>
      <tspan x={x} dy="1.2em">
        {words.slice(half).join(' ')}
      </tspan>
    </text>
  )
}
