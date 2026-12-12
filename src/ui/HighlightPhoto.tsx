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
  map = circuitTracksPanel,
}: {
  highlight: string[]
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
}: {
  title: string
  src: string
  size: { width: number; height: number }
  view: string
  named: Named[]
}) {
  // useId gives characters that can't go in url(#…), so keep only the safe ones.
  const maskId = `dim-${useId().replace(/[^\w-]/g, '')}`
  const spots = named.flatMap(({ id, spot }) => (spot ? [{ id, spot }] : []))
  const name = named.length ? `${title}. Look for: ${named.map((n) => n.label).join(', ')}` : title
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
    </svg>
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
