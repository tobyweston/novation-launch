import Markdown from 'react-markdown'
import type { Catalog } from '../lessons/load.ts'
import type { GenreCard } from '../lessons/schema.ts'
import { lessonHref } from './useHashRoute.ts'

export function GenrePage({ genre, catalog }: { genre: GenreCard; catalog: Catalog }) {
  const lessons = Object.values(catalog.lessons).filter((l) => l.genre === genre.id)

  return (
    <article className="genre" aria-labelledby="genre-title">
      <a href="#/" className="back">
        ← All lessons
      </a>
      <h2 id="genre-title">{genre.title}</h2>
      <p className="lead">{genre.summary}</p>

      <dl className="genre-facts">
        <dt>Tempo</dt>
        <dd>
          {genre.tempo.min === genre.tempo.max
            ? genre.tempo.min
            : `${genre.tempo.min}–${genre.tempo.max}`}{' '}
          BPM
        </dd>
        {genre.swing && (
          <>
            <dt>Swing</dt>
            <dd>{genre.swing}</dd>
          </>
        )}
        <dt>Gear</dt>
        <dd>{genre.gear.join(', ')}</dd>
      </dl>

      <h3>History</h3>
      <Markdown>{genre.history}</Markdown>

      <h3>Signature patterns</h3>
      <ul>
        {genre.signaturePatterns.map((p) => (
          <li key={p.name}>
            <strong>{p.name}</strong>: {p.description}
          </li>
        ))}
      </ul>

      <h3>Listen to</h3>
      <ul>
        {genre.referenceTracks.map((t) => (
          <li key={`${t.artist}-${t.title}`}>
            {t.url ? (
              <a href={t.url} target="_blank" rel="noreferrer">
                {trackName(t)}
              </a>
            ) : (
              trackName(t)
            )}
          </li>
        ))}
      </ul>

      {lessons.length > 0 && (
        <>
          <h3>Lessons</h3>
          <ul>
            {lessons.map((l) => (
              <li key={l.id}>
                <a href={lessonHref(l.id)} aria-label={`Start: ${l.title}`}>
                  {l.title}
                </a>
              </li>
            ))}
          </ul>
        </>
      )}
    </article>
  )
}

function trackName(t: { artist: string; title: string; year?: number }) {
  return `${t.artist} – ${t.title}${t.year ? ` (${t.year})` : ''}`
}
