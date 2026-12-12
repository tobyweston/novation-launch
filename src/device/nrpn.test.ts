import { describe, expect, it } from 'vitest'
import type { MidiMessage } from './midi.ts'
import { createNrpnTracker, encodeNrpn } from './nrpn.ts'

const cc = (channel: number, controller: number, value: number): MidiMessage => ({
  type: 'cc',
  channel,
  controller,
  value,
})

describe('encodeNrpn', () => {
  it('selects the parameter with CC99 and CC98, then sends the value on CC6', () => {
    expect(encodeNrpn({ type: 'nrpn', channel: 1, msb: 1, lsb: 6, value: 64 })).toEqual([
      cc(1, 99, 1),
      cc(1, 98, 6),
      cc(1, 6, 64),
    ])
  })

  it('refuses parameters out of range', () => {
    expect(() => encodeNrpn({ type: 'nrpn', channel: 1, msb: 128, lsb: 0, value: 0 })).toThrow(
      /msb/,
    )
  })
})

describe('createNrpnTracker', () => {
  it('turns a CC99/98/6 sequence into one NRPN message', () => {
    const track = createNrpnTracker()
    const out = [cc(1, 99, 0), cc(1, 98, 70), cc(1, 6, 100)].map(track)
    expect(out).toEqual([null, null, { type: 'nrpn', channel: 1, msb: 0, lsb: 70, value: 100 }])
  })

  it('round-trips with encodeNrpn', () => {
    const track = createNrpnTracker()
    const message = { type: 'nrpn' as const, channel: 2, msb: 3, lsb: 12, value: 5 }
    expect(encodeNrpn(message).map(track).filter(Boolean)).toEqual([message])
  })

  it('applies further CC6 values to the same parameter, as a turning knob sends', () => {
    const track = createNrpnTracker()
    ;[cc(1, 99, 1), cc(1, 98, 6)].forEach(track)
    expect(track(cc(1, 6, 10))).toMatchObject({ msb: 1, lsb: 6, value: 10 })
    expect(track(cc(1, 6, 11))).toMatchObject({ msb: 1, lsb: 6, value: 11 })
  })

  it('tracks each channel separately', () => {
    const track = createNrpnTracker()
    ;[cc(1, 99, 0), cc(2, 99, 1), cc(1, 98, 4), cc(2, 98, 5)].forEach(track)
    expect(track(cc(2, 6, 9))).toEqual({ type: 'nrpn', channel: 2, msb: 1, lsb: 5, value: 9 })
    expect(track(cc(1, 6, 8))).toEqual({ type: 'nrpn', channel: 1, msb: 0, lsb: 4, value: 8 })
  })

  it('passes other messages, and CC6 with no parameter selected, straight through', () => {
    const track = createNrpnTracker()
    expect(track(cc(1, 74, 50))).toEqual(cc(1, 74, 50))
    expect(track(cc(1, 6, 50))).toEqual(cc(1, 6, 50))
    expect(track({ type: 'clock' })).toEqual({ type: 'clock' })
  })

  it('stops treating CC6 as NRPN once an RPN is selected', () => {
    const track = createNrpnTracker()
    ;[cc(1, 99, 0), cc(1, 98, 1), cc(1, 101, 0), cc(1, 100, 0)].forEach(track)
    expect(track(cc(1, 6, 2))).toEqual(cc(1, 6, 2))
  })
})
