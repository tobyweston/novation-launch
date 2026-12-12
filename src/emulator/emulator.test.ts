import { describe, expect, it, vi } from 'vitest'
import type { DeviceEvent } from '../device/adapter.ts'
import { createEmulator, DRUM_NOTES, type EmulatorSound } from './emulator.ts'

function setup() {
  const sound: EmulatorSound = { drum: vi.fn(), synth: vi.fn() }
  const emulator = createEmulator({ sound, autoClock: false })
  const events: DeviceEvent[] = []
  emulator.subscribe((e) => events.push(e))
  const sent = () => events.flatMap((e) => (e.type === 'message' ? [e.message] : []))
  return { emulator, sound, events, sent }
}

describe('the Emulator as a Device Adapter', () => {
  it('connects when asked, like plugging in a Device', async () => {
    const { emulator, events } = setup()
    expect(emulator.status()).toBe('idle')
    await emulator.connect()
    expect(emulator.status()).toBe('connected')
    expect(events).toContainEqual({ type: 'status', status: 'connected' })
    expect(emulator.name).toBe('Emulator')
  })
})

describe('what the learner does on the emulated Device', () => {
  it('hitting a drum pad plays it and sends its note on channel 10', async () => {
    const { emulator, sound, sent } = setup()
    await emulator.connect()
    emulator.hitDrum(1)
    expect(sound.drum).toHaveBeenCalledWith(0, 100)
    expect(sent()).toEqual([
      { type: 'note-on', channel: 10, note: DRUM_NOTES[0], velocity: 100 },
      { type: 'note-off', channel: 10, note: DRUM_NOTES[0], velocity: 0 },
    ])
  })

  it('sends nothing while not connected', () => {
    const { emulator, sent } = setup()
    emulator.hitDrum(1)
    expect(sent()).toEqual([])
  })

  it('play and stop send MIDI Start and Stop', async () => {
    const { emulator, sent } = setup()
    await emulator.connect()
    emulator.play()
    emulator.stop()
    expect(sent()).toEqual([{ type: 'start' }, { type: 'stop' }])
    expect(emulator.state().playing).toBe(false)
  })

  it('turning the master filter sends CC74 on channel 16', async () => {
    const { emulator, sent } = setup()
    await emulator.connect()
    emulator.turnMasterFilter(40)
    expect(sent()).toEqual([{ type: 'cc', channel: 16, controller: 74, value: 40 }])
    expect(emulator.state().masterFilter).toBe(40)
  })

  it('keeps tempo within the Device range', () => {
    const { emulator } = setup()
    emulator.setTempo(128)
    expect(emulator.state().tempo).toBe(128)
    emulator.setTempo(500)
    expect(emulator.state().tempo).toBe(240)
    emulator.setTempo(10)
    expect(emulator.state().tempo).toBe(40)
  })
})

describe('the step sequencer', () => {
  it('starts at 120 BPM with 16 empty steps on each drum track', () => {
    const { emulator } = setup()
    const state = emulator.state()
    expect(state.tempo).toBe(120)
    expect(state.drums).toHaveLength(4)
    expect(state.drums.every((d) => d.steps.length === 16 && d.steps.every((s) => !s))).toBe(true)
  })

  it('plays the drums on each step as it advances, and loops', async () => {
    const { emulator, sound } = setup()
    await emulator.connect()
    emulator.toggleStep(1, 0)
    emulator.toggleStep(1, 4)
    emulator.toggleStep(2, 4)
    emulator.play()

    emulator.tick() // step 0
    expect(sound.drum).toHaveBeenLastCalledWith(0, 100)
    expect(emulator.state().step).toBe(0)

    for (let i = 0; i < 4; i++) emulator.tick() // steps 1–4
    expect(sound.drum).toHaveBeenCalledTimes(3)
    expect(sound.drum).toHaveBeenCalledWith(2, 100)

    for (let i = 0; i < 12; i++) emulator.tick() // steps 5–15, then 0 again
    expect(emulator.state().step).toBe(0)
    expect(sound.drum).toHaveBeenCalledTimes(4)
  })

  it('does not advance while stopped, and restarts from the first step', async () => {
    const { emulator } = setup()
    emulator.play()
    emulator.tick()
    emulator.tick()
    emulator.stop()
    emulator.tick()
    expect(emulator.state().step).toBe(-1)
    emulator.play()
    emulator.tick()
    expect(emulator.state().step).toBe(0)
  })

  it('notifies state listeners when something changes', () => {
    const { emulator } = setup()
    const listener = vi.fn()
    emulator.subscribeState(listener)
    emulator.toggleStep(3, 2)
    expect(listener).toHaveBeenCalled()
    expect(emulator.state().drums[2]!.steps[2]).toBe(true)
  })
})

describe('MIDI the app sends to the Emulator', () => {
  it('selects drum samples with the drum patch-select CCs', async () => {
    const { emulator } = setup()
    await emulator.connect()
    emulator.send([
      { type: 'cc', channel: 10, controller: 8, value: 1 },
      { type: 'cc', channel: 10, controller: 18, value: 12 },
      { type: 'cc', channel: 10, controller: 44, value: 63 },
      { type: 'cc', channel: 10, controller: 50, value: 99 },
    ])
    expect(emulator.state().drums.map((d) => d.sample)).toEqual([1, 12, 63, 6])
  })

  it('plays drums and synths it is sent notes for', async () => {
    const { emulator, sound } = setup()
    await emulator.connect()
    emulator.send([
      { type: 'note-on', channel: 10, note: DRUM_NOTES[1], velocity: 80 },
      { type: 'note-on', channel: 1, note: 48, velocity: 90 },
      { type: 'note-off', channel: 1, note: 48, velocity: 0 },
    ])
    expect(sound.drum).toHaveBeenCalledWith(2, 80)
    expect(sound.synth).toHaveBeenCalledWith(1, 48, 90)
    expect(sound.synth).toHaveBeenCalledWith(1, 48, 0)
  })

  it('starts and stops on MIDI Start and Stop', async () => {
    const { emulator } = setup()
    await emulator.connect()
    emulator.send([{ type: 'start' }])
    expect(emulator.state().playing).toBe(true)
    emulator.send([{ type: 'stop' }])
    expect(emulator.state().playing).toBe(false)
  })
})

describe('the running clock', () => {
  it('ticks once per sixteenth note at the current tempo', async () => {
    vi.useFakeTimers()
    const sound: EmulatorSound = { drum: vi.fn(), synth: vi.fn() }
    const emulator = createEmulator({ sound })
    emulator.setTempo(120) // a sixteenth is 125 ms
    emulator.play()
    vi.advanceTimersByTime(125 * 4 + 1)
    expect(emulator.state().step).toBe(4)
    emulator.stop()
    vi.useRealTimers()
  })
})
