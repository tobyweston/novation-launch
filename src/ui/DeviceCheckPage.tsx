import { useRef, useState } from 'react'
import { baseline } from '../check/baseline.ts'
import { checks, messageHex, readFirmware, type Check } from '../check/checks.ts'
import type { DeviceMessage } from '../device/adapter.ts'
import { CheckDemo, demos } from './CheckDemo.tsx'
import { useDevice, useDeviceChoice, useDeviceEvents, useDeviceStatus } from './device.tsx'

const STORAGE_KEY = 'novation-launch.device-check'
const IGNORED = new Set(['clock', 'active-sensing', 'note-off'])

type Entry = { ok: boolean; detail: string; at: string; heard?: string[] }

function load(): Record<string, Entry> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, Entry>
  } catch {
    return {}
  }
}

/**
 * Asks the Device the things the app depends on it doing, for running again after a firmware update.
 * See docs/device-checks.md.
 */
export function DeviceCheckPage() {
  const device = useDevice()
  const status = useDeviceStatus(device)
  const emulated = useDeviceChoice()?.choice === 'emulator'
  const connected = status === 'connected'
  const [results, setResults] = useState(load)
  const [busy, setBusy] = useState<string>()
  const [listening, setListening] = useState<string>()
  const buffer = useRef<DeviceMessage[]>([])

  useDeviceEvents(device, (event) => {
    if (listening && event.type === 'message' && !IGNORED.has(event.message.type))
      buffer.current.push(event.message)
  })

  const record = (id: string, entry: Omit<Entry, 'at'>) =>
    setResults((previous) => {
      const next = { ...previous, [id]: { ...entry, at: new Date().toISOString() } }
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      return next
    })

  const runAutomatic = async () => {
    for (const check of checks) {
      if (check.kind !== 'auto') continue
      setBusy(check.id)
      record(check.id, await check.run(device))
    }
    setBusy(undefined)
  }

  const send = async (check: Extract<Check, { kind: 'ask' }>) => {
    setBusy(check.id)
    await check.play?.(device)
    setBusy(undefined)
  }

  const stop = (check: Extract<Check, { kind: 'listen' }>) => {
    record(check.id, {
      ...check.judge(buffer.current),
      // Enough to see what changed, without keeping every step of a knob turn.
      heard: [...new Set(buffer.current.map(messageHex))].slice(0, 60),
    })
    setListening(undefined)
  }

  const download = async () => {
    const report = {
      date: new Date().toISOString(),
      device: device.name,
      firmware: await readFirmware(device),
      results,
    }
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
    )
    const a = document.createElement('a')
    a.href = url
    a.download = `device-check-${report.date.slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const idle = connected && !busy && !listening

  return (
    <section aria-labelledby="check-title" className="check">
      <h1 id="check-title" className="page-title">
        Device check
      </h1>
      <p className="muted">
        Run this after a firmware update to see whether anything the app relies on has changed.
        Nothing here saves to your Circuit Tracks. Some checks change which samples the current
        Project plays, so open an empty Project, don’t press Save, and close Components.
      </p>
      {!connected && (
        <p className="note">Connect your Circuit Tracks at the top of the page first.</p>
      )}
      {emulated && (
        <p className="note">This is the emulator: it tests this page, not your Circuit Tracks.</p>
      )}

      <div className="capture-toolbar">
        <button type="button" className="button primary" disabled={!idle} onClick={runAutomatic}>
          Run automatic checks
        </button>
        <button
          type="button"
          className="button"
          disabled={!idle || Object.keys(results).length === 0}
          onClick={download}
        >
          Download report
        </button>
      </div>

      <p className="demo-key">
        In the pictures: <span className="demo-key-press">amber</span> is what you press or turn,{' '}
        <span className="demo-key-light">white</span> is what should light up or sound. Press Play
        to see the order.
      </p>

      <ol className="check-list">
        {checks.map((check) => {
          const result = results[check.id]
          const before = baseline.results[check.id]
          const changed = result && before !== undefined && result.ok !== before.ok
          return (
            <li key={check.id} aria-label={check.title}>
              {demos[check.id] && <CheckDemo frames={demos[check.id]!} />}
              <h2>{check.title}</h2>
              <p className="muted">Affects: {check.affects.join('; ')}.</p>
              {check.kind !== 'auto' && <p>{check.instructions}</p>}

              <div className="check-actions">
                {check.kind === 'listen' &&
                  (listening === check.id ? (
                    <button type="button" className="button primary" onClick={() => stop(check)}>
                      Done
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="button"
                      disabled={!idle}
                      onClick={() => {
                        buffer.current = []
                        setListening(check.id)
                      }}
                    >
                      Listen
                    </button>
                  ))}
                {check.kind === 'ask' && (
                  <>
                    {check.play && (
                      <button
                        type="button"
                        className="button"
                        disabled={!idle}
                        onClick={() => void send(check)}
                      >
                        Send
                      </button>
                    )}
                    <span>{check.question}</span>
                    <span className="check-answers">
                      {[true, false].map((ok) => (
                        <button
                          key={String(ok)}
                          type="button"
                          className="button quiet"
                          disabled={!idle}
                          onClick={() => record(check.id, { ok, detail: ok ? 'Yes' : 'No' })}
                        >
                          {ok ? 'Yes' : 'No'}
                        </button>
                      ))}
                    </span>
                  </>
                )}
              </div>

              <p role="status" className={result && !result.ok ? 'check-no' : 'check-yes'}>
                {busy === check.id && 'Working…'}
                {listening === check.id && 'Listening…'}
                {!busy && !listening && result && `${result.ok ? 'Yes' : 'No'}. ${result.detail}`}
              </p>
              {changed && (
                <p className="check-changed">
                  Changed: on {before.date} the answer was {before.ok ? 'yes' : 'no'}.
                </p>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
