import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createFakeDevice } from '../test/fakeDevice.ts'
import { factorySamples } from './factorySamples.ts'
import { createMidiParser } from './midi.ts'
import { Command, FILE_HEADER, isFactoryPack, readPack } from './pack.ts'

/** What a real Circuit Tracks replied, in order. */
const replies = readFileSync(`${process.cwd()}/src/test/fixtures/circuit-tracks-pack.hex`, 'utf8')
  .trim()
  .split('\n')
  .flatMap((line) => createMidiParser().feed(line.split(' ').map((h) => parseInt(h, 16))))

/** A fake Device that answers each command with the recorded replies to it. */
function recordedDevice() {
  const device = createFakeDevice('connected')
  const send = device.send
  const bodies = replies.flatMap((m) => (m.type === 'sysex' ? [m] : []))
  const after = (test: (body: number[]) => boolean) =>
    bodies.filter((m) => FILE_HEADER.every((b, i) => m.data[i] === b) && test(m.data.slice(6)))
  device.send = (messages) => {
    send(messages)
    const [message] = messages
    if (message?.type !== 'sysex') return
    const [command, first] = message.data.slice(6)
    const answer =
      command === Command.open
        ? after((b) => b[0] === Command.ack)
        : command === Command.info
          ? after((b) => b[0] === Command.info)
          : command === Command.directory && first === 0x01
            ? after((b) => b[0] === Command.directory && b[1] === 0x01)
            : command === Command.directory
              ? after((b) => b[0] === Command.entry && b[1] === first)
              : []
    for (const reply of answer) device.receive(reply)
  }
  return device
}

const commandsSent = (device: ReturnType<typeof createFakeDevice>) =>
  device.sent.map((m) => (m.type === 'sysex' ? m.data[6] : undefined))

describe('readPack', () => {
  it('reads the Pack name and all 64 Drum Sample names', async () => {
    const pack = await readPack(recordedDevice())
    expect(pack?.name).toBe('PACK0')
    expect(pack?.samples).toEqual(factorySamples)
    expect(pack?.samples[0]).toBe('HouseKickA3')
    expect(isFactoryPack(pack!)).toBe(true)
  })

  it('only ever opens, lists and closes', async () => {
    const device = recordedDevice()
    await readPack(device)
    const allowed: number[] = [Command.open, Command.directory, Command.info, Command.close]
    expect(commandsSent(device).filter((c) => !allowed.includes(c!))).toEqual([])
    expect(commandsSent(device).at(-1)).toBe(Command.close)
  })

  it('gives up quietly, and still closes the session, when nothing answers', async () => {
    const device = createFakeDevice('connected')
    await expect(readPack(device, { timeoutMs: 1 })).resolves.toBeUndefined()
    expect(commandsSent(device)).toEqual([Command.open, Command.close])
  })

  it('tells a different Pack from the factory one', () => {
    const samples = factorySamples.map((_, i) => `Mine${i}`)
    expect(isFactoryPack({ name: 'PACK0', samples })).toBe(false)
  })
})
