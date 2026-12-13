import { useId, type SVGProps } from 'react'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { PHOTO, PHOTO_CROP, photoSpots, type PhotoSpot } from '../panel/circuitTracksPhoto.ts'
import { REAR_PHOTO, rearControls } from '../panel/circuitTracksRear.ts'
import { findControl, type PanelMap } from '../panel/panelMap.ts'

/** How far a highlight reaches past the edge of its Control, in photo pixels. */
const MARGIN = 4

type Named = { id: string; label: string; spot?: PhotoSpot }

/** The narrowest slice of the rear photo shown, in photo pixels: wide enough to place a socket. */
const REAR_ZOOM = 900

/** A slice of the rear photo around the named sockets, so their printed labels can be read. */
function rearView(named: Named[]): string {
  const spots = named.flatMap((n) => n.spot ?? [])
  const left = Math.min(...spots.map((s) => s.x))
  const right = Math.max(...spots.map((s) => s.x + s.w))
  const width = Math.min(REAR_PHOTO.width, Math.max(REAR_ZOOM, right - left + 200))
  const x = Math.max(0, Math.min(REAR_PHOTO.width - width, (left + right - width) / 2))
  return `${Math.round(x)} 0 ${Math.round(width)} ${REAR_PHOTO.height}`
}

/**
 * Photos of the Device with the Controls named in `highlight` ringed in amber and everything else
 * dimmed: the back for sockets and the power button (`circuitTracksRear.ts`), the top for the
 * rest (`circuitTracksPhoto.ts`). Both are shown when a Step names Controls on both.
 */
export function HighlightPhoto({
  highlight,
  labels,
  callouts,
  map = circuitTracksPanel,
}: {
  highlight: string[]
  /** Text to write on Controls, such as a pad's note. */
  labels?: Record<string, string>
  /** Controls to name beside the photo's own print, which is small. */
  callouts?: string[]
  map?: PanelMap
}) {
  const rear: Named[] = highlight.flatMap((id) => {
    const control = rearControls[id]
    return control ? [{ id, label: control.label, spot: control }] : []
  })
  const top: Named[] = highlight
    .filter((id) => !rearControls[id])
    .map((id) => ({ id, label: findControl(map, id)?.label ?? id, spot: photoSpots[id] }))

  return (
    <>
      {rear.length > 0 && (
        <Photo
          title="Back of the Circuit Tracks"
          src={REAR_PHOTO.src}
          size={REAR_PHOTO}
          view={rearView(rear)}
          named={rear}
        />
      )}
      {(top.length > 0 || rear.length === 0) && (
        <Photo
          title="Circuit Tracks panel"
          src={PHOTO.src}
          size={PHOTO}
          view={`${PHOTO_CROP.x} ${PHOTO_CROP.y} ${PHOTO_CROP.w} ${PHOTO_CROP.h}`}
          named={top}
          notes={[
            // Every fourth pad is numbered, to count from.
            ...[1, 5, 9, 13, 17, 21, 25, 29].map((n) => ({
              id: `pad-${n}`,
              text: String(n),
              kind: 'number' as const,
            })),
            ...Object.entries(labels ?? {}).map(([id, text]) => ({
              id,
              text,
              kind: 'label' as const,
            })),
            ...(callouts ?? []).map((id) => ({
              id,
              text: findControl(map, id)?.label ?? id,
              kind: 'callout' as const,
            })),
          ]}
        />
      )}
    </>
  )
}

function Photo({
  title,
  src,
  size,
  view,
  named,
  notes = [],
}: {
  title: string
  src: string
  size: { width: number; height: number }
  view: string
  named: Named[]
  notes?: Note[]
}) {
  // useId gives characters that can't go in url(#…), so keep only the safe ones.
  const maskId = `dim-${useId().replace(/[^\w-]/g, '')}`
  const spots = named.flatMap(({ id, spot }) => (spot ? [{ id, spot }] : []))
  const written = notes.filter((n) => n.kind === 'label')
  const name = [
    named.length ? `${title}. Look for: ${named.map((n) => n.label).join(', ')}` : title,
    ...written.map((n) => `${n.id.replace('-', ' ')} is ${n.text}`),
  ].join('. ')
  const all = { x: 0, y: 0, width: size.width, height: size.height }

  return (
    <svg className="highlight-photo" viewBox={view} role="img" aria-label={name}>
      <image href={`${import.meta.env.BASE_URL}${src}`} {...all} />
      {spots.length > 0 && (
        <>
          <mask id={maskId}>
            <rect {...all} fill="white" />
            {spots.map(({ id, spot }) => (
              <Spot key={id} spot={spot} fill="black" />
            ))}
          </mask>
          <rect className="dim" {...all} mask={`url(#${maskId})`} />
        </>
      )}
      {spots.map(({ id, spot }) => (
        <Spot key={id} spot={spot} className="ring" data-control={id} />
      ))}
      {notes.map(({ id, text, kind }) => {
        const spot = photoSpots[id]
        // A label says more than the number under it.
        const covered = kind === 'number' && written.some((n) => n.id === id)
        return spot && !covered ? <Chip key={`${kind}-${id}`} {...{ spot, text, kind }} /> : null
      })}
    </svg>
  )
}

type Note = { id: string; text: string; kind: 'number' | 'label' | 'callout' }

/** A line of text on the photo: in the corner of a pad, on it, or in a flag above a Control. */
function Chip({ spot, text, kind }: { spot: PhotoSpot; text: string; kind: Note['kind'] }) {
  if (kind === 'number')
    return (
      <text className="pad-number" x={spot.x + 10} y={spot.y + 30}>
        {text}
      </text>
    )
  const words = text.length > 8 ? text.split(' ') : [text]
  const height = words.length * 34 + 10
  const width = Math.max(...words.map((w) => w.length)) * 19 + 24
  const middle = spot.x + spot.w / 2
  const top = kind === 'callout' ? spot.y - height - 8 : spot.y + (spot.h - height) / 2
  return (
    <g className={`chip ${kind}`}>
      <rect x={middle - width / 2} y={top} width={width} height={height} rx={8} />
      {words.map((word, i) => (
        <text key={i} x={middle} y={top + 32 + i * 34}>
          {word}
        </text>
      ))}
    </g>
  )
}

function Spot({
  spot: s,
  ...rest
}: { spot: PhotoSpot } & SVGProps<SVGRectElement & SVGCircleElement>) {
  return s.round ? (
    <circle cx={s.x + s.w / 2} cy={s.y + s.h / 2} r={s.w / 2 + MARGIN} {...rest} />
  ) : (
    <rect
      x={s.x - MARGIN}
      y={s.y - MARGIN}
      width={s.w + 2 * MARGIN}
      height={s.h + 2 * MARGIN}
      rx={12}
      {...rest}
    />
  )
}
