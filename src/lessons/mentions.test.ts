import { describe, expect, it } from 'vitest'
import { circuitTracksPanel } from '../panel/circuitTracks.ts'
import { padView } from '../panel/views.ts'
import { bundledCatalog } from './bundled.ts'
import { findMentions } from './mentions.ts'
import { partOf } from './part.ts'
import { padToMidi, ROOTS } from './target.ts'

const find = (text: string) => findMentions(text, circuitTracksPanel)
const lessons = Object.values(bundledCatalog.lessons)

describe('what instructions name on the Device', () => {
  it('lights listed pads and labels them', () => {
    expect(find('hold **pad 1** and press **pads 25, 27 and 29** (A, C and E)').labels).toEqual({
      'pad-25': 'A',
      'pad-27': 'C',
      'pad-29': 'E',
    })
    expect(find('choose **Dorian** (**pad 19**)').labels).toEqual({ 'pad-19': 'Dorian' })
    expect(find('Press **pad 17** for **Natural Minor**').labels).toEqual({
      'pad-17': 'Natural Minor',
    })
  })

  it('expands ranges and runs', () => {
    expect(find('pads 19–20').controls).toEqual(['pad-19', 'pad-20'])
    expect(find('the odd pads, **1, 3, 5 … 15**').controls).toHaveLength(8)
  })

  it('numbers the second Step Page from 17, and finds bold buttons only', () => {
    const found = find('Press **Step Page** (orange, steps 17–32): pads 1, 5 and 9. Next note.')
    expect(found.controls).toContain('step-page')
    expect(found.controls).not.toContain('note')
    expect(found.labels).toEqual({ 'pad-1': '17', 'pad-5': '21', 'pad-9': '25' })
  })

  it.each(lessons.filter((l) => l.target?.scale).map((l) => [l.id, l] as const))(
    '%s names its keyboard notes correctly',
    (_, lesson) => {
      for (const step of lesson.steps)
        for (const [id, label] of Object.entries(find(step.instructions).labels)) {
          const pad = Number(id.slice(4))
          if (pad < 17 || !ROOTS.includes(label as (typeof ROOTS)[number])) continue
          const note = ROOTS[padToMidi(pad, lesson.target!.scale!, 0) % 12]
          expect(label, `${step.id}: pad ${pad}`).toBe(note)
        }
    },
  )
})

describe('hearing one Step’s part', () => {
  it('has something to play for every part a Step asks for', () => {
    for (const lesson of lessons)
      for (const step of lesson.steps)
        if (step.hear?.length)
          expect(partOf(lesson.target!, step), `${lesson.id}/${step.id}`).toBeDefined()
  })
})

describe('the pad views', () => {
  it('shades a scale in Scales View and names it on the keyboard', () => {
    const scales = padView({ view: 'scales', root: 'D', scale: 2 })
    expect(scales.labels['pad-19']).toBe('Dorian')
    expect(scales.tones['pad-10']).toBe('root')
    expect(scales.tones['pad-5']).toBe('dim') // F sharp isn't in D Dorian
    expect(scales.tones['pad-12']).toBe('lit')
    const keys = padView({ view: 'synth', root: 'D', scale: 2 })
    expect([keys.labels['pad-25'], keys.labels['pad-27']]).toEqual(['D', 'F'])
  })
})
