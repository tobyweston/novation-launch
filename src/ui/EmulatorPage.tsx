import { useEffect, useState, useSyncExternalStore } from 'react'
import type { Emulator } from '../emulator/emulator.ts'
import { EmulatorSwitch, useDeviceChoice } from './device.tsx'

export function EmulatorPage() {
  const switcher = useDeviceChoice()

  return (
    <section aria-labelledby="emulator-title">
      <h1 id="emulator-title" className="page-title">
        Emulator
      </h1>
      <p className="muted">
        A rough software stand-in for the Circuit Tracks, for trying lessons without the real thing.
        It sends the same MIDI the app listens for, with simple sounds. It isn't a copy of the
        Circuit Tracks.
      </p>
      {switcher?.choice === 'emulator' ? (
        <EmulatorControls emulator={switcher.emulator} />
      ) : (
        <p>
          You're using your Circuit Tracks. <EmulatorSwitch />
        </p>
      )}
    </section>
  )
}

function EmulatorControls({ emulator }: { emulator: Emulator }) {
  const state = useSyncExternalStore(emulator.subscribeState, emulator.state)

  return (
    <div className="emulator">
      <div className="transport">
        {state.playing ? (
          <button type="button" className="button primary" onClick={() => emulator.stop()}>
            Stop
          </button>
        ) : (
          <button type="button" className="button primary" onClick={() => emulator.play()}>
            Play
          </button>
        )}
        <TempoInput tempo={state.tempo} onChange={(bpm) => emulator.setTempo(bpm)} />
        <label>
          Master filter{' '}
          <input
            type="range"
            min={0}
            max={127}
            value={state.masterFilter}
            onChange={(e) => emulator.turnMasterFilter(Number(e.target.value))}
          />
        </label>
      </div>

      {state.drums.map((drum, i) => (
        <div key={i} className="drum-row">
          <button
            type="button"
            className="button pad-hit"
            aria-label={`Hit Drum ${i + 1}`}
            onClick={() => emulator.hitDrum(i + 1)}
          >
            Drum {i + 1}
          </button>
          <span className="muted sample">Sample {drum.sample + 1}</span>
          <div role="group" aria-label={`Drum ${i + 1} steps`} className="steps">
            {drum.steps.map((on, s) => (
              <button
                key={s}
                type="button"
                aria-label={`Step ${s + 1}`}
                aria-pressed={on}
                className={`step${on ? ' on' : ''}${state.step === s ? ' playing' : ''}${s % 4 === 0 ? ' beat' : ''}`}
                onClick={() => emulator.toggleStep(i + 1, s)}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

/** A tempo box that lets you type freely and applies the tempo once it is a valid BPM. */
function TempoInput({ tempo, onChange }: { tempo: number; onChange: (bpm: number) => void }) {
  const [draft, setDraft] = useState(String(tempo))
  const [editing, setEditing] = useState(false)
  useEffect(() => {
    if (!editing) setDraft(String(tempo))
  }, [tempo, editing])

  return (
    <label>
      Tempo (BPM){' '}
      <input
        type="number"
        min={40}
        max={240}
        value={draft}
        onFocus={() => setEditing(true)}
        onBlur={() => setEditing(false)}
        onChange={(e) => {
          setDraft(e.target.value)
          const bpm = Number(e.target.value)
          if (bpm >= 40 && bpm <= 240) onChange(bpm)
        }}
      />
    </label>
  )
}
