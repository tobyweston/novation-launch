import { useEffect, useState } from 'react'

export type Route =
  | { page: 'landing' }
  | { page: 'learn'; pathId?: string }
  | { page: 'start' }
  | { page: 'panel' }
  | { page: 'emulator' }
  | { page: 'capture' }
  | { page: 'check' }
  | { page: 'lesson'; lessonId: string }
  | { page: 'genre'; genreId: string }

const fixed: Record<string, Route> = {
  '#/learn': { page: 'learn' },
  '#/start': { page: 'start' },
  '#/panel': { page: 'panel' },
  '#/emulator': { page: 'emulator' },
  '#/capture': { page: 'capture' },
  '#/check': { page: 'check' },
}

export function parseHash(hash: string): Route {
  const known = fixed[hash]
  if (known) return known
  const learn = /^#\/learn\/([^/]+)$/.exec(hash)
  if (learn) return { page: 'learn', pathId: decodeURIComponent(learn[1]!) }
  const genre = /^#\/genre\/([^/]+)$/.exec(hash)
  if (genre) return { page: 'genre', genreId: decodeURIComponent(genre[1]!) }
  const match = /^#\/lesson\/([^/]+)$/.exec(hash)
  return match ? { page: 'lesson', lessonId: decodeURIComponent(match[1]!) } : { page: 'landing' }
}

export const lessonHref = (lessonId: string) => `#/lesson/${encodeURIComponent(lessonId)}`
export const learnHref = (pathId?: string) =>
  pathId ? `#/learn/${encodeURIComponent(pathId)}` : '#/learn'
export const genreHref = (genreId: string) => `#/genre/${encodeURIComponent(genreId)}`

/** Hash-based routing, so pages survive a reload and work on GitHub Pages without server config. */
export function useHashRoute(): Route {
  const [route, setRoute] = useState(() => parseHash(window.location.hash))
  useEffect(() => {
    const onChange = () => {
      const hash = window.location.hash
      // In-page anchors such as skip links (#main) aren't routes: leave the page as it is.
      if (hash && !hash.startsWith('#/')) return
      setRoute(parseHash(hash))
      document.documentElement.scrollTop = 0
    }
    window.addEventListener('hashchange', onChange)
    return () => window.removeEventListener('hashchange', onChange)
  }, [])
  return route
}
