import { useEffect, useRef, useState } from 'react'
import type { Catalog } from '../lessons/load.ts'
import type { Progress } from '../progress/progress.ts'
import { heroVideo, type HeroVideo } from './heroMedia.ts'
import { hasStarted, orderedPaths, resumePoint } from './learning.ts'
import { learnHref, lessonHref } from './useHashRoute.ts'

/** Which pads light in the hero: a four-on-the-floor kick, off-beat hats and a few synth notes. */
const LIT: Record<number, 'kick' | 'hat' | 'synth' | 'bass'> = {
  0: 'kick',
  4: 'kick',
  10: 'hat',
  14: 'hat',
  17: 'synth',
  19: 'synth',
  22: 'synth',
  24: 'bass',
  29: 'bass',
}

/** Track colours for the genre Paths, matching the hero's pad colours. */
const PATH_TONES = ['kick', 'hat', 'synth', 'bass'] as const

const prefersReducedMotion = () =>
  typeof window.matchMedia === 'function' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches

export function Landing({
  catalog,
  progress,
  video = heroVideo,
}: {
  catalog: Catalog
  progress: Progress
  /** The hero video; without one (or if it fails to load) the animated pad grid shows. */
  video?: HeroVideo
}) {
  // Under reduced motion the hero starts paused: the poster or a still pad grid.
  const [paused, setPaused] = useState(prefersReducedMotion)
  const [videoFailed, setVideoFailed] = useState(false)
  const showVideo = video && !videoFailed
  const returning = hasStarted(progress)
  const resume = resumePoint(catalog, progress)
  const paths = orderedPaths(catalog)
  const [first, ...genres] = paths

  return (
    <div className="landing">
      <a className="skip-link" href="#landing-main">
        Skip to content
      </a>
      <header className={`hero${paused ? ' paused' : ''}`}>
        <nav className="hero-nav" aria-label="Main">
          <a href="#/" className="wordmark-small" translate="no">
            Launch
          </a>
          <div className="hero-nav-links">
            <a href="#how">How it works</a>
            <a href="#/learn">Lessons</a>
            <a href="#/panel">Panel reference</a>
          </div>
        </nav>

        {showVideo ? (
          <HeroVideoPlayer video={video} paused={paused} onError={() => setVideoFailed(true)} />
        ) : (
          <div className="hero-art" aria-hidden="true">
            <div className="hero-panel">
              {Array.from({ length: 32 }, (_, i) => (
                <span
                  key={i}
                  className={`hero-pad ${LIT[i] ?? ''}`}
                  style={{ animationDelay: `${(i % 8) * 0.25}s` }}
                />
              ))}
            </div>
          </div>
        )}

        <div className="hero-copy" id="landing-main">
          <p className="wordmark-maker" translate="no">
            Novation
          </p>
          <h1 className="wordmark" translate="no">
            Launch
          </h1>
          <p className="hero-promise">
            From unboxing your Circuit Tracks to making music, one lesson at a time
          </p>
          <div className="hero-actions">
            {returning && resume ? (
              <>
                <a className="button primary large" href={lessonHref(resume.lesson.id)}>
                  Continue learning
                </a>
                <span className="muted">
                  {resume.lesson.title}
                  {resume.step ? `, step ${resume.step} of ${resume.lesson.steps.length}` : ''}
                </span>
              </>
            ) : (
              <>
                <a className="button primary large" href="#/start">
                  Start with unboxing
                </a>
                <a className="button quiet large" href="#how">
                  How it works
                </a>
              </>
            )}
          </div>
          <p className="independent">
            A companion app for learning the Circuit Tracks. Not made or endorsed by Novation or
            Focusrite.
          </p>
        </div>

        <button
          type="button"
          className="media-toggle"
          aria-pressed={paused}
          aria-label={`${paused ? 'Play' : 'Pause'} ${showVideo ? 'video' : 'animation'}`}
          onClick={() => setPaused(!paused)}
        >
          {paused ? (
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <path d="M3 1.5v11l9-5.5z" fill="currentColor" />
            </svg>
          ) : (
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
              <rect x="2" y="1" width="3" height="12" fill="currentColor" />
              <rect x="9" y="1" width="3" height="12" fill="currentColor" />
            </svg>
          )}
        </button>
      </header>

      <main>
        <section id="how" className="landing-section" aria-labelledby="how-title">
          <h2 id="how-title" className="display">
            How it works
          </h2>
          <p className="lead">
            The lessons teach you how to use the Circuit Tracks,{' '}
            <mark>even if you've never touched one</mark>. You follow along on the device, and the
            app shows you which buttons to press and what they do.
          </p>
          <ol className="how-steps">
            <li>
              <span className="how-number">Step 1</span>
              <h3>Connect your device</h3>
              <p>
                Plug it into your computer with the USB cable, switch it on and open this page in
                Chrome or Edge.
              </p>
            </li>
            <li>
              <span className="how-number">Step 2</span>
              <h3>Choose a tutorial</h3>
              <p>
                Start with the unboxing tutorial. If you know your way around already, learn to
                create specific styles of music or recreate some classics.
              </p>
            </li>
            <li>
              <span className="how-number">Step 3</span>
              <h3>Follow along</h3>
              <p>
                The app highlights each button, pad or knob as you need it and tells you what you
                should see or hear.
              </p>
            </li>
          </ol>
        </section>

        <section className="landing-band" aria-labelledby="listens-title">
          <div className="landing-band-inner">
            <div>
              <h2 id="listens-title" className="display">
                Interactive tutorials
              </h2>
              <p className="lead">
                When your device is connected, the app can programme it for you and listen as you
                play to track your progress.
              </p>
              <p className="muted">
                If you don't have your Circuit Tracks with you, you can try the tutorials with a
                simple emulator.
              </p>
            </div>
            <div className="listen-demo" aria-hidden="true">
              <p className="listen-state">
                <span className="dot live" /> Listening to your Circuit Tracks
              </p>
              <p className="muted">Sweep the Master Filter</p>
              <p className="listen-heard">
                Heard it: <mark>Master Filter</mark>
              </p>
            </div>
          </div>
        </section>

        <section className="landing-section" aria-labelledby="paths-title">
          <h2 id="paths-title" className="display">
            Lessons
          </h2>
          <div className="landing-paths">
            {first && (
              <a className="path-feature" href={returning ? learnHref(first.id) : '#/start'}>
                <span>Start here, {first.lessons.length} short lessons</span>
                <h3>{first.title}</h3>
                <p>{first.summary}</p>
                <span className="path-feature-action">
                  {returning ? 'See your lessons' : 'Start the first lesson'}
                </span>
              </a>
            )}
            {genres.map((path, i) => (
              <a key={path.id} className="path-card" href={learnHref(path.id)}>
                <span className={`tone ${PATH_TONES[i % PATH_TONES.length]}`} aria-hidden="true" />
                <h3>{path.title}</h3>
                <p>{path.summary}</p>
              </a>
            ))}
          </div>
        </section>
      </main>

      <footer className="landing-footer">
        <span>
          Novation Launch is an independent project. Circuit Tracks, Novation and Focusrite are
          trademarks of Focusrite Audio Engineering Ltd.
        </span>
        <span>Open source · Lessons under CC BY-SA</span>
      </footer>
    </div>
  )
}

/** A muted, looping background video that follows the pause control and reports load failure. */
function HeroVideoPlayer({
  video,
  paused,
  onError,
}: {
  video: HeroVideo
  paused: boolean
  onError: () => void
}) {
  const ref = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (paused) el.pause()
    else void el.play()?.catch(() => {})
  }, [paused])

  return (
    <video
      ref={ref}
      className="hero-video"
      poster={video.poster}
      muted
      loop
      playsInline
      autoPlay={!paused}
      preload="metadata"
      aria-hidden="true"
      tabIndex={-1}
    >
      {video.sources.map((source, i) => (
        <source
          key={source.src}
          src={source.src}
          type={source.type}
          onError={i === video.sources.length - 1 ? onError : undefined}
        />
      ))}
    </video>
  )
}
