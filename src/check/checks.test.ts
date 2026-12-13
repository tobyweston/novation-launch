import { describe, expect, it } from 'vitest'
import { createListeners, type DeviceAdapter, type DeviceMessage } from '../device/adapter.ts'
import { encodeMidi, parseMidi, type MidiMessage } from '../device/midi.ts'
import { bundledCatalog } from '../lessons/bundled.ts'
import report from '../test/fixtures/device-check-report.json'
import replies from '../test/fixtures/device-replies.hex?raw'
import { baseline } from './baseline.ts'
import { checks, readFirmware, type Check } from './checks.ts'

const toHex = (bytes: number[]) => bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ')

/** A Device that answers each request with what the real one answered on firmware 01 01 23 06. */
function recordedDevice(recording = replies) {
  const answers = new Map<string, string[]>()
  let current: string[] = []
  for (const line of recording.trim().split('\n')) {
    const bytes = line.slice(3)
    if (line.startsWith('->')) answers.set(bytes, (current = []))
    else current.push(bytes)
  }
  const listeners = createListeners()
  const sent: MidiMessage[] = []
  const device: DeviceAdapter = {
    name: 'Recorded Circuit Tracks',
    status: () => 'connected',
    async connect() {},
    send(messages) {
      sent.push(...messages)
      for (const message of messages)
        for (const reply of answers.get(toHex(encodeMidi(message))) ?? [])
          for (const parsed of parseMidi(reply.split(' ').map((b) => parseInt(b, 16))))
            queueMicrotask(() => listeners.emit({ type: 'message', message: parsed }))
    },
    subscribe: listeners.add,
  }
  return { device, sent }
}

const quick = { timeoutMs: 50, wait: async () => {} }
const check = <K extends Check['kind']>(id: string, kind: K) => {
  const found = checks.find((c) => c.id === id)
  expect(found?.kind).toBe(kind)
  return found as Extract<Check, { kind: K }>
}
const autoChecks = checks.filter((c) => c.kind === 'auto')

describe('the automatic checks, against recorded replies', () => {
  it.each(autoChecks.map((c) => [c.id, c] as const))('%s passes', async (id, c) => {
    const result = await c.run(recordedDevice().device, quick)
    expect(result.ok, result.detail).toBe(baseline.results[id]?.ok)
  })

  it('reads the firmware, Patch names and Pack', async () => {
    const { device } = recordedDevice()
    expect(await readFirmware(device, quick)).toBe(baseline.firmware)
    expect((await check('patch-names', 'auto').run(device, quick)).detail).toBe(
      'Synth 1 “Random Decay”, Synth 2 “Saw Pad”',
    )
    expect((await check('pack', 'auto').run(device, quick)).detail).toBe(
      'PACK0: 64 samples named, factory sounds',
    )
  })

  it('fails, rather than guessing, when a reply changes shape', async () => {
    // A Patch dump one byte short, as a firmware update might send it.
    const changed = replies.replace(/^(<- f0 00 20 29 01 64 00 00 00 .*) [0-9a-f]{2} f7$/m, '$1 f7')
    expect(changed).not.toBe(replies)
    expect((await check('patch-names', 'auto').run(recordedDevice(changed).device, quick)).ok).toBe(
      false,
    )
  })

  it('fails when nothing answers', async () => {
    for (const c of autoChecks) {
      expect((await c.run(recordedDevice('').device, { timeoutMs: 5 })).ok).toBe(false)
    }
  })
})

describe('what the checks send', () => {
  it('never writes to the Device', async () => {
    const { device, sent } = recordedDevice()
    for (const c of checks) {
      if (c.kind === 'auto') await c.run(device, quick)
      if (c.kind === 'ask') await c.play?.(device, quick)
    }
    const allowed = [
      /^f0 7e 7f 06 01 f7$/,
      /^f0 00 20 29 01 64 40 0[01] f7$/,
      /^f0 00 20 29 01 64 03 (40|41|0b|09)\b/,
      /^(89|99) /, // drum notes
      /^b9 (08|12|2c|32) /, // drum sample CCs
    ]
    for (const message of sent) {
      const bytes = toHex(encodeMidi(message))
      expect(
        allowed.some((pattern) => pattern.test(bytes)),
        bytes,
      ).toBe(true)
    }
  })
})

describe('coverage of what the Lessons depend on', () => {
  const steps = Object.values(bundledCatalog.lessons).flatMap((lesson) => lesson.steps)

  it('sends every message a “Set it up for me” button sends', async () => {
    const { device, sent } = recordedDevice()
    for (const c of checks) if (c.kind === 'ask') await c.play?.(device, quick)
    const key = (m: MidiMessage) => (m.type === 'cc' ? `${m.channel}:${m.controller}` : m.type)
    const covered = new Set(sent.map(key))
    for (const step of steps) {
      if (step.kind !== 'applied') continue
      for (const message of step.apply) expect(covered).toContain(key(message))
    }
  })

  it('listens for every message a Detected Step waits for', () => {
    const listening = checks.filter((c) => c.kind === 'listen')
    for (const step of steps) {
      if (step.kind !== 'detected' || step.expect.type === 'device-connected') continue
      // The message the Step waits for, with anything it leaves open filled in.
      const filled = { channel: 1, controller: 0, note: 60, velocity: 100, value: 1 }
      const heard = Object.assign(filled, step.expect) as unknown as DeviceMessage
      expect(
        listening.some((c) => c.judge([heard]).ok),
        JSON.stringify(step.expect),
      ).toBe(true)
    }
  })
})

describe('a full run on a real Device', () => {
  const results: Record<string, { ok: boolean; heard?: string[] }> = report.results

  it('matches the baseline', () => {
    expect(report.firmware).toBe(baseline.firmware)
    // Checks added or rebuilt since the run have no answer in it.
    for (const c of checks.filter((c) => c.id in results))
      expect(results[c.id]!.ok, c.id).toBe(baseline.results[c.id]?.ok)
  })

  it('is judged the same from the messages it heard', () => {
    for (const c of checks) {
      if (c.kind !== 'listen') continue
      const bytes = results[c.id]!.heard!.flatMap((line) =>
        line.split(' ').map((b) => parseInt(b, 16)),
      )
      expect(c.judge(parseMidi(bytes)).ok, c.id).toBe(true)
    }
  })
})
