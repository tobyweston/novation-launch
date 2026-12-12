import { describe, expect, it } from 'vitest'
import { FakeMidiAccess, fakeNavigator } from '../test/fakeWebMidi.ts'
import type { DeviceEvent } from './adapter.ts'
import { createWebMidiAdapter } from './webMidi.ts'

function setup(access: FakeMidiAccess | Error = new FakeMidiAccess()) {
  const adapter = createWebMidiAdapter(fakeNavigator(access) as unknown as Navigator)
  const events: DeviceEvent[] = []
  adapter.subscribe((e) => events.push(e))
  return { adapter, events, access: access as FakeMidiAccess }
}

const statuses = (events: DeviceEvent[]) =>
  events.flatMap((e) => (e.type === 'status' ? [e.status] : []))
const messages = (events: DeviceEvent[]) =>
  events.flatMap((e) => (e.type === 'message' ? [e.message] : []))

describe('the Web MIDI Device Adapter', () => {
  it('is unsupported in browsers without Web MIDI', () => {
    const adapter = createWebMidiAdapter({} as Navigator)
    expect(adapter.status()).toBe('unsupported')
  })

  it('starts idle, then reports disconnected when access is granted but no Circuit Tracks is plugged in', async () => {
    const { adapter, events } = setup()
    expect(adapter.status()).toBe('idle')
    await adapter.connect()
    expect(statuses(events)).toEqual(['connecting', 'disconnected'])
  })

  it('reports denied when the learner refuses MIDI access', async () => {
    const { adapter } = setup(
      new DOMException('Permission denied', 'SecurityError') as unknown as Error,
    )
    await adapter.connect()
    expect(adapter.status()).toBe('denied')
  })

  it('connects to a Circuit Tracks already plugged in, ignoring other devices', async () => {
    const access = new FakeMidiAccess()
    access.plugIn('Some Keyboard')
    access.plugIn('Circuit Tracks')
    const { adapter } = setup(access)
    await adapter.connect()
    expect(adapter.status()).toBe('connected')
  })

  it('follows the Circuit Tracks being plugged in and unplugged', async () => {
    const { adapter, events, access } = setup()
    await adapter.connect()
    access.plugIn()
    expect(adapter.status()).toBe('connected')
    access.unplug()
    expect(adapter.status()).toBe('disconnected')
    expect(statuses(events)).toEqual(['connecting', 'disconnected', 'connected', 'disconnected'])
  })

  it('decodes incoming MIDI, folding NRPN sequences', async () => {
    const access = new FakeMidiAccess()
    const { input } = access.plugIn()
    const { adapter, events } = setup(access)
    await adapter.connect()
    input.receive([0x99, 60, 100])
    input.receive([0xb0, 99, 0, 0xb0, 98, 70, 0xb0, 6, 64])
    expect(messages(events)).toEqual([
      { type: 'note-on', channel: 10, note: 60, velocity: 100 },
      { type: 'nrpn', channel: 1, msb: 0, lsb: 70, value: 64 },
    ])
  })

  it('ignores input from other devices', async () => {
    const access = new FakeMidiAccess()
    const { input } = access.plugIn('Some Keyboard')
    access.plugIn('Circuit Tracks')
    const { adapter, events } = setup(access)
    await adapter.connect()
    input.receive([0x90, 60, 100])
    expect(messages(events)).toEqual([])
  })

  it('sends encoded MIDI to the Circuit Tracks', async () => {
    const access = new FakeMidiAccess()
    const { output } = access.plugIn()
    const { adapter } = setup(access)
    await adapter.connect()
    adapter.send([{ type: 'cc', channel: 10, controller: 8, value: 3 }, { type: 'start' }])
    expect(output.sent).toEqual([[0xb9, 8, 3], [0xfa]])
  })

  it('does nothing when asked to send with no device connected', async () => {
    const { adapter } = setup()
    await adapter.connect()
    expect(() => adapter.send([{ type: 'start' }])).not.toThrow()
  })
})
