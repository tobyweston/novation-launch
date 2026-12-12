/**
 * The Device Adapter: the single boundary through which the app talks to either the real Device or
 * the Emulator (see CONTEXT.md). Nothing else knows which one is connected.
 */
import type { MidiMessage } from './midi.ts'
import type { NrpnMessage } from './nrpn.ts'

export type DeviceStatus =
  /** This browser has no Web MIDI (for example Safari). */
  | 'unsupported'
  /** Not asked for MIDI access yet. */
  | 'idle'
  | 'connecting'
  /** MIDI access granted, but no Circuit Tracks is plugged in. */
  | 'disconnected'
  | 'connected'
  /** The learner, or the browser, refused MIDI access. */
  | 'denied'

export type DeviceMessage = MidiMessage | NrpnMessage

export type DeviceEvent =
  { type: 'status'; status: DeviceStatus } | { type: 'message'; message: DeviceMessage }

export interface DeviceAdapter {
  /** Human-readable name of what is connected, e.g. "Circuit Tracks" or "Emulator". */
  readonly name: string
  status(): DeviceStatus
  /** Ask for access and start listening. Safe to call again. */
  connect(): Promise<void>
  send(messages: MidiMessage[]): void
  subscribe(listener: (event: DeviceEvent) => void): () => void
}

/** A minimal listener registry shared by adapter implementations. */
export function createListeners() {
  const listeners = new Set<(event: DeviceEvent) => void>()
  return {
    add(listener: (event: DeviceEvent) => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    emit(event: DeviceEvent) {
      for (const listener of [...listeners]) listener(event)
    },
  }
}
