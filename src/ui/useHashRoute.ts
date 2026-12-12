import { useEffect, useState } from 'react'

export type Route =
  | { page: 'path' }
  | { page: 'panel' }
  | { page: 'emulator' }
  | { page: 'capture' }
  | { page: 'lesson'; lessonId: string }
  | { page: 'genre'; genreId: string }

export function parseHash(hash: string): Route {
  if (hash === '#/panel') return { page: 'panel' }
  if (hash === '#/emulator') return { page: 'emulator' }
  if (hash === '#/capture') return { page: 'capture' }
  const genre = /^#\/genre\/([^/]+)$/.exec(hash)
  if (genre) return { page: 'genre', genreId: decodeURIComponent(genre[1]!) }
  const match = /^#\/lesson\/([^/]+)$/.exec(hash)
  return match ? { page: 'lesson', lessonId: decodeURIComponent(match[1]!) } : { page: 'path' }
}

export const lessonHref = (lessonId: string) => `#/lesson/${encodeURIComponent(lessonId)}`
export const genreHref = (genreId: string) => `#/genre/${encodeURIComponent(genreId)}`

/** Hash-based routing, so pages survive a reload and work on GitHub Pages without server config. */
export function useHashRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => setRoute(parseHash(window.location.hash))
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
