/** The landing page's hero video. See docs/hero-video.md for how it is made. */
export type HeroVideo = {
  /** Sources in order of preference, e.g. WebM then MP4 for Safari. */
  sources: { src: string; type: string }[]
  /** A still from the video, shown before it plays and under reduced motion. */
  poster: string
}

const base = import.meta.env.BASE_URL

/**
 * Undefined when there is no video: the landing page then shows its animated pad grid.
 * Made with Seedance 2.5 on Higgsfield; see docs/hero-video.md.
 */
export const heroVideo: HeroVideo | undefined = {
  sources: [
    { src: `${base}media/hero.webm`, type: 'video/webm' },
    { src: `${base}media/hero.mp4`, type: 'video/mp4' },
  ],
  poster: `${base}media/hero-poster.jpg`,
}
