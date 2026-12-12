import { useEffect, useState } from 'react'
import { matchesExpectation } from '../device/match.ts'
import Markdown from 'react-markdown'
import type { Catalog } from '../lessons/load.ts'
import type { Lesson, Step } from '../lessons/schema.ts'
import {
  completeStep,
  currentStep,
  lessonStatus,
  nextLesson,
  resetLesson,
  skipStep,
  stepOutcome,
  type Progress,
} from '../progress/progress.ts'
import { useDevice, useDeviceEvents, useDeviceStatus } from './device.tsx'
import { HearTarget } from './HearTarget.tsx'
import { PanelView } from './PanelView.tsx'
import { genreHref, lessonHref } from './useHashRoute.ts'

type Props = {
  lesson: Lesson
  catalog: Catalog
  progress: Progress
  update: (change: (p: Progress) => Progress) => void
}

export function LessonPlayer({ lesson, catalog, progress, update }: Props) {
  const step = currentStep(lesson, progress)
  const status = lessonStatus(lesson, progress)
  const path = Object.values(catalog.paths).find((p) => p.lessons.includes(lesson.id))
  const genre = lesson.genre ? catalog.genres[lesson.genre] : undefined

  return (
    <article className="lesson-player">
      <a href="#/" className="back">
        ← {path?.title ?? 'All lessons'}
      </a>
      <header>
        <h2>{lesson.title}</h2>
        <p>{lesson.summary}</p>
        {lesson.target && <HearTarget target={lesson.target} />}
        {genre && (
          <p>
            <a href={genreHref(genre.id)}>About {genre.title}</a>
          </p>
        )}
        {status !== 'not-started' && (
          <button
            type="button"
            className="link"
            onClick={() => update((p) => resetLesson(p, lesson))}
          >
            Start again
          </button>
        )}
      </header>

      <div className="player-layout">
        <ol className="step-list" aria-label="Steps">
          {lesson.steps.map((s, i) => {
            const outcome = stepOutcome(lesson, progress, s.id)
            return (
              <li key={s.id} className={s.id === step?.id ? 'current' : (outcome ?? 'todo')}>
                <span className="marker">
                  {outcome === 'done' ? '✓' : outcome === 'skipped' ? '–' : i + 1}
                </span>
                {s.title ?? `Step ${i + 1}`}
                {s.optional && <span className="muted"> (optional)</span>}
              </li>
            )
          })}
        </ol>

        {step ? (
          <StepCard
            key={step.id}
            step={step}
            index={lesson.steps.indexOf(step)}
            total={lesson.steps.length}
            onDone={() => update((p) => completeStep(p, lesson, step.id))}
            onSkip={() => update((p) => skipStep(p, lesson, step.id))}
          />
        ) : (
          <LessonComplete
            next={path && nextLesson(path, catalog, progress)}
            pathTitle={path?.title}
          />
        )}
      </div>

      {lesson.sources && (
        <section className="sources" aria-labelledby="sources-title">
          <h3 id="sources-title">Based on</h3>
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
      )}
    </article>
  )
}

function StepCard({
  step,
  index,
  total,
  onDone,
  onSkip,
}: {
  step: Step
  index: number
  total: number
  onDone: () => void
  onSkip: () => void
}) {
  const [showVideo, setShowVideo] = useState(false)
  const device = useDevice()
  const status = useDeviceStatus(device)
  const connected = status === 'connected'

  // Detected Steps tick themselves off when the Device sends what they expect.
  useDeviceEvents(device, (event) => {
    if (step.kind === 'detected' && matchesExpectation(step.expect, event)) onDone()
  })
  const alreadyConnected =
    step.kind === 'detected' && step.expect.type === 'device-connected' && connected
  useEffect(() => {
    if (alreadyConnected) onDone()
  }, [alreadyConnected, onDone])

  return (
    <section className="step-card" aria-labelledby="step-title">
      <span className="eyebrow">
        Step {index + 1} of {total}
      </span>
      <h3 id="step-title">
        {step.title ?? `Step ${index + 1}`}
        {step.optional && <span className="muted"> (optional)</span>}
      </h3>

      <div className="instructions">
        <Markdown>{step.instructions}</Markdown>
      </div>

      {step.highlight && <PanelView highlight={step.highlight} />}

      {step.links && (
        <ul className="links">
          {step.links.map((link) => (
            <li key={link.url}>
              <a href={link.url} target="_blank" rel="noreferrer">
                {link.label} ↗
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

      {step.kind === 'detected' && (
        <p className="note">
          {connected
            ? 'Listening to your Circuit Tracks: the app ticks this off when it detects it.'
            : 'The app ticks this off when it detects it on your Circuit Tracks. Connect it at the top of the page, or mark it done yourself.'}
        </p>
      )}

      <div className="actions">
        {step.kind === 'self-tick' && (
          <button type="button" className="button primary" onClick={onDone}>
            Done
          </button>
        )}
        {step.kind === 'detected' && (
          <button type="button" className="button primary" onClick={onDone}>
            Mark as done
          </button>
        )}
        {step.kind === 'applied' && (
          <>
            <button
              type="button"
              className="button"
              disabled={!connected}
              title={connected ? undefined : 'Needs your Circuit Tracks connected'}
              onClick={() => {
                device.send(step.apply)
                onDone()
              }}
            >
              Do it for me
            </button>
            <button type="button" className="button primary" onClick={onDone}>
              I did it myself
            </button>
          </>
        )}
        {step.optional && (
          <button type="button" className="button" onClick={onSkip}>
            Skip
          </button>
        )}
      </div>
    </section>
  )
}

function LessonComplete({
  next,
  pathTitle,
}: {
  next: Lesson | undefined
  pathTitle: string | undefined
}) {
  return (
    <section className="step-card complete" aria-labelledby="complete-title">
      <h3 id="complete-title">Lesson complete</h3>
      {next ? (
        <a className="button primary" href={lessonHref(next.id)} aria-label={`Next: ${next.title}`}>
          Next: {next.title}
        </a>
      ) : (
        <a className="button primary" href="#/">
          Back to {pathTitle ?? 'all lessons'}
        </a>
      )}
    </section>
  )
}
