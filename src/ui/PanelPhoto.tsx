import type { PanelControl, PanelMap } from '../panel/panelMap.ts'
import type { Tone } from '../panel/views.ts'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { PHOTO, photoSpots } from '../panel/circuitTracksPhoto.ts'

const pct = (n: number, of: number) => `${(n / of) * 100}%`

/**
 * The top-down photo of the Device with a button over every Control, placed from
 * `circuitTracksPhoto.ts`. Selecting a Control outlines it on the photo.
 */
export function PanelPhoto({
  selected,
  onSelect,
  labels,
  tones,
  map = circuitTracksPanel,
}: {
  selected?: string
  onSelect: (control: PanelControl) => void
  /** Text to write on Controls, by name. */
  labels?: Record<string, string>
  /** How to shade Controls, by name. */
  tones?: Record<string, Tone>
  map?: PanelMap
}) {
  return (
    <figure className="panel-photo">
      <div
        className="panel-photo-frame"
        style={{ aspectRatio: `${PHOTO.width} / ${PHOTO.height}` }}
      >
        <img
          src={`${import.meta.env.BASE_URL}${PHOTO.src}`}
          width={PHOTO.width}
          height={PHOTO.height}
          alt="The Circuit Tracks seen from above, with its pads lit."
          decoding="async"
        />
        {map.controls.map((control) => {
          const spot = photoSpots[control.id]
          if (!spot) return null
          const isSelected = control.id === selected
          const written = labels?.[control.id]
          const tone = tones?.[control.id]
          return (
            <button
              key={control.id}
              type="button"
              className={`photo-spot${spot.round ? ' round' : ''}${tone ? ` tone-${tone}` : ''}`}
              data-control={control.id}
              data-highlighted={isSelected}
              aria-pressed={isSelected}
              aria-label={written ? `${control.label}: ${written}` : control.label}
              title={control.shift ? `${control.label} (Shift: ${control.shift})` : control.label}
              style={{
                left: pct(spot.x, PHOTO.width),
                top: pct(spot.y, PHOTO.height),
                width: pct(spot.w, PHOTO.width),
                height: pct(spot.h, PHOTO.height),
              }}
              onClick={() => onSelect(control)}
            >
              {written && <span className="photo-label">{written}</span>}
            </button>
          )
        })}
      </div>
      <figcaption>Photo: Novation.</figcaption>
    </figure>
  )
}
