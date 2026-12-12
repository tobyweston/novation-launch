import {
  createListeners,
  type DeviceAdapter,
  type DeviceMessage,
  type DeviceStatus,
} from '../device/adapter.ts'
import type { MidiMessage } from '../device/midi.ts'

/** A Device Adapter for UI tests: drive its status and messages by hand, and see what was sent. */
export function createFakeDevice(initial: DeviceStatus = 'idle') {
  const listeners = createListeners()
  let status = initial
  const sent: MidiMessage[] = []
  let connectCalls = 0

  const device: DeviceAdapter & {
    sent: MidiMessage[]
    connectCalls: () => number
    setStatus(status: DeviceStatus): void
    receive(message: DeviceMessage): void
  } = {
    name: 'Fake Circuit Tracks',
    status: () => status,
    async connect() {
      connectCalls++
    },
    send(messages) {
      sent.push(...messages)
    },
    subscribe: listeners.add,
    sent,
    connectCalls: () => connectCalls,
    setStatus(next) {
      status = next
      listeners.emit({ type: 'status', status })
    },
    receive(message) {
      listeners.emit({ type: 'message', message })
    },
  }
  return device
}
