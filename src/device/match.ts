import type { MidiMatch } from '../lessons/schema.ts'
import type { DeviceEvent } from './adapter.ts'

/** Does this Device event satisfy a Detected Step's expectation? Omitted fields match anything. */
export function matchesExpectation(expect: MidiMatch, event: DeviceEvent): boolean {
  if (expect.type === 'device-connected')
    return event.type === 'status' && event.status === 'connected'
  if (event.type !== 'message') return false
  const m = event.message
  if (m.type !== expect.type) return false
  const same = (want: number | undefined, got: number) => want === undefined || want === got
  switch (expect.type) {
    case 'note-on':
      return m.type === 'note-on' && same(expect.channel, m.channel) && same(expect.note, m.note)
    case 'cc':
      return (
        m.type === 'cc' && same(expect.channel, m.channel) && same(expect.controller, m.controller)
      )
    case 'program-change':
      return (
        m.type === 'program-change' &&
        same(expect.channel, m.channel) &&
        same(expect.program, m.program)
      )
  }
}
