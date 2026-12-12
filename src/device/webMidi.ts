/** The Device Adapter backed by the real Circuit Tracks over Web MIDI. */
import { createListeners, type DeviceAdapter, type DeviceStatus } from './adapter.ts'
import { createMidiParser, encodeMidi } from './midi.ts'
import { createNrpnTracker } from './nrpn.ts'

const IS_CIRCUIT_TRACKS = /circuit tracks/i

type Port = { id: string; name?: string | null; state: string }
type Input = Port & { onmidimessage: ((e: { data: Uint8Array | null }) => void) | null }
type Output = Port & { send(data: number[]): void }
type Access = {
  inputs: Map<string, Input>
  outputs: Map<string, Output>
  onstatechange: ((e: unknown) => void) | null
}

export function createWebMidiAdapter(nav: Navigator = navigator): DeviceAdapter {
  const listeners = createListeners()
  const supported = typeof nav.requestMIDIAccess === 'function'
  let status: DeviceStatus = supported ? 'idle' : 'unsupported'
  let access: Access | undefined
  let input: Input | undefined
  let output: Output | undefined

  const setStatus = (next: DeviceStatus) => {
    if (next === status) return
    status = next
    listeners.emit({ type: 'status', status })
  }

  const find = <P extends Port>(ports: Map<string, P>) =>
    [...ports.values()].find((p) => p.state === 'connected' && IS_CIRCUIT_TRACKS.test(p.name ?? ''))

  const attach = () => {
    if (!access) return
    const nextInput = find(access.inputs)
    output = find(access.outputs)

    if (nextInput !== input) {
      if (input) input.onmidimessage = null
      input = nextInput
      if (input) {
        const parser = createMidiParser()
        const nrpn = createNrpnTracker()
        input.onmidimessage = (e) => {
          if (!e.data) return
          for (const raw of parser.feed(e.data)) {
            const message = nrpn(raw)
            if (message) listeners.emit({ type: 'message', message })
          }
        }
      }
    }
    setStatus(input && output ? 'connected' : 'disconnected')
  }

  return {
    get name() {
      return input?.name ?? 'Circuit Tracks'
    },
    status: () => status,
    async connect() {
      if (!supported || access) return
      setStatus('connecting')
      try {
        access = (await nav.requestMIDIAccess({ sysex: true })) as unknown as Access
      } catch {
        setStatus('denied')
        return
      }
      access.onstatechange = attach
      attach()
    },
    send(messages) {
      if (!output) return
      for (const message of messages) output.send(encodeMidi(message))
    },
    subscribe: listeners.add,
  }
}
