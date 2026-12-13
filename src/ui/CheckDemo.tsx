/**
 * A small animated picture of the Circuit Tracks beside each hands-on Device check: what to press,
 * what should light up and what you should hear, one step at a time. A diagram rather than the
 * photo, so the few things that matter stay legible at this size.
 */
import { useEffect, useState } from 'react'

export type Frame = {
  caption: string
  /** Things to press or turn. */
  press?: string[]
  /** Things that should light up in answer. */
  light?: string[]
  /** How far round the Master Filter is, in degrees from straight up. */
  angle?: number
}

const TRACKS = ['synth-1', 'synth-2', 'midi-1', 'midi-2', 'drum-1', 'drum-2', 'drum-3', 'drum-4']
const TRACK_NAMES = [
  'Synth 1',
  'Synth 2',
  'MIDI 1',
  'MIDI 2',
  'Drum 1',
  'Drum 2',
  'Drum 3',
  'Drum 4',
]
/** The pad each drum's sample sits on after "Set it up for me" sends the 909 kit. */
const KIT_PADS = [17, 19, 21, 23]

export const demos: Record<string, Frame[]> = {
  'master-filter': [-120, -60, 0, 60, 120, 60, 0, -60].map((angle) => ({
    caption: 'Turn the Master Filter both ways',
    press: ['filter'],
    angle,
  })),
  'drum-pads': KIT_PADS.flatMap((pad, i) => [
    { caption: `Press Drum ${i + 1}`, press: [`drum-${i + 1}`] },
    { caption: 'Then tap one sample pad', light: [`drum-${i + 1}`], press: [`pad-${pad}`] },
  ]),
  'track-buttons': TRACKS.map((track, i) => ({
    caption: `Press ${TRACK_NAMES[i]}`,
    press: [track],
  })),
  'play-drums': [1, 2, 3, 4].map((drum) => ({
    caption: `Hear Drum ${drum}’s sound`,
    light: [`drum-${drum}`],
  })),
  'sample-select-loop': [
    { caption: 'Put steps on Drum 1', press: ['drum-1', 'pad-1', 'pad-5', 'pad-9', 'pad-13'] },
    ...['a kick', 'a snare', 'a hi-hat'].map((sound, i) => ({
      caption: `The loop plays ${sound}`,
      light: ['drum-1', `pad-${KIT_PADS[i]}`],
    })),
  ],
  'sample-select-lights': KIT_PADS.map((pad, i) => ({
    caption: `Press Drum ${i + 1}: pad ${pad} should be lit`,
    press: [`drum-${i + 1}`],
    light: [`pad-${pad}`],
  })),
  // The lights look the same on every page: only the sound of a pad changes.
  'arrows-change-page': [
    { caption: 'Press Drum 1', press: ['drum-1'] },
    { caption: 'Tap pad 17 and listen', light: ['drum-1'], press: ['pad-17'] },
    { caption: 'Press the down arrow', light: ['drum-1'], press: ['down'] },
    { caption: 'Tap pad 17: a new sound', light: ['drum-1'], press: ['pad-17'] },
    { caption: 'Press the up arrow', light: ['drum-1'], press: ['up'] },
    { caption: 'Tap pad 17: the first sound', light: ['drum-1'], press: ['pad-17'] },
  ],
}

const STEP_MS = 1100
/** Left edge of column 0–7, and the width of a button or pad. */
const x = (column: number) => 4 + column * 27
const WIDTH = 23

export function CheckDemo({ frames }: { frames: Frame[] }) {
  const [at, setAt] = useState(0)
  // Still until asked: a page of these all moving at once is hard to read.
  const [playing, setPlaying] = useState(false)

  useEffect(() => {
    if (!playing) return
    const timer = setInterval(() => setAt((i) => (i + 1) % frames.length), STEP_MS)
    return () => clearInterval(timer)
  }, [playing, frames.length])

  const frame = frames[at]!
  const state = (id: string) =>
    frame.press?.includes(id) ? 'demo-press' : frame.light?.includes(id) ? 'demo-light' : undefined
  const steps = [...new Set(frames.map((f) => f.caption))]

  return (
    <figure className="demo">
      <svg viewBox="0 0 220 150" role="img" aria-label={`It shows: ${steps.join('. ')}.`}>
        {(['down', 'up'] as const).map((arrow, i) => (
          <g key={arrow} className={state(arrow)}>
            <rect x={x(i + 1)} y={8} width={WIDTH} height={16} rx={3} />
            <text x={x(i + 1) + WIDTH / 2} y={19.5}>
              {arrow === 'up' ? '▲' : '▼'}
            </text>
          </g>
        ))}
        <g className={state('filter')}>
          <circle cx={x(7) + WIDTH / 2} cy={16} r={13} />
          <line
            x1={x(7) + WIDTH / 2}
            y1={16}
            x2={x(7) + WIDTH / 2}
            y2={5}
            transform={`rotate(${frame.angle ?? 0} ${x(7) + WIDTH / 2} 16)`}
          />
        </g>
        {TRACKS.map((track, i) => (
          <g key={track} className={state(track)}>
            <rect x={x(i)} y={36} width={WIDTH} height={18} rx={3} />
            <text x={x(i) + WIDTH / 2} y={48}>
              {['S1', 'S2', 'M1', 'M2', 'D1', 'D2', 'D3', 'D4'][i]}
            </text>
          </g>
        ))}
        {Array.from({ length: 32 }, (_, i) => {
          const pad = i + 1
          const sample = pad > 16
          const left = x(i % 8)
          const top = 60 + Math.floor(i / 8) * 22 + (sample ? 4 : 0)
          const kind = sample ? 'demo-sample' : ''
          return (
            <g key={pad} className={state(`pad-${pad}`) ?? kind}>
              <rect x={left} y={top} width={WIDTH} height={19} rx={3} />
              {state(`pad-${pad}`) && (
                <text x={left + WIDTH / 2} y={top + 13}>
                  {pad}
                </text>
              )}
            </g>
          )
        })}
      </svg>
      <figcaption>
        <button type="button" onClick={() => setPlaying((p) => !p)}>
          <span aria-hidden="true">{playing ? '❚❚' : '▶'}</span> {playing ? 'Pause' : 'Play'}
        </button>
        <span aria-hidden="true">{frame.caption}</span>
      </figcaption>
    </figure>
  )
}
