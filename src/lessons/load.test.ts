import { describe, expect, it } from 'vitest'
import { formatLoadError, loadPacks, type SourceFile } from './load.ts'

const pack = (visibility = 'open'): SourceFile => ({
  path: `packs/${visibility}/core/pack.yaml`,
  text: `
id: core
title: Core
visibility: ${visibility}
`,
})

const path = (lessons = ['unboxing']): SourceFile => ({
  path: 'packs/open/core/paths/getting-started.yaml',
  text: `
id: getting-started
title: Getting started
summary: From the box to your first sounds.
lessons: [${lessons.join(', ')}]
`,
})

const lesson = (id = 'unboxing', body = ''): SourceFile => ({
  path: `packs/open/core/lessons/${id}.yaml`,
  text: `
id: ${id}
title: Unboxing
kind: skill
summary: What's in the box.
firmwareTarget: latest
soundPack: { id: factory }
skills:
  teaches: [unboxing]
${body || validSteps}
`,
})

const validSteps = `
steps:
  - id: open-box
    kind: self-tick
    instructions: Open the box and lift out the Circuit Tracks.
  - id: plug-in-usb
    kind: detected
    instructions: Connect the USB cable to your computer.
    expect: { type: device-connected }
  - id: load-kit
    kind: applied
    instructions: Load the drum kit.
    apply:
      - { type: cc, channel: 10, controller: 8, value: 0 }
  - id: connect-midi
    kind: self-tick
    optional: true
    instructions: Optionally, connect MIDI out to your other gear.
    highlight: [midi-out]
    links:
      - { label: User guide, url: 'https://userguides.novationmusic.com/' }
    video: { youtubeId: dQw4w9WgXcQ, start: 30 }
`

const genre: SourceFile = {
  path: 'packs/open/core/genres/house-909.yaml',
  text: `
id: house-909
title: Classic 909 house
summary: Four-on-the-floor.
history: Born in Chicago in the 1980s.
tempo: { min: 120, max: 128 }
gear: [Roland TR-909]
signaturePatterns:
  - { name: Four on the floor, description: Kick on every beat. }
referenceTracks:
  - { artist: Example Artist, title: Example Track, year: 1987 }
`,
}

const valid = () => [pack(), path(), lesson(), genre]

const messages = (files: SourceFile[]) => loadPacks(files).errors.map(formatLoadError)

describe('loadPacks', () => {
  it('loads a valid pack into a catalogue', () => {
    const { catalog, errors } = loadPacks(valid())

    expect(errors).toEqual([])
    expect(catalog.packs.core?.visibility).toBe('open')
    expect(catalog.paths['getting-started']?.lessons).toEqual(['unboxing'])
    expect(catalog.lessons.unboxing?.steps.map((s) => s.kind)).toEqual([
      'self-tick',
      'detected',
      'applied',
      'self-tick',
    ])
    expect(catalog.lessons.unboxing?.steps[3]?.optional).toBe(true)
    expect(catalog.lessons.unboxing?.steps[0]?.optional).toBe(false)
    expect(catalog.genres['house-909']?.tempo).toEqual({ min: 120, max: 128 })
  })

  it('accepts the sources a lesson was based on', () => {
    const withSources = {
      ...lesson(),
      text: lesson().text.replace(
        'firmwareTarget: latest',
        "firmwareTarget: latest\nsources:\n  - { label: User guide, url: 'https://example.com/guide' }",
      ),
    }
    const { catalog, errors } = loadPacks([pack(), path(), withSources, genre])
    expect(errors).toEqual([])
    expect(catalog.lessons.unboxing?.sources).toEqual([
      { label: 'User guide', url: 'https://example.com/guide' },
    ])
  })

  it('records which pack each item came from', () => {
    const { catalog } = loadPacks(valid())
    expect(catalog.lessons.unboxing?.packId).toBe('core')
  })

  it('reports YAML syntax errors with the file name', () => {
    const broken = { path: 'packs/open/core/lessons/unboxing.yaml', text: 'id: [unclosed' }
    const errors = messages([pack(), broken])
    expect(errors).toHaveLength(1)
    expect(errors[0]).toMatch(/^packs\/open\/core\/lessons\/unboxing\.yaml: .*YAML/)
  })

  it('reports schema errors with the field path', () => {
    const noInstructions = lesson(
      'unboxing',
      `
steps:
  - id: open-box
    kind: self-tick
`,
    )
    expect(messages([pack(), path(), noInstructions])).toEqual([
      expect.stringMatching(/unboxing\.yaml: steps\[0\]\.instructions: /),
    ])
  })

  it('rejects an unknown step kind', () => {
    const magic = lesson(
      'unboxing',
      `
steps:
  - { id: a, kind: magic, instructions: Do it. }
`,
    )
    expect(messages([pack(), path(), magic])).toEqual([expect.stringMatching(/steps\[0\]\.kind: /)])
  })

  it('requires a detected step to say what MIDI it expects', () => {
    const noExpect = lesson(
      'unboxing',
      `
steps:
  - { id: a, kind: detected, instructions: Press a pad. }
`,
    )
    expect(messages([pack(), path(), noExpect])).toEqual([
      expect.stringMatching(/steps\[0\]\.expect: /),
    ])
  })

  it('rejects MIDI values out of range', () => {
    const badNote = lesson(
      'unboxing',
      `
steps:
  - id: a
    kind: detected
    instructions: Press a pad.
    expect: { type: note-on, channel: 17, note: 60 }
`,
    )
    expect(messages([pack(), path(), badNote])).toEqual([
      expect.stringMatching(/steps\[0\]\.expect\.channel: /),
    ])
  })

  it('rejects unknown fields so typos are caught', () => {
    const typo = lesson(
      'unboxing',
      `
steps:
  - { id: a, kind: self-tick, instructions: Do it., optinal: true }
`,
    )
    expect(messages([pack(), path(), typo])).toEqual([
      expect.stringMatching(/steps\[0\]: .*optinal/),
    ])
  })

  it('requires step ids to be unique within a lesson', () => {
    const dupes = lesson(
      'unboxing',
      `
steps:
  - { id: a, kind: self-tick, instructions: One. }
  - { id: a, kind: self-tick, instructions: Two. }
`,
    )
    expect(messages([pack(), path(), dupes])).toEqual([
      expect.stringMatching(/steps\[1\]\.id: duplicate step id "a"/),
    ])
  })

  it('requires the id to match the file name', () => {
    const misnamed = { ...lesson('unboxing'), path: 'packs/open/core/lessons/other.yaml' }
    expect(messages([pack(), misnamed])).toEqual([
      expect.stringMatching(/other\.yaml: id: id "unboxing" must match the file name "other"/),
    ])
  })

  it('rejects a Path that lists a missing lesson', () => {
    expect(messages([pack(), path(['unboxing', 'connect']), lesson(), genre])).toEqual([
      expect.stringMatching(/getting-started\.yaml: lessons\[1\]: no lesson with id "connect"/),
    ])
  })

  it('rejects a lesson whose genre does not exist', () => {
    const withGenre = {
      ...lesson(),
      text: lesson().text.replace('kind: skill', 'kind: skill\ngenre: techno'),
    }
    expect(messages([pack(), path(), withGenre])).toEqual([
      expect.stringMatching(/unboxing\.yaml: genre: no genre with id "techno"/),
    ])
  })

  it('rejects a required skill that no lesson teaches', () => {
    const needsSkill = {
      ...lesson(),
      text: lesson().text.replace(
        'teaches: [unboxing]',
        'teaches: [unboxing]\n  requires: [flying]',
      ),
    }
    expect(messages([pack(), path(), needsSkill])).toEqual([
      expect.stringMatching(/skills\.requires\[0\]: no lesson teaches skill "flying"/),
    ])
  })

  it('rejects duplicate ids across packs', () => {
    const otherPack = {
      path: 'packs/private/songs/pack.yaml',
      text: 'id: songs\ntitle: Songs\nvisibility: private',
    }
    const dupe = { ...lesson(), path: 'packs/private/songs/lessons/unboxing.yaml' }
    expect(messages([...valid(), otherPack, dupe])).toEqual([
      expect.stringMatching(
        /packs\/private\/songs\/lessons\/unboxing\.yaml: id: lesson id "unboxing" is already used in packs\/open\/core\/lessons\/unboxing\.yaml/,
      ),
    ])
  })

  it('requires pack visibility to match its folder', () => {
    const wrong = { ...pack('private'), path: 'packs/open/core/pack.yaml' }
    expect(messages([wrong, path(), lesson(), genre])).toEqual([
      expect.stringMatching(/pack\.yaml: visibility: a pack in packs\/open\/ must be "open"/),
    ])
  })

  it('rejects content outside a pack', () => {
    expect(
      messages([{ path: 'packs/open/core/lessons/unboxing.yaml', text: lesson().text }]),
    ).toEqual([expect.stringMatching(/unboxing\.yaml: no pack\.yaml found for pack "core"/)])
  })

  it('rejects files in unknown places', () => {
    expect(
      messages([...valid(), { path: 'packs/open/core/notes/todo.yaml', text: 'a: 1' }]),
    ).toEqual([expect.stringMatching(/todo\.yaml: not a recognised content file/)])
  })

  it('reports every error, not just the first', () => {
    const bad1 = { ...lesson(), text: 'id: unboxing' }
    const bad2 = { ...genre, text: 'id: house-909' }
    expect(messages([pack(), bad1, bad2]).length).toBeGreaterThanOrEqual(2)
  })
})
