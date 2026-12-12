import { createContext, useContext, useEffect, useRef, useSyncExternalStore } from 'react'
import type { DeviceAdapter, DeviceEvent } from '../device/adapter.ts'

export const DeviceContext = createContext<DeviceAdapter | null>(null)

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
  const canConnect = status === 'idle' || status === 'denied'

  return (
    <div className={`device-status ${status}`}>
      <span role="status" aria-label="Device">
        <span className="dot" aria-hidden="true" /> {statusText[status]}
      </span>
      {canConnect && (
        <button type="button" className="button" onClick={() => void device.connect()}>
          Connect your Circuit Tracks
        </button>
      )}
    </div>
  )
}
