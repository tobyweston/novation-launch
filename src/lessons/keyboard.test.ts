import { describe, expect, it } from 'vitest'
import { keyboardLabels } from './keyboard.ts'

const target = { bpm: 120, scale: { name: 'dorian', root: 'D' }, drums: [], synths: [] } as const
const labels = (controls: string[], parts?: string[]) =>
  keyboardLabels({ ...target, drums: [], synths: [] }, controls, parts)

describe('keyboard note names on a Step’s photo', () => {
  it('names the bottom two rows in the Lesson’s key when a synth is in play', () => {
    const named = labels(['synth-1'])
    expect(Object.keys(named)).toHaveLength(16)
    expect([named['pad-25'], named['pad-27']]).toEqual(['D', 'F'])
    expect(labels(['pad-25'], ['synth-1@1-8'])).toEqual(named)
  })

  it('leaves them off where those pads mean something else', () => {
    expect(labels(['synth-1', 'scales'])).toEqual({})
    expect(labels(['synth-1', 'preset'])).toEqual({})
    expect(labels(['drum-1'])).toEqual({})
    expect(keyboardLabels(undefined, ['synth-1'])).toEqual({})
  })
})
