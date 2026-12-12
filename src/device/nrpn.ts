/**
 * NRPN (non-registered parameter number) messages, which the Circuit Tracks uses for synth
 * parameters beyond the CC range: CC99 selects the parameter MSB, CC98 the LSB, and CC6 sends the
 * value. Parameters are written MSB:LSB, as in the Programmer's Reference Guide.
 */
import type { MidiMessage } from './midi.ts'

export type NrpnMessage = { type: 'nrpn'; channel: number; msb: number; lsb: number; value: number }

const NRPN_MSB = 99
const NRPN_LSB = 98
const DATA_ENTRY = 6
const RPN_MSB = 101
const RPN_LSB = 100

function check(name: string, value: number, max = 127) {
  if (!Number.isInteger(value) || value < 0 || value > max) {
    throw new RangeError(`NRPN ${name} must be an integer 0–${max}, got ${value}`)
  }
}

export function encodeNrpn(message: NrpnMessage): MidiMessage[] {
  check('msb', message.msb)
  check('lsb', message.lsb)
  check('value', message.value)
  const { channel } = message
  return [
    { type: 'cc', channel, controller: NRPN_MSB, value: message.msb },
    { type: 'cc', channel, controller: NRPN_LSB, value: message.lsb },
    { type: 'cc', channel, controller: DATA_ENTRY, value: message.value },
  ]
}

type ChannelState = { msb?: number; lsb?: number; rpn: boolean }

/**
 * Returns a function that folds a stream of messages into NRPN messages. Parameter-select CCs are
 * swallowed (it returns null); CC6 after a selection becomes an NRPN; everything else passes
 * through unchanged.
 */
export function createNrpnTracker(): (message: MidiMessage) => MidiMessage | NrpnMessage | null {
  const channels = new Map<number, ChannelState>()

  return (message) => {
    if (message.type !== 'cc') return message
    const state = channels.get(message.channel) ?? { rpn: false }
    channels.set(message.channel, state)

    switch (message.controller) {
      case NRPN_MSB:
        state.msb = message.value
        state.rpn = false
        return null
      case NRPN_LSB:
        state.lsb = message.value
        state.rpn = false
        return null
      case RPN_MSB:
      case RPN_LSB:
        state.rpn = true
        return message
      case DATA_ENTRY:
        if (state.rpn || state.msb === undefined || state.lsb === undefined) return message
        return {
          type: 'nrpn',
          channel: message.channel,
          msb: state.msb,
          lsb: state.lsb,
          value: message.value,
        }
      default:
        return message
    }
  }
}
