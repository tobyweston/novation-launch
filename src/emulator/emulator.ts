/**
 * The Emulator: a software stand-in for the Device behind the same Device Adapter (ADR 0004).
 * It speaks the Device's MIDI and models just enough to run Lessons offline: four drum tracks with
 * a looping 16-step sequencer, tempo, transport, the selected drum samples and the master filter.
 * Sound is injected, so tests stay silent and the browser gets basic Web Audio voices.
 *
 * Which MIDI the real Device sends for each action will be confirmed by MIDI Captures; until then
 * this follows the Programmer's Reference Guide.
 */
import { createListeners, type DeviceAdapter, type DeviceStatus } from '../device/adapter.ts'
import { factorySamples } from '../device/factorySamples.ts'
import { Command, FILE_HEADER, PACK_ENTRY, SAMPLE_ENTRY } from '../device/pack.ts'
import type { MidiMessage } from '../device/midi.ts'
import type { Song, SongSynth } from '../lessons/target.ts'

/** Notes the Device uses for Drum 1–4 on channel 10. */
export const DRUM_NOTES = [60, 62, 64, 65] as const
/** CCs on channel 10 that select the sample for Drum 1–4. */
export const DRUM_SAMPLE_CCS = [8, 18, 44, 50] as const
const DRUM_CHANNEL = 10
const PROJECT_CHANNEL = 16
const MASTER_FILTER_CC = 74
const STEPS = 16
const MIN_TEMPO = 40
const MAX_TEMPO = 240

export interface EmulatorSound {
  /** Play drum sample 0–63 at a velocity. */
  drum(sample: number, velocity: number): void
  /** Start (velocity > 0) or stop (velocity 0) a synth note on Synth 1 or 2. */
  synth(track: 1 | 2, note: number, velocity: number): void
  /** Master filter position, 0–127 (64 is off). */
  filter?(value: number): void
}

export type DrumTrackState = {
  sample: number
  /** 16 or 32 steps; the track loops over its own length. */
  steps: boolean[]
  /** Velocity per step, where set (from a loaded Song). */
  velocities: (number | undefined)[]
}

export type EmulatorState = {
  tempo: number
  playing: boolean
  /** The step now playing within a 16-step bar, 0–15, or -1 when stopped. */
  step: number
  drums: DrumTrackState[]
  masterFilter: number
}

export type Emulator = DeviceAdapter & {
  state(): EmulatorState
  subscribeState(listener: () => void): () => void
  hitDrum(track: number, velocity?: number): void
  toggleStep(track: number, step: number): void
  setTempo(bpm: number): void
  play(): void
  stop(): void
  /** Advance the sequencer one step. Driven by the clock while playing. */
  tick(): void
  /** Replace everything with a Song (for example a Lesson's target), ready to play. */
  loadSong(song: Song): void
  turnMasterFilter(value: number): void
}

const silent: EmulatorSound = { drum() {}, synth() {} }

const emptyDrums = (): DrumTrackState[] =>
  [0, 2, 4, 6].map((sample) => ({
    sample,
    steps: Array<boolean>(STEPS).fill(false),
    velocities: [],
  }))

export function createEmulator({
  sound = silent,
  autoClock = true,
}: { sound?: EmulatorSound; autoClock?: boolean } = {}): Emulator {
  const listeners = createListeners()
  const stateListeners = new Set<() => void>()
  let status: DeviceStatus = 'idle'
  let timer: ReturnType<typeof setTimeout> | undefined
  /** Steps played since Play, -1 before the first. */
  let position = -1
  let synths: SongSynth[] = []
  let held: { track: 1 | 2; midi: number; remaining: number }[] = []

  const releaseAll = () => {
    for (const note of held) sound.synth(note.track, note.midi, 0)
    held = []
  }

  let state: EmulatorState = {
    tempo: 120,
    playing: false,
    step: -1,
    drums: emptyDrums(),
    masterFilter: 64,
  }

  const update = (change: Partial<EmulatorState>) => {
    state = { ...state, ...change }
    for (const listener of [...stateListeners]) listener()
  }

  const emit = (...messages: MidiMessage[]) => {
    if (status !== 'connected') return
    for (const message of messages) listeners.emit({ type: 'message', message })
  }

  const drumIndex = (track: number) => {
    if (!Number.isInteger(track) || track < 1 || track > 4)
      throw new RangeError(`No drum track ${track}`)
    return track - 1
  }

  const playDrum = (index: number, velocity: number) =>
    sound.drum(state.drums[index]!.sample, velocity)

  const schedule = () => {
    if (!autoClock || !state.playing) return
    const sixteenth = 60_000 / state.tempo / 4
    timer = setTimeout(() => {
      emulator.tick()
      schedule()
    }, sixteenth)
  }

  const startPlaying = () => {
    if (state.playing) return
    position = -1
    update({ playing: true, step: -1 })
    if (autoClock) {
      emulator.tick()
      schedule()
    }
  }

  const stopPlaying = () => {
    clearTimeout(timer)
    releaseAll()
    position = -1
    update({ playing: false, step: -1 })
  }

  const receive = (message: MidiMessage) => {
    switch (message.type) {
      case 'start':
      case 'continue':
        startPlaying()
        return
      case 'stop':
        stopPlaying()
        return
      case 'note-on':
      case 'note-off': {
        const velocity = message.type === 'note-on' ? message.velocity : 0
        if (message.channel === DRUM_CHANNEL) {
          const index = DRUM_NOTES.indexOf(message.note as (typeof DRUM_NOTES)[number])
          if (index >= 0 && velocity > 0) playDrum(index, velocity)
        } else if (message.channel === 1 || message.channel === 2) {
          sound.synth(message.channel, message.note, velocity)
        }
        return
      }
      case 'cc': {
        if (message.channel === DRUM_CHANNEL) {
          const index = DRUM_SAMPLE_CCS.indexOf(
            message.controller as (typeof DRUM_SAMPLE_CCS)[number],
          )
          if (index >= 0 && message.value <= 63) {
            update({
              drums: state.drums.map((d, i) => (i === index ? { ...d, sample: message.value } : d)),
            })
          }
        } else if (message.channel === PROJECT_CHANNEL && message.controller === MASTER_FILTER_CC) {
          update({ masterFilter: message.value })
          sound.filter?.(message.value)
        }
        return
      }
      case 'sysex':
        return answerPackQuery(message.data)
      default:
        return
    }
  }

  /** Answer the read-only Pack queries as a Device with the factory sounds would (ADR 0009). */
  function answerPackQuery(data: number[]) {
    if (!FILE_HEADER.every((b, i) => data[i] === b)) return
    const [command, what] = data.slice(FILE_HEADER.length)
    const reply = (...body: number[]) =>
      listeners.emit({
        type: 'message',
        message: { type: 'sysex', data: [...FILE_HEADER, ...body] },
      })
    const text = (s: string) => [...s].map((c) => c.charCodeAt(0))
    // Replies arrive after the request returns, as they would over USB.
    queueMicrotask(() => {
      if (command === Command.open) reply(Command.ack)
      else if (command === Command.info) reply(Command.info)
      else if (command !== Command.directory) return
      else if (what === 0x01) reply(Command.directory, 0x01)
      else if (what === PACK_ENTRY) reply(Command.entry, PACK_ENTRY, 0, ...text('00_PACK0'))
      else if (what === SAMPLE_ENTRY)
        factorySamples.forEach((name, slot) =>
          reply(Command.entry, SAMPLE_ENTRY, 0, slot, ...text(`${slot}_${name}.wav`)),
        )
    })
  }

  const emulator: Emulator = {
    name: 'Emulator',
    status: () => status,
    async connect() {
      if (status === 'connected') return
      status = 'connected'
      listeners.emit({ type: 'status', status })
    },
    send(messages) {
      messages.forEach(receive)
    },
    subscribe: listeners.add,

    state: () => state,
    subscribeState(listener) {
      stateListeners.add(listener)
      return () => void stateListeners.delete(listener)
    },
    hitDrum(track, velocity = 100) {
      const index = drumIndex(track)
      playDrum(index, velocity)
      const note = DRUM_NOTES[index]!
      emit(
        { type: 'note-on', channel: DRUM_CHANNEL, note, velocity },
        { type: 'note-off', channel: DRUM_CHANNEL, note, velocity: 0 },
      )
    },
    toggleStep(track, step) {
      const index = drumIndex(track)
      const length = state.drums[index]!.steps.length
      if (!Number.isInteger(step) || step < 0 || step >= length)
        throw new RangeError(`No step ${step}`)
      update({
        drums: state.drums.map((d, i) =>
          i === index ? { ...d, steps: d.steps.map((on, s) => (s === step ? !on : on)) } : d,
        ),
      })
    },
    setTempo(bpm) {
      update({ tempo: Math.min(MAX_TEMPO, Math.max(MIN_TEMPO, Math.round(bpm))) })
    },
    play() {
      startPlaying()
      emit({ type: 'start' })
    },
    stop() {
      stopPlaying()
      emit({ type: 'stop' })
    },
    tick() {
      if (!state.playing) return
      position++
      update({ step: position % STEPS })

      state.drums.forEach((drum, i) => {
        const s = position % drum.steps.length
        if (drum.steps[s]) playDrum(i, drum.velocities[s] ?? 100)
      })

      // Release notes whose gate has run out, then start this step's notes.
      held = held.filter((note) => {
        note.remaining--
        if (note.remaining > 0) return true
        sound.synth(note.track, note.midi, 0)
        return false
      })
      for (const synth of synths) {
        const total = synth.chain.reduce((sum, p) => sum + p.length, 0)
        let at = position % total
        const pattern = synth.chain.find((p) => (at < p.length ? true : ((at -= p.length), false)))!
        for (const note of pattern.notes) {
          if (note.step !== at + 1) continue
          sound.synth(synth.track, note.midi, note.velocity)
          held.push({
            track: synth.track,
            midi: note.midi,
            remaining: Math.max(1, Math.round(note.gate)),
          })
        }
      }
    },
    loadSong(song) {
      stopPlaying()
      synths = song.synths
      const drums = emptyDrums()
      for (const d of song.drums) {
        const steps = Array<boolean>(d.length).fill(false)
        const velocities: (number | undefined)[] = []
        for (const hit of d.hits) {
          steps[hit.step - 1] = true
          velocities[hit.step - 1] = hit.velocity
        }
        drums[d.track - 1] = { sample: d.sample, steps, velocities }
      }
      update({ drums, tempo: Math.min(MAX_TEMPO, Math.max(MIN_TEMPO, song.bpm)) })
    },
    turnMasterFilter(value) {
      const v = Math.min(127, Math.max(0, Math.round(value)))
      update({ masterFilter: v })
      sound.filter?.(v)
      emit({ type: 'cc', channel: PROJECT_CHANNEL, controller: MASTER_FILTER_CC, value: v })
    },
  }
  return emulator
}
