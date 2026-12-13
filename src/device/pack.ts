/**
 * Reading the loaded Pack's name and Drum Sample names from the Device, over the undocumented file
 * management SysEx that Novation Components uses. Experimental and read-only (ADR 0009,
 * docs/research/pack-reading.md): it opens a session, lists, and closes. It never writes.
 */
import type { DeviceAdapter } from './adapter.ts'
import { factorySamples } from './factorySamples.ts'

export type PackInfo = {
  /** The Device's short name for the Pack, such as `PACK0`. */
  name: string
  /** Drum Sample names by slot, 0–63. An empty slot is an empty string. */
  samples: string[]
}

/** Novation, synth, Circuit Tracks, file management. */
export const FILE_HEADER = [0x00, 0x20, 0x29, 0x01, 0x64, 0x03]

export const Command = {
  open: 0x40,
  close: 0x41,
  directory: 0x0b,
  info: 0x09,
  /** From the Device: acknowledgement. */
  ack: 0x04,
  /** From the Device: one entry of a listing. */
  entry: 0x0c,
} as const

export const PACK_ENTRY = 0x02
export const SAMPLE_ENTRY = 0x05
export const SAMPLE_SLOTS = 64

/** A listing entry: what it lists, its slot, and its name without the slot prefix or `.wav`. */
function parseEntry(body: number[]): { type: number; slot: number; name: string } {
  const type = body[1]!
  // Sample entries carry a two-byte slot; the current Pack's carries one.
  const at = type === PACK_ENTRY ? 3 : 4
  const slot = type === PACK_ENTRY ? body[2]! : (body[2]! << 7) | body[3]!
  const name = String.fromCharCode(...body.slice(at))
    .replace(/^\d+_/, '')
    .replace(/\.wav$/i, '')
  return { type, slot, name }
}

/** The loaded Pack, or `undefined` if the Device doesn't answer in time. */
export async function readPack(
  device: DeviceAdapter,
  { timeoutMs = 2000 } = {},
): Promise<PackInfo | undefined> {
  let onBody: (body: number[]) => void = () => {}
  const unsubscribe = device.subscribe((event) => {
    if (event.type !== 'message' || event.message.type !== 'sysex') return
    const { data } = event.message
    if (FILE_HEADER.every((b, i) => data[i] === b)) onBody(data.slice(FILE_HEADER.length))
  })

  /** Send a command and feed replies to `take` until it says it has what it needs. */
  const ask = (command: number, payload: number[], take: (body: number[]) => boolean) =>
    new Promise<boolean>((resolve) => {
      const timer = setTimeout(() => done(false), timeoutMs)
      const done = (ok: boolean) => {
        clearTimeout(timer)
        onBody = () => {}
        resolve(ok)
      }
      onBody = (body) => {
        if (take(body)) done(true)
      }
      device.send([{ type: 'sysex', data: [...FILE_HEADER, command, ...payload] }])
    })

  let name = ''
  const samples = Array<string>(SAMPLE_SLOTS).fill('')
  let listed = 0
  try {
    const ok =
      (await ask(Command.open, [], (b) => b[0] === Command.ack)) &&
      (await ask(Command.directory, [0x01], (b) => b[0] === Command.directory)) &&
      (await ask(Command.info, [0x01, 0x00], (b) => b[0] === Command.info)) &&
      (await ask(Command.directory, [PACK_ENTRY], (b) => {
        if (b[0] !== Command.entry || b[1] !== PACK_ENTRY) return false
        name = parseEntry(b).name
        return true
      })) &&
      (await ask(Command.directory, [SAMPLE_ENTRY, 0x00], (b) => {
        if (b[0] !== Command.entry || b[1] !== SAMPLE_ENTRY) return false
        const entry = parseEntry(b)
        samples[entry.slot] = entry.name
        return ++listed === SAMPLE_SLOTS
      }))
    return ok ? { name, samples } : undefined
  } finally {
    device.send([{ type: 'sysex', data: [...FILE_HEADER, Command.close] }])
    unsubscribe()
  }
}

/** Whether these are the factory sounds, allowing for a few the learner has replaced. */
export function isFactoryPack(pack: PackInfo): boolean {
  return factorySamples.filter((name, i) => pack.samples[i] === name).length >= 60
}
