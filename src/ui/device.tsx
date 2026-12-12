import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react'
import type { DeviceAdapter, DeviceEvent } from '../device/adapter.ts'
import type { Emulator } from '../emulator/emulator.ts'

export const DeviceContext = createContext<DeviceAdapter | null>(null)

export type DeviceChoice = 'circuit' | 'emulator'

/** Present when the learner can switch between their Circuit Tracks and the Emulator. */
export const DeviceChoiceContext = createContext<{
  choice: DeviceChoice
  choose(choice: DeviceChoice): void
  emulator: Emulator
} | null>(null)

export function useDeviceChoice() {
  return useContext(DeviceChoiceContext)
}

export function useDevice(): DeviceAdapter {
  const device = useContext(DeviceContext)
  if (!device) throw new Error('useDevice must be used inside a DeviceContext provider')
  return device
}

export function useDeviceStatus(device: DeviceAdapter) {
  return useSyncExternalStore(device.subscribe, device.status)
}

/** Call `handler` for every Device event while the component is mounted. */
export function useDeviceEvents(device: DeviceAdapter, handler: (event: DeviceEvent) => void) {
  const latest = useRef(handler)
  useEffect(() => {
    latest.current = handler
  })
  useEffect(() => device.subscribe((event) => latest.current(event)), [device])
}

const statusText = {
  unsupported:
    'This browser can’t talk to MIDI devices. Use Chrome or Edge to connect your Circuit Tracks.',
  idle: 'Not connected.',
  connecting: 'Connecting…',
  disconnected: 'Plug in your Circuit Tracks with its USB cable.',
  connected: 'Circuit Tracks connected.',
  denied: 'MIDI access was blocked. Allow it in your browser’s site settings, then try again.',
} as const

export function DeviceStatusBar() {
  const device = useDevice()
  const status = useDeviceStatus(device)
  const switcher = useDeviceChoice()
  const usingEmulator = switcher?.choice === 'emulator'
  const canConnect = !usingEmulator && (status === 'idle' || status === 'denied')
  const text = status === 'connected' ? `${device.name} connected.` : statusText[status]

  return (
    <div className={`device-status ${status}`}>
      <span role="status" aria-label="Device">
        <span className="dot" aria-hidden="true" /> {text}
      </span>
      {canConnect && (
        <button type="button" className="button" onClick={() => void device.connect()}>
          Connect your Circuit Tracks
        </button>
      )}
      {switcher && <EmulatorSwitch />}
    </div>
  )
}

export function EmulatorSwitch() {
  const switcher = useDeviceChoice()
  if (!switcher) return null
  return switcher.choice === 'emulator' ? (
    <button type="button" className="link" onClick={() => switcher.choose('circuit')}>
      Use your Circuit Tracks
    </button>
  ) : (
    <button type="button" className="link" onClick={() => switcher.choose('emulator')}>
      Use the emulator
    </button>
  )
}
