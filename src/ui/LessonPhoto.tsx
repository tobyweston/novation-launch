import { useId, type SVGProps } from 'react'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { PHOTO, PHOTO_CROP, photoSpots, type PhotoSpot } from '../panel/circuitTracksPhoto.ts'
import { findControl, type PanelMap } from '../panel/panelMap.ts'

/** How far a highlight reaches past the edge of its Control, in photo pixels. */
const MARGIN = 4

/**
 * The top-down photo of the Device for a lesson Step: the Controls named in `highlight` are ringed
 * in amber and everything else is dimmed. Placed from `circuitTracksPhoto.ts`.
 */
export function LessonPhoto({
  highlight,
  map = circuitTracksPanel,
}: {
  highlight: string[]
  map?: PanelMap
}) {
  // useId gives characters that can't go in url(#…), so keep only the safe ones.
  const maskId = `dim-${useId().replace(/[^\w-]/g, '')}`
  const spots = highlight.flatMap((id) => {
    const spot = photoSpots[id]
    return spot ? [{ id, spot }] : []
  })
  const lookFor = highlight.map((id) => findControl(map, id)?.label ?? id)
  const name = lookFor.length
    ? `Circuit Tracks panel. Look for: ${lookFor.join(', ')}`
    : 'Circuit Tracks panel'
  const all = { x: 0, y: 0, width: PHOTO.width, height: PHOTO.height }

  return (
    <svg
      className="lesson-photo"
      viewBox={`${PHOTO_CROP.x} ${PHOTO_CROP.y} ${PHOTO_CROP.w} ${PHOTO_CROP.h}`}
      role="img"
      aria-label={name}
    >
      <image href={`${import.meta.env.BASE_URL}${PHOTO.src}`} {...all} />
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
