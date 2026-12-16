import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import Markdown from 'react-markdown'
import { matchesExpectation } from '../device/match.ts'
import { keyboardLabels } from '../lessons/keyboard.ts'
import type { Catalog } from '../lessons/load.ts'
import type { Mentions } from '../lessons/mentions.ts'
import { partOf } from '../lessons/part.ts'
import { recommendedPacks, type RecommendedPack } from '../lessons/recommendedPacks.ts'
import type { Lesson, Step, Target } from '../lessons/schema.ts'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { rearControls } from '../panel/circuitTracksRear.ts'
import { findControl } from '../panel/panelMap.ts'
import {
  completeStep,
  lessonStatus,
  nextLesson,
  resetLesson,
  skipStep,
  stepOutcome,
  type Progress,
} from '../progress/progress.ts'
import { useDevice, useDeviceChoice, useDeviceEvents, useDeviceStatus } from './device.tsx'
import { HearTarget } from './HearTarget.tsx'
import { KitNames } from './KitNames.tsx'
import { RecommendedPacks } from './RecommendedPacks.tsx'
import { Tip } from './Tip.tsx'
import { isFactoryPack, type PackInfo } from '../device/pack.ts'
import { usePack } from './usePack.ts'
import { pathOf } from './learning.ts'
import { HighlightPhoto } from './HighlightPhoto.tsx'
import { Instructions } from './Instructions.tsx'
import { genreHref, learnHref, lessonHref } from './useHashRoute.ts'

type Props = {
  lesson: Lesson
  catalog: Catalog
  progress: Progress
  update: (change: (p: Progress) => Progress) => void
}

/** What the app heard that completed a Detected Step, in the learner's words. */
function describeHeard(step: Step): string {
  if (step.kind !== 'detected') return ''
  if (step.expect.type === 'device-connected') return 'Circuit Tracks connected'
  const names = (step.highlight ?? []).flatMap(
    (id) => findControl(circuitTracksPanel, id)?.label ?? [],
  )
  if (names.length) return names.join(', ')
  return { 'note-on': 'a pad', cc: 'a knob turn', 'program-change': 'a sound change' }[
    step.expect.type
  ]
}

/** The index of the first Step not yet done or skipped at or after `from`, wrapping round to the
 * start; `lesson.steps.length` when every Step is finished. `alsoDone` counts as finished. */
function nextOpen(lesson: Lesson, progress: Progress, from: number, alsoDone?: string): number {
  const open = (i: number) => {
    const id = lesson.steps[i]!.id
    return id !== alsoDone && !stepOutcome(lesson, progress, id)
  }
  for (let i = from; i < lesson.steps.length; i++) if (open(i)) return i
  for (let i = 0; i < from; i++) if (open(i)) return i
  return lesson.steps.length
}

/** The Drum tracks a Step works on, with the sample the lesson's finished part gives each. */
function drumSounds(lesson: Lesson, step: Step): { track: number; sample: number }[] | undefined {
  const tracks = (step.highlight ?? []).flatMap((id) => {
    const match = /^drum-(\d)$/.exec(id)
    return match ? [Number(match[1])] : []
  })
  if (tracks.length === 0) return undefined
  // A part that names no sample plays the first kit: kick, snare, closed hat, open hat.
  return (lesson.target?.drums ?? []).flatMap(({ track, sample = (track - 1) * 2 }) =>
    tracks.includes(track) ? [{ track, sample }] : [],
  )
}

export function LessonPlayer({ lesson, catalog, progress, update }: Props) {
  const status = lessonStatus(lesson, progress)
  const path = pathOf(catalog, lesson)
  const genre = lesson.genre ? catalog.genres[lesson.genre] : undefined
  const [heard, setHeard] = useState<string>()
  // The Step on screen: the first unfinished one at first, then wherever the learner moves.
  // `lesson.steps.length` means the "Lesson complete" view.
  const [view, setView] = useState(() => nextOpen(lesson, progress, 0))
  // Move focus to each new Step, but not to the first one shown when the page opens.
  const [moved, setMoved] = useState(false)
  const position = path ? path.lessons.indexOf(lesson.id) + 1 : 0
  const total = lesson.steps.length
  const step = lesson.steps[view]
  const finished = status === 'complete'
  const device = useDevice()
  const emulated = useDeviceChoice()?.choice === 'emulator'
  // Only lessons that make music care which sounds are loaded.
  const { pack, readAgain } = usePack(device, lesson.target !== undefined)

  // Offer sounds where a Step asks for them, and on a track build's introduction if that has no
  // picture of its own.
  const bareIntro =
    lesson.kind === 'track-build' && view === 0 && !step?.highlight && !step?.screenshots
  const suggested =
    bareIntro || step?.suggestPacks ? recommendedPacks[lesson.genre ?? ''] : undefined

  // Which of the two "hear" buttons started the player.
  const [playing, setPlaying] = useState<string>()
  const stepPart = lesson.target && step ? partOf(lesson.target, step) : undefined

  // Where the Step puts a second copy of its main button, in the pinned bar.
  const [barSlot, setBarSlot] = useState<HTMLElement | null>(null)

  const goTo = (index: number) => {
    setHeard(undefined)
    setMoved(true)
    setView(index)
  }
  const finish = (stepId: string, record: (p: Progress) => Progress, what?: string) => {
    setHeard(what)
    setMoved(true)
    setView(nextOpen(lesson, progress, view + 1, stepId))
    update(record)
  }

  return (
    <article className="lesson-player">
      <header className="lesson-head">
        <div>
          <a href={path ? learnHref(path.id) : '#/learn'} className="back">
            {path ? `${path.title}, lesson ${position} of ${path.lessons.length}` : 'All lessons'}
          </a>
          <h1 className="page-title">{lesson.title}</h1>
          <p className="muted lesson-summary">{lesson.summary}</p>
          {lesson.estimatedMinutes && (
            <p className="lesson-duration">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <circle cx="8" cy="8" r="6.5" stroke="currentColor" strokeWidth="1.5" />
                <path
                  d="M8 4.5V8l2.5 1.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Takes about {lesson.estimatedMinutes} minutes
            </p>
          )}
          {pack && (
            <p className="from-device">
              On {emulated ? 'the emulator' : 'your Circuit Tracks'}:{' '}
              <strong>{isFactoryPack(pack) ? 'factory sounds' : 'your own sounds'}</strong> (
              {pack.name}).
              {lesson.soundPack.id === 'factory' &&
                !isFactoryPack(pack) &&
                ' This lesson was written for the factory sounds.'}{' '}
              <button type="button" className="link" onClick={readAgain}>
                Read again
              </button>
            </p>
          )}
        </div>
        <div className="lesson-tools">
          {lesson.target && (
            <HearTarget
              target={lesson.target}
              label="Hear the whole track"
              active={playing === 'whole'}
              onPlay={() => setPlaying('whole')}
            />
          )}
          {genre && <a href={genreHref(genre.id)}>About {genre.title}</a>}
          {status !== 'not-started' && (
            <button
              type="button"
              className="link"
              onClick={() => {
                update((p) => resetLesson(p, lesson))
                goTo(0)
                setMoved(false)
              }}
            >
              Start again
            </button>
          )}
        </div>
      </header>

      {step ? (
        <StepCard
          key={step.id}
          step={step}
          pack={pack}
          suggested={suggested}
          target={lesson.target}
          part={
            stepPart && (
              <HearTarget
                target={stepPart}
                label="Hear this step’s part"
                active={playing === step.id}
                onPlay={() => setPlaying(step.id)}
              />
            )
          }
          backupHref={
            catalog.lessons['components-and-firmware']
              ? lessonHref('components-and-firmware')
              : undefined
          }
          example={drumSounds(lesson, step)}
          index={view}
          total={total}
          outcome={stepOutcome(lesson, progress, step.id)}
          heard={heard}
          focusOnShow={moved}
          barSlot={barSlot}
          onDone={(what) => finish(step.id, (p) => completeStep(p, lesson, step.id), what)}
          onSkip={() => finish(step.id, (p) => skipStep(p, lesson, step.id))}
          onContinue={() => goTo(nextOpen(lesson, progress, view + 1))}
        />
      ) : finished ? (
        <LessonComplete
          lesson={lesson}
          next={path && nextLesson(path, catalog, progress)}
          pathTitle={path?.title}
        />
      ) : null}

      <nav className="step-nav" aria-label="Steps">
        <button
          type="button"
          className="step-chevron"
          aria-label="Previous step"
          title="Previous step"
          disabled={view === 0}
          onClick={() => goTo(view - 1)}
        >
          <Chevron direction="left" />
        </button>
        <ol className="step-strip">
          {lesson.steps.map((s, i) => {
            const outcome = stepOutcome(lesson, progress, s.id)
            const title = s.title ?? `Step ${i + 1}`
            const state = outcome ?? 'todo'
            const label = { done: 'done', skipped: 'skipped', todo: 'not done' }[state]
            return (
              <li key={s.id}>
                <button
                  type="button"
                  className={`${state}${i === view ? ' viewing' : ''}`}
                  aria-current={i === view ? 'step' : undefined}
                  aria-label={`Step ${i + 1}: ${title}, ${label}`}
                  title={title}
                  onClick={() => goTo(i)}
                />
              </li>
            )
          })}
        </ol>
        <span className="nav-action" ref={setBarSlot} />
        {view < total - 1 || (view === total - 1 && finished) ? (
          <button
            type="button"
            className="step-chevron"
            aria-label={view === total - 1 ? 'Finish' : 'Next step'}
            title={view === total - 1 ? 'Finish' : 'Next step'}
            onClick={() => goTo(view + 1)}
          >
            <Chevron direction="right" />
          </button>
        ) : (
          <span className="step-chevron" aria-hidden="true" />
        )}
      </nav>

      <div className="lesson-progress">
        <details className="all-steps">
          <summary>All steps</summary>
          <ol>
            {lesson.steps.map((s, i) => {
              const outcome = stepOutcome(lesson, progress, s.id)
              return (
                <li key={s.id} className={i === view ? 'current' : (outcome ?? 'todo')}>
                  <button type="button" className="link" onClick={() => goTo(i)}>
                    {s.title ?? `Step ${i + 1}`}
                  </button>
                  {outcome === 'done' && <span className="muted"> (done)</span>}
                  {outcome === 'skipped' && <span className="muted"> (skipped)</span>}
                  {s.optional && !outcome && <span className="muted"> (optional)</span>}
                </li>
              )
            })}
          </ol>
        </details>
        {lesson.sources && (
          <details className="sources">
            <summary>Based on</summary>
            <section aria-label="Based on">
              <ul>
                {lesson.sources.map((source) => (
                  <li key={source.url}>
                    <a href={source.url} target="_blank" rel="noreferrer">
                      {source.label}
                    </a>
                  </li>
                ))}
              </ul>
            </section>
          </details>
        )}
      </div>
    </article>
  )
}

function StepCard({
  step,
  pack,
  example,
  suggested,
  backupHref,
  part,
  target,
  index,
  total,
  outcome,
  heard,
  focusOnShow,
  barSlot,
  onDone,
  onSkip,
  onContinue,
}: {
  step: Step
  /** The Pack read from the Device, on lessons that make music. */
  pack?: PackInfo
  /** Set on Steps that work on Drum tracks: the samples the finished part uses. */
  example?: { track: number; sample: number }[]
  /** Sound Packs to offer on this Step. */
  suggested?: RecommendedPack[]
  backupHref?: string
  /** The button that plays just what this Step adds. */
  part?: ReactNode
  /** The Lesson's finished track, for its scale and key. */
  target?: Target
  index: number
  total: number
  /** Set when the learner has already finished this Step. */
  outcome?: 'done' | 'skipped'
  /** What the app heard that completed the previous Step, if anything. */
  heard?: string
  /** Focus and scroll to the Step's title when it appears. */
  focusOnShow?: boolean
  barSlot: HTMLElement | null
  onDone: (heard?: string) => void
  onSkip: () => void
  /** Move on from a Step that is already finished. */
  onContinue: () => void
}) {
  const [showVideo, setShowVideo] = useState(false)
  // What the line of instructions under the pointer names.
  const [pointed, setPointed] = useState<Mentions>()
  const title = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    if (!focusOnShow || !title.current) return
    title.current.focus({ preventScroll: true })
    title.current.closest('.step-layout')?.scrollIntoView?.({ block: 'start' })
  }, [focusOnShow])
  const [actions, actionsOffScreen] = useOffScreen()
  const device = useDevice()
  const status = useDeviceStatus(device)
  const connected = status === 'connected'

  // Detected Steps tick themselves off when the Device sends what they expect.
  useDeviceEvents(device, (event) => {
    if (!outcome && step.kind === 'detected' && matchesExpectation(step.expect, event))
      onDone(describeHeard(step))
  })
  const alreadyConnected =
    !outcome && step.kind === 'detected' && step.expect.type === 'device-connected' && connected
  useEffect(() => {
    if (alreadyConnected) onDone(describeHeard(step))
  }, [alreadyConnected, onDone, step])

  const kit = pack && example && <KitNames pack={pack} example={example} />

  const panel = step.highlight || step.screenshots

  // The button that finishes this Step. A finished Step needs none: the next arrow moves on.
  const mainLabel = { 'self-tick': 'Done', detected: 'Mark as done', applied: 'I did it myself' }[
    step.kind
  ]

  return (
    <div className={`step-layout${panel ? ' with-panel' : ''}`}>
      <section className="step-card" aria-labelledby="step-title">
        {heard && (
          <p role="status" className="heard">
            <CheckIcon /> Heard it: {heard}. On to the next step.
          </p>
        )}
        <p className="step-count">
          Step {index + 1} of {total}
          {step.optional && ', optional'}
        </p>
        <h2 id="step-title" ref={title} tabIndex={-1}>
          {step.title ?? `Step ${index + 1}`}
        </h2>

        <Instructions text={step.instructions} onPoint={step.highlight && setPointed} />
        {part && <div className="hear-part">{part}</div>}

        {step.success && (
          <div className="success">
            <p className="success-label">You'll know it's right when</p>
            <p>{step.success}</p>
          </div>
        )}

        {step.links && (
          <ul className="links">
            {step.links.map((link) => (
              <li key={link.url}>
                <a href={link.url} target="_blank" rel="noreferrer">
                  {link.label} <span aria-hidden="true">↗</span>
                  <span className="visually-hidden"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        )}

        {step.video &&
          (showVideo ? (
            <iframe
              className="video"
              title="Video for this step"
              src={`https://www.youtube-nocookie.com/embed/${step.video.youtubeId}?start=${step.video.start}${step.video.end !== undefined ? `&end=${step.video.end}` : ''}`}
              allow="encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <button type="button" className="button" onClick={() => setShowVideo(true)}>
              Watch video
            </button>
          ))}

        {suggested && <RecommendedPacks packs={suggested} backupHref={backupHref} />}

        {outcome && (
          <p className="step-finished">
            <CheckIcon /> {outcome === 'done' ? 'You’ve done this step' : 'You skipped this step'}
          </p>
        )}

        {!outcome && step.kind === 'detected' && (
          <p className="listening">
            <span className={`dot${connected ? ' live' : ''}`} aria-hidden="true" />
            {connected
              ? 'Listening. This step ticks itself off when you do it on your Circuit Tracks.'
              : 'Connect your Circuit Tracks at the top of the page and the app can tick this off for you. Or you can mark it done yourself.'}
          </p>
        )}

        {outcome ? (
          <div className="actions">
            <button type="button" className="button primary" onClick={onContinue}>
              Continue
            </button>
          </div>
        ) : (
          <div className="actions" ref={actions}>
            {step.kind === 'self-tick' && (
              <button type="button" className="button primary" onClick={() => onDone()}>
                Done
              </button>
            )}
            {step.kind === 'detected' && (
              <button type="button" className="button" onClick={() => onDone()}>
                Mark as done
              </button>
            )}
            {step.kind === 'applied' && (
              <>
                <Tip text="Choose this if you've already made the change on your Circuit Tracks. The app won't send anything.">
                  <button type="button" className="button primary" onClick={() => onDone()}>
                    I did it myself
                  </button>
                </Tip>
                <Tip
                  text={
                    connected
                      ? 'The app will set this up on your Circuit Tracks and mark the step done. You’ll hear it when you press Play or tap the lit pad.'
                      : 'The app can do this step for you. Connect your Circuit Tracks first.'
                  }
                >
                  <button
                    type="button"
                    className="button"
                    disabled={!connected}
                    onClick={() => {
                      device.send(step.apply)
                      onDone()
                    }}
                  >
                    Set it up for me
                  </button>
                </Tip>
              </>
            )}
            {step.optional && (
              <button type="button" className="button quiet" onClick={onSkip}>
                Skip
              </button>
            )}
          </div>
        )}

        {step.troubleshoot && (
          <details className="troubleshoot">
            <summary>Not working?</summary>
            <ul>
              {step.troubleshoot.map((tip) => (
                <li key={tip}>
                  <Markdown>{tip}</Markdown>
                </li>
              ))}
            </ul>
          </details>
        )}
      </section>

      {!outcome &&
        actionsOffScreen &&
        barSlot &&
        createPortal(
          <button type="button" className="button primary" onClick={() => onDone()}>
            {mainLabel}
          </button>,
          barSlot,
        )}

      {panel && (
        <div className={`step-panel${kit ? ' with-kit' : ''}`}>
          {step.highlight && (
            <figure>
              <HighlightPhoto
                highlight={pointed?.controls ?? step.highlight}
                labels={{
                  ...keyboardLabels(target, pointed?.controls ?? step.highlight, step.hear),
                  ...pointed?.labels,
                }}
                callouts={pointed?.controls.filter((id) => !id.startsWith('pad-'))}
              />
              <figcaption>
                The buttons and knobs for this step are lit up.{' '}
                {step.highlight.some((id) => !rearControls[id]) && (
                  <>
                    <a href="#/panel">Open the panel reference</a>.{' '}
                  </>
                )}
                Photo: Novation.
              </figcaption>
            </figure>
          )}
          {kit}
          {step.screenshots?.map((shot) => (
            <figure key={shot.src} className="screenshot">
              <a href={`${import.meta.env.BASE_URL}${shot.src}`} target="_blank" rel="noreferrer">
                <img src={`${import.meta.env.BASE_URL}${shot.src}`} alt={shot.alt} />
              </a>
              <figcaption>
                {shot.caption && <>{shot.caption} </>}Screenshot: Novation Components.
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </div>
  )
}

/** Height of the pinned step bar, which covers the bottom of the window. */
const BAR_HEIGHT = 64

/** A ref for an element, and whether that element is currently out of sight. */
function useOffScreen(): [(element: HTMLElement | null) => void, boolean] {
  const [element, setElement] = useState<HTMLElement | null>(null)
  const [offScreen, setOffScreen] = useState(false)
  useEffect(() => {
    if (!element || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => setOffScreen(entries.at(-1)!.intersectionRatio < 0.9),
      { rootMargin: `0px 0px -${BAR_HEIGHT}px 0px`, threshold: 0.9 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [element])
  return [setElement, element !== null && offScreen]
}

/** An oversize chevron for moving between Steps. */
function Chevron({ direction }: { direction: 'left' | 'right' }) {
  return (
    <svg width="20" height="40" viewBox="0 0 28 56" fill="none" aria-hidden="true">
      <path
        d={direction === 'left' ? 'M22 4 6 28l16 24' : 'M6 4l16 24L6 52'}
        stroke="currentColor"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 22 22" fill="none" aria-hidden="true">
      <circle cx="11" cy="11" r="9.5" stroke="currentColor" strokeWidth="2" />
      <path d="M6.5 11.5l3 3 6-6.5" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function LessonComplete({
  lesson,
  next,
  pathTitle,
}: {
  lesson: Lesson
  next: Lesson | undefined
  pathTitle: string | undefined
}) {
  return (
    <section className="step-card complete" aria-labelledby="complete-title">
      <h2 id="complete-title" className="complete-title">
        <CheckIcon /> Lesson complete
      </h2>
      {lesson.target && (
        <p className="lead">
          Play your pattern on the Circuit Tracks, then press Hear the whole track above to compare.
        </p>
      )}
      <div className="actions">
        {next ? (
          <a
            className="button primary large"
            href={lessonHref(next.id)}
            aria-label={`Next: ${next.title}`}
          >
            Next: {next.title}
          </a>
        ) : (
          <a className="button primary large" href="#/learn">
            Back to {pathTitle ?? 'your lessons'}
          </a>
        )}
      </div>
    </section>
  )
}
