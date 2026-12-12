import { useMemo, useRef, useState } from 'react'
import { buildCapturePlan, toFixture, type Capture } from '../capture/capture.ts'
import { describeMessages } from '../capture/describe.ts'
import type { DeviceMessage } from '../device/adapter.ts'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { useDevice, useDeviceEvents, useDeviceStatus } from './device.tsx'
import { HighlightPhoto } from './HighlightPhoto.tsx'

const STORAGE_KEY = 'novation-launch.captures'
const LEGACY_STORAGE_KEY = 'circuit-tracks-coach.captures'
const IGNORED = new Set(['clock', 'active-sensing'])

function loadCaptures(): Record<string, Capture> {
  try {
    const saved = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (saved && !localStorage.getItem(STORAGE_KEY)) localStorage.setItem(STORAGE_KEY, saved)
    return JSON.parse(saved ?? '{}') as Record<string, Capture>
  } catch {
    return {}
  }
}

export function CapturePage() {
  const device = useDevice()
  const status = useDeviceStatus(device)
  const plan = useMemo(() => buildCapturePlan(circuitTracksPanel), [])
  const [captures, setCaptures] = useState(loadCaptures)
  const [recording, setRecording] = useState<string>()
  const [firmware, setFirmware] = useState('')
  const buffer = useRef<DeviceMessage[]>([])
  const [live, setLive] = useState(0)

  useDeviceEvents(device, (event) => {
    if (!recording || event.type !== 'message' || IGNORED.has(event.message.type)) return
    buffer.current.push(event.message)
    setLive(buffer.current.length)
  })

  const save = (next: Record<string, Capture>) => {
    setCaptures(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
  }

  const start = (id: string) => {
    buffer.current = []
    setLive(0)
    setRecording(id)
  }

  const stop = () => {
    const action = plan.find((a) => a.id === recording)
    if (action)
      save({
        ...captures,
        [action.id]: { actionId: action.id, label: action.label, messages: buffer.current },
      })
    setRecording(undefined)
  }

  const download = () => {
    const ordered = plan.flatMap((a) => (captures[a.id] ? [captures[a.id]!] : []))
    const blob = new Blob(
      [toFixture(ordered, { device: device.name, firmware: firmware || undefined })],
      {
        type: 'application/json',
      },
    )
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `midi-captures-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  const current = plan.find((a) => a.id === recording)
  const recorded = Object.keys(captures).length

  return (
    <section aria-labelledby="capture-title" className="capture">
      <h1 id="capture-title" className="page-title">
        MIDI capture
      </h1>
      <p className="muted">
        Record what your Circuit Tracks sends for each action. This tells the app which steps it can
        detect, and keeps the Emulator honest. Press Record, do the action on the device, then press
        Stop.
      </p>
      {status !== 'connected' && (
        <p className="note">Connect your Circuit Tracks at the top of the page first.</p>
      )}

      <div className="capture-toolbar">
        <span>
          {recorded} of {plan.length} recorded
        </span>
        <label>
          Firmware version{' '}
          <input
            value={firmware}
            onChange={(e) => setFirmware(e.target.value)}
            placeholder="optional"
          />
        </label>
        <button type="button" className="button" disabled={recorded === 0} onClick={download}>
          Download captures
        </button>
      </div>

      {current && (
        <div className="capture-current">
          <strong>Recording: {current.label}</strong>
          {current.instructions && <p>{current.instructions}</p>}
          <p className="muted">{live} messages so far</p>
          {current.control && <HighlightPhoto highlight={[current.control]} />}
        </div>
      )}

      <ol className="capture-list">
        {plan.map((action) => {
          const capture = captures[action.id]
          const isRecording = recording === action.id
          return (
            <li
              key={action.id}
              aria-label={action.label}
              className={isRecording ? 'recording' : undefined}
            >
              <span className="capture-label">{action.label}</span>
              <span className="capture-result">
                {capture &&
                  (capture.messages.length === 0
                    ? 'No MIDI'
                    : `${capture.messages.length} message${capture.messages.length === 1 ? '' : 's'}: ${describeMessages(capture.messages).join('; ')}`)}
              </span>
              {isRecording ? (
                <button type="button" className="button primary" onClick={stop}>
                  Stop
                </button>
              ) : (
                <button
                  type="button"
                  className="button"
                  disabled={!!recording || status !== 'connected'}
                  onClick={() => start(action.id)}
                >
                  Record
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
