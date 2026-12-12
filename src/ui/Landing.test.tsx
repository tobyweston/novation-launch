import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { emptyProgress } from '../progress/progress.ts'
import { testCatalog } from '../test/catalog.ts'
import { Landing } from './Landing.tsx'

// The real hero video is set in heroMedia.ts; these tests pass their own, or none.
vi.mock('./heroMedia.ts', () => ({ heroVideo: undefined }))

const catalog = testCatalog()
const video = {
  sources: [
    { src: '/media/hero.webm', type: 'video/webm' },
    { src: '/media/hero.mp4', type: 'video/mp4' },
  ],
  poster: '/media/hero-poster.jpg',
}

beforeEach(() => {
  // jsdom has no media playback.
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue()
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockReturnValue()
})

describe('Landing hero video', () => {
  it('shows the animated pad grid while there is no video', () => {
    const { container } = render(<Landing catalog={catalog} progress={emptyProgress()} />)
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelectorAll('.hero-pad')).toHaveLength(32)
    expect(screen.getByRole('button', { name: 'Pause animation' })).toBeInTheDocument()
  })

  it('plays a muted video with a poster, and pauses it on request', async () => {
    const user = userEvent.setup()
    const { container } = render(
      <Landing catalog={catalog} progress={emptyProgress()} video={video} />,
    )
    const el = container.querySelector('video')!
    expect(el.muted).toBe(true)
    expect(el).toHaveAttribute('poster', '/media/hero-poster.jpg')
    expect(container.querySelectorAll('video source')).toHaveLength(2)

    await user.click(screen.getByRole('button', { name: 'Pause video' }))
    expect(HTMLMediaElement.prototype.pause).toHaveBeenCalled()
    expect(screen.getByRole('button', { name: 'Play video' })).toBeInTheDocument()
  })

  it('falls back to the pad grid when the video fails to load', () => {
    const { container } = render(
      <Landing catalog={catalog} progress={emptyProgress()} video={video} />,
    )
    fireEvent.error(container.querySelectorAll('video source')[1]!)
    expect(container.querySelector('video')).toBeNull()
    expect(container.querySelectorAll('.hero-pad')).toHaveLength(32)
  })

  it('starts paused when the learner prefers reduced motion', () => {
    vi.stubGlobal('matchMedia', (query: string) => ({ matches: query.includes('reduce') }))
    render(<Landing catalog={catalog} progress={emptyProgress()} video={video} />)
    expect(screen.getByRole('button', { name: 'Play video' })).toBeInTheDocument()
    vi.unstubAllGlobals()
  })
})

describe('Landing lesson sets', () => {
  it('links each set of lessons to a view of just that set', () => {
    render(
      <Landing catalog={catalog} progress={{ version: 1, lessons: { first: { a: 'done' } } }} />,
    )
    expect(screen.getByRole('link', { name: /House/ })).toHaveAttribute('href', '#/learn/house')
    expect(screen.getByRole('link', { name: /See your lessons/ })).toHaveAttribute(
      'href',
      '#/learn/getting-started',
    )
  })
})
