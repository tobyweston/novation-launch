/**
 * Deliberately basic Web Audio voices for the Emulator (ADR 0004): enough to hear a beat, not a
 * copy of the Device's sound. Drum samples follow the Device's kit layout: within each group of 16,
 * 0–1 kicks, 2–3 snares, 4–5 closed hats, 6–7 open hats, 8–11 percussion, 12–15 tones.
 */
import type { EmulatorSound } from './emulator.ts'

export function createWebAudioSound(): EmulatorSound {
  let ctx: AudioContext | undefined
  let master: BiquadFilterNode | undefined
  const voices = new Map<string, { osc: OscillatorNode; gain: GainNode }>()

  // Created on first use, which follows a click, so browsers allow audio to start.
  const audio = () => {
    if (!ctx) {
      ctx = new AudioContext()
      master = ctx.createBiquadFilter()
      master.type = 'lowpass'
      master.frequency.value = 20_000
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return { ctx, out: master! }
  }

  const noise = (ctx: AudioContext, seconds: number) => {
    const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = ctx.createBufferSource()
    source.buffer = buffer
    return source
  }

  const envelope = (ctx: AudioContext, peak: number, decay: number) => {
    const gain = ctx.createGain()
    const t = ctx.currentTime
    gain.gain.setValueAtTime(peak, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + decay)
    return gain
  }

  return {
    drum(sample, velocity) {
      const { ctx, out } = audio()
      const level = (velocity / 127) * 0.9
      const kind = sample % 16
      const t = ctx.currentTime

      if (kind <= 1) {
        const osc = ctx.createOscillator()
        osc.frequency.setValueAtTime(150, t)
        osc.frequency.exponentialRampToValueAtTime(45, t + 0.15)
        const gain = envelope(ctx, level, 0.4)
        osc.connect(gain).connect(out)
        osc.start(t)
        osc.stop(t + 0.4)
        return
      }
      if (kind <= 11) {
        const settings =
          kind <= 3
            ? { type: 'bandpass' as const, freq: 1800, decay: 0.2 }
            : kind <= 5
              ? { type: 'highpass' as const, freq: 7000, decay: 0.05 }
              : kind <= 7
                ? { type: 'highpass' as const, freq: 6000, decay: 0.35 }
                : { type: 'bandpass' as const, freq: 1000 + (kind - 8) * 600, decay: 0.12 }
        const source = noise(ctx, settings.decay)
        const filter = ctx.createBiquadFilter()
        filter.type = settings.type
        filter.frequency.value = settings.freq
        const gain = envelope(ctx, level * 0.6, settings.decay)
        source.connect(filter).connect(gain).connect(out)
        source.start(t)
        return
      }
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = 220 * 2 ** (((kind - 12) * 3) / 12)
      const gain = envelope(ctx, level * 0.5, 0.5)
      osc.connect(gain).connect(out)
      osc.start(t)
      osc.stop(t + 0.5)
    },

    synth(track, note, velocity) {
      const { ctx, out } = audio()
      const key = `${track}:${note}`
      const playing = voices.get(key)
      if (playing) {
        playing.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05)
        playing.osc.stop(ctx.currentTime + 0.3)
        voices.delete(key)
      }
      if (velocity === 0) return
      const osc = ctx.createOscillator()
      osc.type = track === 1 ? 'sawtooth' : 'square'
      osc.frequency.value = 440 * 2 ** ((note - 69) / 12)
      const gain = ctx.createGain()
      gain.gain.value = (velocity / 127) * 0.2
      osc.connect(gain).connect(out)
      osc.start()
      voices.set(key, { osc, gain })
    },

    filter(value) {
      const { out } = audio()
      if (value < 64) {
        out.type = 'lowpass'
        out.frequency.value = 200 * 100 ** (value / 63)
      } else if (value > 64) {
        out.type = 'highpass'
        out.frequency.value = 20 * 100 ** ((value - 65) / 62)
      } else {
        out.type = 'lowpass'
        out.frequency.value = 20_000
      }
    },
  }
}
