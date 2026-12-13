import { useState } from 'react'
import { SAMPLE_SLOTS, type PackInfo } from '../device/pack.ts'

/** Drum Samples on one page of the Device's bottom two pad rows. */
const PER_PAGE = 16
const FIRST_PAD = 17

/** Let a long sample name such as `HouseSnareA3` wrap between its words. */
const breakable = (name: string) =>
  name.replace(/(?<=[a-z])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])|(?<=_)/g, '​')

/**
 * The sample names on the bottom two pad rows, laid out as on the Device, a page at a time.
 * `example` marks the slots the lesson's finished part uses, by Drum track number.
 */
export function KitNames({
  pack,
  example,
}: {
  pack: PackInfo
  example: { track: number; sample: number }[]
}) {
  const [page, setPage] = useState(() => Math.floor((example[0]?.sample ?? 0) / PER_PAGE))
  const pages = Array.from({ length: SAMPLE_SLOTS / PER_PAGE }, (_, i) => i)

  return (
    <figure className="kit">
      <ol className="kit-pads" aria-label={`Sample names, page ${page + 1}`}>
        {Array.from({ length: PER_PAGE }, (_, i) => {
          const slot = page * PER_PAGE + i
          const name = pack.samples[slot] || 'Empty'
          const tracks = example.filter((e) => e.sample === slot).map((e) => e.track)
          return (
            <li key={slot} title={name} className={tracks.length ? 'example' : undefined}>
              <span className="kit-pad">{FIRST_PAD + i}</span>
              <span className="kit-name">{breakable(name)}</span>
              {tracks.length > 0 && <span className="kit-use">Drum {tracks.join(', ')}</span>}
            </li>
          )
        })}
      </ol>
      <figcaption>
        <span className="kit-pages" role="group" aria-label="Sample page">
          Page
          <button
            type="button"
            aria-label="Previous page"
            title="Like the ▲ button on the Circuit Tracks"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            ▲
          </button>
          {pages.map((n) => (
            <button key={n} type="button" aria-pressed={n === page} onClick={() => setPage(n)}>
              {n + 1}
            </button>
          ))}
          <button
            type="button"
            aria-label="Next page"
            title="Like the ▼ button on the Circuit Tracks"
            disabled={page === pages.length - 1}
            onClick={() => setPage(page + 1)}
          >
            ▼
          </button>
        </span>
        Pads 17–32. The Circuit Tracks doesn’t say which page it’s on, so change it here too.
        {example.length > 0 && ' Marked: what the example uses.'}
      </figcaption>
    </figure>
  )
}
