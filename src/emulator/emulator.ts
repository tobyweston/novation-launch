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
import type { MidiMessage } from '../device/midi.ts'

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

export type DrumTrackState = { sample: number; steps: boolean[] }

export type EmulatorState = {
  tempo: number
  playing: boolean
  /** The step now playing, 0–15, or -1 when stopped. */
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
  turnMasterFilter(value: number): void
}

const silent: EmulatorSound = { drum() {}, synth() {} }

export function createEmulator({
  sound = silent,
  autoClock = true,
}: { sound?: EmulatorSound; autoClock?: boolean } = {}): Emulator {
  const listeners = createListeners()
  const stateListeners = new Set<() => void>()
  let status: DeviceStatus = 'idle'
  let timer: ReturnType<typeof setTimeout> | undefined

  let state: EmulatorState = {
    tempo: 120,
    playing: false,
    step: -1,
    drums: [0, 2, 4, 6].map((sample) => ({ sample, steps: Array<boolean>(STEPS).fill(false) })),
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
    update({ playing: true, step: -1 })
    if (autoClock) {
      emulator.tick()
      schedule()
    }
  }

  const stopPlaying = () => {
    clearTimeout(timer)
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
      default:
        return
    }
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
      if (!Number.isInteger(step) || step < 0 || step >= STEPS)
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
      const step = (state.step + 1) % STEPS
      update({ step })
      state.drums.forEach((drum, i) => {
        if (drum.steps[step]) playDrum(i, 100)
      })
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
