/**
 * Schemas for Lesson Pack content (see CONTEXT.md for the terms).
 *
 * These Zod schemas are the single source of truth: the TypeScript types are inferred from them,
 * and the JSON Schemas in `schemas/` (used by editors to autocomplete YAML) are generated from them
 * by `npm run schemas`.
 */
import { z } from 'zod'

export const Id = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be lower-case kebab-case, e.g. "getting-started"')

/** A named Control on the Device, such as `shift`, `pad-17` or `macro-1`. */
export const ControlName = z
  .string()
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a Control name, e.g. "shift" or "pad-17"')

const MidiChannel = z.int().min(1).max(16).describe('MIDI channel, 1–16')
const MidiData = z.int().min(0).max(127)

/** What a Detected Step listens for. Omitted fields match anything. */
export const MidiMatch = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('device-connected'),
  }),
  z.strictObject({
    type: z.literal('note-on'),
    channel: MidiChannel.optional(),
    note: MidiData.optional(),
  }),
  z.strictObject({
    type: z.literal('cc'),
    channel: MidiChannel.optional(),
    controller: MidiData.optional(),
  }),
  z.strictObject({
    type: z.literal('program-change'),
    channel: MidiChannel.optional(),
    program: MidiData.optional(),
  }),
])
export type MidiMatch = z.infer<typeof MidiMatch>

/** A MIDI message an Applied Step sends to the Device. */
export const MidiMessage = z.discriminatedUnion('type', [
  z.strictObject({
    type: z.literal('note-on'),
    channel: MidiChannel,
    note: MidiData,
    velocity: MidiData,
  }),
  z.strictObject({
    type: z.literal('cc'),
    channel: MidiChannel,
    controller: MidiData,
    value: MidiData,
  }),
  z.strictObject({
    type: z.literal('program-change'),
    channel: MidiChannel,
    program: MidiData,
  }),
])
export type MidiMessage = z.infer<typeof MidiMessage>

const Link = z.strictObject({
  label: z.string().min(1),
  url: z.url(),
})

const Video = z.strictObject({
  youtubeId: z.string().regex(/^[A-Za-z0-9_-]{11}$/, 'must be an 11-character YouTube video id'),
  start: z.int().min(0).default(0).describe('Start time in seconds'),
  end: z.int().min(0).optional().describe('End time in seconds'),
})

const stepBase = {
  id: Id,
  title: z.string().min(1).optional(),
  instructions: z.string().min(1).describe('What to do, in our own words. Markdown.'),
  optional: z.boolean().default(false).describe('Optional Steps can be skipped.'),
  highlight: z.array(ControlName).optional().describe('Controls to highlight on the panel view.'),
  links: z.array(Link).optional(),
  video: Video.optional(),
}

export const Step = z.discriminatedUnion('kind', [
  z.strictObject({
    ...stepBase,
    kind: z.literal('self-tick'),
  }),
  z.strictObject({
    ...stepBase,
    kind: z.literal('detected'),
    expect: MidiMatch,
  }),
  z.strictObject({
    ...stepBase,
    kind: z.literal('applied'),
    apply: z.array(MidiMessage).min(1),
  }),
])
export type Step = z.infer<typeof Step>

const SoundPack = z
  .strictObject({
    id: Id.describe('"factory" for the Device\'s factory sounds, otherwise a downloadable pack.'),
    name: z.string().min(1).optional(),
    url: z.url().optional().describe('Where to download the pack.'),
  })
  .superRefine((pack, ctx) => {
    if (pack.id === 'factory') return
    if (!pack.name)
      ctx.addIssue({
        code: 'custom',
        path: ['name'],
        message: 'a downloadable Sound Pack needs a name',
      })
    if (!pack.url)
      ctx.addIssue({
        code: 'custom',
        path: ['url'],
        message: 'a downloadable Sound Pack needs a url',
      })
  })

export const Lesson = z
  .strictObject({
    id: Id,
    title: z.string().min(1),
    kind: z.enum(['skill', 'track-build']),
    status: z
      .enum(['draft', 'ready'])
      .default('draft')
      .describe('"ready" once checked on a real Device.'),
    summary: z.string().min(1),
    genre: Id.optional(),
    estimatedMinutes: z.int().positive().optional(),
    firmwareTarget: z
      .string()
      .min(1)
      .describe('Device firmware the Lesson was checked against, or "latest".'),
    sources: z
      .array(Link)
      .optional()
      .describe(
        'Where the content came from: guides and videos it was based on, credited to the learner.',
      ),
    soundPack: SoundPack,
    skills: z
      .strictObject({
        teaches: z.array(Id).default([]),
        requires: z.array(Id).default([]),
      })
      .default({ teaches: [], requires: [] }),
    steps: z.array(Step).min(1),
  })
  .superRefine((lesson, ctx) => {
    const seen = new Set<string>()
    lesson.steps.forEach((step, i) => {
      if (seen.has(step.id)) {
        ctx.addIssue({
          code: 'custom',
          path: ['steps', i, 'id'],
          message: `duplicate step id "${step.id}"`,
        })
      }
      seen.add(step.id)
    })
  })
export type Lesson = z.infer<typeof Lesson>

export const Path = z.strictObject({
  id: Id,
  title: z.string().min(1),
  summary: z.string().min(1),
  lessons: z.array(Id).min(1).describe('Lesson ids, in order.'),
  order: z.int().optional().describe('Where the Path appears on the home page; lower comes first.'),
})
export type Path = z.infer<typeof Path>

export const GenreCard = z.strictObject({
  id: Id,
  title: z.string().min(1),
  summary: z.string().min(1),
  history: z.string().min(1),
  tempo: z.strictObject({
    min: z.number().min(20).max(300),
    max: z.number().min(20).max(300),
  }),
  swing: z.string().optional(),
  gear: z.array(z.string().min(1)),
  signaturePatterns: z.array(
    z.strictObject({ name: z.string().min(1), description: z.string().min(1) }),
  ),
  referenceTracks: z.array(
    z.strictObject({
      artist: z.string().min(1),
      title: z.string().min(1),
      year: z.int().optional(),
      url: z.url().optional(),
    }),
  ),
})
export type GenreCard = z.infer<typeof GenreCard>

export const PackManifest = z.strictObject({
  id: Id,
  title: z.string().min(1),
  visibility: z.enum(['open', 'private']),
  description: z.string().optional(),
})
export type PackManifest = z.infer<typeof PackManifest>
