import { formatLoadError, loadPacks, type Catalog } from '../lessons/load.ts'

/** A small catalogue for tests: a three-lesson Path covering every Step kind and an optional Step. */
export function testCatalog(): Catalog {
  const { catalog, errors } = loadPacks([
    { path: 'packs/open/test/pack.yaml', text: 'id: test\ntitle: Test\nvisibility: open' },
    {
      path: 'packs/open/test/paths/getting-started.yaml',
      text: `
id: getting-started
title: Getting started
summary: The test Path.
lessons: [first, second, third]
`,
    },
    {
      path: 'packs/open/test/lessons/first.yaml',
      text: `
id: first
title: First lesson
kind: skill
summary: The first one.
estimatedMinutes: 5
firmwareTarget: latest
sources: [{ label: Example tutorial, url: 'https://example.com/video' }]
soundPack: { id: factory }
steps:
  - id: a
    kind: self-tick
    title: Step A
    instructions: Do **A**.
    highlight: [shift]
    success: the Shift button lights up.
    troubleshoot: [Nothing lit? Press **Shift** firmly.]
  - id: b
    kind: self-tick
    title: Step B
    instructions: Do B.
    links: [{ label: User guide, url: 'https://example.com/guide' }]
    video: { youtubeId: abcdefghijk, start: 30 }
`,
    },
    {
      path: 'packs/open/test/lessons/second.yaml',
      text: `
id: second
title: Second lesson
kind: skill
summary: The second one.
firmwareTarget: latest
soundPack: { id: factory }
steps:
  - { id: plug-in, kind: detected, title: Plug in, instructions: Plug in USB., expect: { type: device-connected } }
  - { id: extra, kind: self-tick, title: Extra, optional: true, instructions: Optional extra. }
  - id: kit
    kind: applied
    title: Load the kit
    instructions: Load drum kit 1.
    apply: [{ type: cc, channel: 10, controller: 8, value: 0 }]
`,
    },
    {
      path: 'packs/open/test/lessons/third.yaml',
      text: `
id: third
title: Third lesson
kind: skill
summary: Play a drum pad.
firmwareTarget: latest
soundPack: { id: factory }
steps:
  - { id: kick, kind: detected, title: Hit the kick, instructions: Press pad 1., expect: { type: note-on, channel: 10, note: 60 } }
`,
    },
    {
      path: 'packs/open/test/paths/house.yaml',
      text: 'id: house\ntitle: House\nsummary: A genre Path.\nlessons: [house-beat]',
    },
    {
      path: 'packs/open/test/lessons/house-beat.yaml',
      text: `
id: house-beat
title: House beat
kind: skill
genre: house
summary: A genre lesson.
firmwareTarget: latest
soundPack: { id: factory }
steps:
  - { id: a, kind: self-tick, instructions: Tap the pads. }
target:
  bpm: 124
  scale: { name: natural-minor, root: A }
  drums: [{ track: 1, hits: [1, 5, 9, 13] }]
  synths: [{ track: 1, chain: [{ notes: [{ step: 1, pad: 25, gate: 4 }] }] }]
`,
    },
    {
      path: 'packs/open/test/genres/house.yaml',
      text: `
id: house
title: House
summary: Four on the floor.
history: From **Chicago**.
tempo: { min: 120, max: 128 }
swing: A little.
gear: [Drum machine]
signaturePatterns: [{ name: Four on the floor, description: Kick on every beat. }]
referenceTracks: [{ artist: Some Artist, title: Some Track, year: 1988 }]
`,
    },
  ])
  if (errors.length) throw new Error(errors.map(formatLoadError).join('\n'))
  return catalog
}
