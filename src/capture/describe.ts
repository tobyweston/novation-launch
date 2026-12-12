import type { DeviceMessage } from '../device/adapter.ts'

/** Summarise captured messages, grouping repeats: "CC 74 on channel 16 (40–41)". */
export function describeMessages(messages: DeviceMessage[]): string[] {
  const groups = new Map<string, number[]>()
  for (const m of messages) {
    let key: string
    let value: number | undefined
    switch (m.type) {
      case 'note-on':
      case 'note-off':
        key = `${m.type === 'note-on' ? 'Note on' : 'Note off'} ${m.note} on channel ${m.channel}`
        value = m.velocity
        break
      case 'cc':
        key = `CC ${m.controller} on channel ${m.channel}`
        value = m.value
        break
      case 'nrpn':
        key = `NRPN ${m.msb}:${m.lsb} on channel ${m.channel}`
        value = m.value
        break
      case 'program-change':
        key = `Program change on channel ${m.channel}`
        value = m.program
        break
      case 'sysex':
        key = `SysEx (${m.data.length} bytes)`
        break
      default:
        key = m.type
    }
    const values = groups.get(key) ?? []
    if (value !== undefined) values.push(value)
    groups.set(key, values)
  }
  return [...groups].map(([key, values]) => {
    if (!values.length) return key
    const lo = Math.min(...values)
    const hi = Math.max(...values)
    return `${key} (${lo === hi ? lo : `${lo}–${hi}`})`
  })
}
