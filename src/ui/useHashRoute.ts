import { useEffect, useState } from 'react'

export type Route =
  | { page: 'path' }
  | { page: 'panel' }
  | { page: 'emulator' }
  | { page: 'capture' }
  | { page: 'lesson'; lessonId: string }

export function parseHash(hash: string): Route {
  if (hash === '#/panel') return { page: 'panel' }
  if (hash === '#/emulator') return { page: 'emulator' }
  if (hash === '#/capture') return { page: 'capture' }
  const match = /^#\/lesson\/([^/]+)$/.exec(hash)
  return match ? { page: 'lesson', lessonId: decodeURIComponent(match[1]!) } : { page: 'path' }
}

export const lessonHref = (lessonId: string) => `#/lesson/${encodeURIComponent(lessonId)}`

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
