/**
 * Checks of what the app depends on the Circuit Tracks doing, to run again after a firmware update.
 * The Device check page runs them on a real Device; checks.test.ts runs them against replies
 * recorded from one.
 *
 * They only ever send: a Device Inquiry, Current Patch Dump Requests, the file session's read
 * commands (see device/pack.ts), drum notes and the drum sample CCs. Nothing here writes to the
 * Device's memory.
 */
import type { DeviceAdapter, DeviceMessage } from '../device/adapter.ts'
import { encodeMidi, type MidiMessage } from '../device/midi.ts'
import { isFactoryPack, readPack } from '../device/pack.ts'

export type Result = { ok: boolean; detail: string }

type Common = {
  id: string
  /** The question the check answers. */
  title: string
  /** The features that depend on the answer. */
  affects: string[]
}

export type Check = Common &
  (
    | { kind: 'auto'; run(device: DeviceAdapter, options?: Options): Promise<Result> }
    /** The learner does something on the Device and the app listens. */
    | { kind: 'listen'; instructions: string; judge(messages: DeviceMessage[]): Result }
    /** The app may send something, then the learner says what happened. */
    | {
        kind: 'ask'
        instructions: string
        question: string
        play?(device: DeviceAdapter, options?: Options): Promise<void>
      }
  )

export type Options = {
  timeoutMs?: number
  wait?: (ms: number) => Promise<void>
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

const DRUM_CHANNEL = 10
/** Drum 1–4: the note each plays, and the CC that chooses its sample. */
const DRUM_NOTES = [60, 62, 64, 65]
const SAMPLE_CCS = [8, 18, 44, 50]
const NOVATION_CIRCUIT_TRACKS = [0x00, 0x20, 0x29, 0x01, 0x64]

const startsWith = (data: number[], head: number[], at = 0) =>
  head.every((b, i) => data[at + i] === b)
const hex = (bytes: number[]) => bytes.map((b) => b.toString(16).padStart(2, '0')).join(' ')

/** Send one SysEx message and wait for the first reply that passes `match`. */
function request(
  device: DeviceAdapter,
  data: number[],
  match: (reply: number[]) => boolean,
  { timeoutMs = 2000 }: Options = {},
): Promise<number[] | undefined> {
  return new Promise((resolve) => {
    const done = (reply?: number[]) => {
      clearTimeout(timer)
      unsubscribe()
      resolve(reply)
    }
    const timer = setTimeout(done, timeoutMs)
    const unsubscribe = device.subscribe((event) => {
      if (event.type !== 'message' || event.message.type !== 'sysex') return
      if (match(event.message.data)) done(event.message.data)
    })
    device.send([{ type: 'sysex', data }])
  })
}

const noReply: Result = { ok: false, detail: 'No reply' }

/** The firmware version bytes from a Device Inquiry reply, or `undefined`. */
export async function readFirmware(device: DeviceAdapter, options?: Options) {
  const reply = await request(
    device,
    [0x7e, 0x7f, 0x06, 0x01],
    (d) => d[0] === 0x7e && d[2] === 0x06 && d[3] === 0x02,
    options,
  )
  return reply && startsWith(reply, NOVATION_CIRCUIT_TRACKS.slice(0, 3), 4)
    ? hex(reply.slice(11))
    : undefined
}

/** A Synth's current Patch name, asked for with the documented Current Patch Dump Request. */
async function patchName(device: DeviceAdapter, synth: 0 | 1, options?: Options) {
  const head = [...NOVATION_CIRCUIT_TRACKS, 0x00, synth]
  const reply = await request(
    device,
    [...NOVATION_CIRCUIT_TRACKS, 0x40, synth],
    (d) => startsWith(d, head),
    options,
  )
  // Header, location, a reserved byte, then 340 bytes of Patch, which start with the name.
  if (reply?.length !== 348) return undefined
  return String.fromCharCode(...reply.slice(8, 24)).trim()
}

async function play(device: DeviceAdapter, note: number, { wait = sleep }: Options) {
  device.send([{ type: 'note-on', channel: DRUM_CHANNEL, note, velocity: 100 }])
  await wait(150)
  device.send([{ type: 'note-off', channel: DRUM_CHANNEL, note, velocity: 0 }])
  await wait(700)
}

const setSample = (drum: number, sample: number): MidiMessage => ({
  type: 'cc',
  channel: DRUM_CHANNEL,
  controller: SAMPLE_CCS[drum]!,
  value: sample,
})

/** What the 909 Lesson's "Set it up for me" sends: a kick, snare and two hats. */
const HOUSE_KIT = [0, 2, 4, 6].map((sample, drum) => setSample(drum, sample))

export const checks: Check[] = [
  {
    id: 'firmware',
    title: 'Which firmware does the Device report?',
    affects: ['Telling whether an update is behind a change in the other answers'],
    kind: 'auto',
    async run(device, options) {
      const version = await readFirmware(device, options)
      return version ? { ok: true, detail: `Version bytes ${version}` } : noReply
    },
  },
  {
    id: 'patch-names',
    title: 'Can the app read the current Synth Patch names?',
    affects: ['Nothing yet (a future Sound check for Synth Patches)'],
    kind: 'auto',
    async run(device, options) {
      const one = await patchName(device, 0, options)
      const two = await patchName(device, 1, options)
      return one && two ? { ok: true, detail: `Synth 1 “${one}”, Synth 2 “${two}”` } : noReply
    },
  },
  {
    id: 'pack',
    title: 'Can the app tell which Pack is loaded, and name its samples?',
    affects: ['The Pack line on music Lessons', 'The pad names under the photo'],
    kind: 'auto',
    async run(device, options) {
      const pack = await readPack(device, options)
      if (!pack) return noReply
      const named = pack.samples.filter(Boolean).length
      const sounds = isFactoryPack(pack) ? 'factory sounds' : 'not the factory sounds'
      return { ok: true, detail: `${pack.name}: ${named} samples named, ${sounds}` }
    },
  },
  {
    id: 'master-filter',
    title: 'Does the app hear the Master Filter?',
    affects: ['“Sweep the Master Filter” ticking itself off (panel tour, 909 house)'],
    kind: 'listen',
    instructions: 'Press Listen, turn the Master Filter both ways, then press Done.',
    judge(messages) {
      const heard = messages.filter(
        (m) => m.type === 'cc' && m.channel === 16 && m.controller === 74,
      ).length
      return { ok: heard > 0, detail: `${heard} CC 74 messages on channel 16` }
    },
  },
  {
    id: 'drum-pads',
    title: 'Does the app hear drum hits, and which sample was tapped?',
    affects: ['A future Sound check', 'Detected Steps that wait for a drum hit', 'MIDI capture'],
    kind: 'listen',
    instructions:
      'Press Listen. For each of Drum 1 to 4, press the track button and tap one sample pad in the bottom two rows. Press Done.',
    judge(messages) {
      const notes = DRUM_NOTES.filter((note) =>
        messages.some((m) => m.type === 'note-on' && m.channel === DRUM_CHANNEL && m.note === note),
      )
      const chose = messages.some((m) => m.type === 'cc' && SAMPLE_CCS.includes(m.controller))
      return {
        ok: notes.length === DRUM_NOTES.length,
        detail: `Drum notes heard: ${notes.join(', ') || 'none'}. Sample choice ${
          chose ? 'was sent (a change: it was not before)' : 'was not sent'
        }`,
      }
    },
  },
  {
    id: 'track-buttons',
    title: 'Does the app hear the track buttons?',
    affects: ['Nothing yet (a future “press Drum 1” Detected Step, undocumented message)'],
    kind: 'listen',
    instructions:
      'Press Listen, then press Synth 1, Synth 2, MIDI 1, MIDI 2 and Drum 1 to 4, left to right. Press Done.',
    judge(messages) {
      const head = [...NOVATION_CIRCUIT_TRACKS, 0x04, 0x03]
      const tracks = messages.flatMap((m) =>
        m.type === 'sysex' && startsWith(m.data, head) ? [m.data[head.length]!] : [],
      )
      const seen = [...new Set(tracks)].sort((a, b) => a - b)
      return { ok: seen.length === 8, detail: `Track numbers heard: ${seen.join(', ') || 'none'}` }
    },
  },
  {
    id: 'play-drums',
    title: 'Can the app make the Device play its drums?',
    affects: ['A future “play me the example” button'],
    kind: 'ask',
    instructions: 'Turn the volume up and press Send.',
    question: 'Did you hear four different drum sounds?',
    async play(device, options = {}) {
      for (const note of DRUM_NOTES) await play(device, note, options)
    },
  },
  {
    // Judged by the sequencer: a note sent by the app while it is stopped can keep the old sound.
    id: 'sample-select-loop',
    title: 'When the app chooses a sample, does a playing loop change?',
    affects: ['“Set it up for me” on “Choose your sounds” (909, 808, drum and bass)'],
    kind: 'ask',
    instructions:
      'Use the factory sounds. Put a few steps on Drum 1, press Play, then press Send and listen for four seconds each.',
    question: 'Did the loop play a kick, then a snare, then a hi-hat?',
    async play(device, { wait = sleep } = {}) {
      for (const sample of [0, 2, 4]) {
        device.send([setSample(0, sample)])
        await wait(4000)
      }
    },
  },
  {
    id: 'sample-select-lights',
    title: 'When the app chooses samples, do the lit pads follow?',
    affects: ['“Set it up for me” on “Choose your sounds”', 'The pads marked under the photo'],
    kind: 'ask',
    instructions: 'Press Send, then press each of Drum 1 to 4 and look at the lit sample pad.',
    question: 'Are pads 17, 19, 21 and 23 lit, for Drum 1 to 4 in turn?',
    async play(device) {
      device.send(HOUSE_KIT)
    },
  },
  {
    id: 'arrows-change-page',
    title: 'In drum view, do the arrow buttons change the sample page?',
    affects: ['Instructions for finding sounds on other pages', 'The page buttons under the photo'],
    kind: 'ask',
    instructions:
      'Press Drum 1 and tap pad 17. Press the down arrow and tap pad 17 again. The pad lights look the same on every page, so go by the sound.',
    question: 'Did the same pad play a different sound?',
  },
]

/** The bytes of a message, for reports. */
export const messageHex = (message: DeviceMessage) =>
  message.type === 'nrpn'
    ? `nrpn ${message.msb}:${message.lsb} ${message.value}`
    : hex(encodeMidi(message))
