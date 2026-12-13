/**
 * Schemas for Lesson Pack content (see CONTEXT.md for the terms).
 *
 * These Zod schemas are the single source of truth: the TypeScript types are inferred from them,
 * and the JSON Schemas in `schemas/` (used by editors to autocomplete YAML) are generated from them
 * by `npm run schemas`.
 */
import { z } from 'zod'
import { ROOTS, SCALES } from './target.ts'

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

const Screenshot = z.strictObject({
  src: z
    .string()
    .regex(/^media\/screens\/[\w-]+\.(jpg|png|webp)$/, 'an image under public/media/screens/')
    .describe('Path under public/.'),
  alt: z.string().min(1).describe('What the picture shows, for someone who cannot see it.'),
  caption: z.string().min(1).optional(),
})

const stepBase = {
  id: Id,
  title: z.string().min(1).optional(),
  instructions: z.string().min(1).describe('What to do, in our own words. Markdown.'),
  optional: z.boolean().default(false).describe('Optional Steps can be skipped.'),
  success: z
    .string()
    .min(1)
    .optional()
    .describe(
      'How the learner can tell the Step worked, finishing "You\'ll know it\'s right when…".',
    ),
  troubleshoot: z
    .array(z.string().min(1))
    .optional()
    .describe('Common slips and how to recover, shown under "Not working?". Markdown.'),
  highlight: z.array(ControlName).optional().describe('Controls to highlight on the panel view.'),
  screenshots: z
    .array(Screenshot)
    .optional()
    .describe('Pictures of what the learner should see, shown beside the instructions.'),
  hear: z
    .array(z.string().regex(/^(drum-[1-4]|synth-[12])(\/[1-9])?(@\d+-\d+)?$/))
    .optional()
    .describe(
      'What "Hear this step’s part" plays, from the target: a track, "synth-1/2" for its second pattern, "synth-1@9-16" for some steps. Guessed from highlighted tracks if left out; [] for nothing.',
    ),
  suggestPacks: z
    .boolean()
    .optional()
    .describe('Show "Getting the sound": Sound Packs that suit the Lesson\'s genre.'),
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

const StepNumber = z.int().min(1).max(32)
const PatternLength = z.union([z.literal(16), z.literal(32)]).default(16)

/** The finished parts of a Lesson, so the app can play them (see target.ts). */
export const Target = z
  .strictObject({
    bpm: z.int().min(40).max(240),
    scale: z
      .strictObject({
        name: z.enum(Object.keys(SCALES) as [keyof typeof SCALES, ...(keyof typeof SCALES)[]]),
        root: z.enum(ROOTS),
      })
      .optional()
      .describe('Needed when there are synth parts: their pads are in this scale and key.'),
    drums: z
      .array(
        z.strictObject({
          track: z.int().min(1).max(4),
          sample: z.int().min(0).max(63).optional(),
          length: PatternLength,
          hits: z.array(
            z.union([
              StepNumber,
              z.strictObject({ step: StepNumber, velocity: MidiData.optional() }),
            ]),
          ),
        }),
      )
      .default([]),
    synths: z
      .array(
        z.strictObject({
          track: z.union([z.literal(1), z.literal(2)]),
          octave: z
            .int()
            .min(-4)
            .max(4)
            .default(0)
            .describe('Keyboard octave: -1 after pressing down once.'),
          chain: z
            .array(
              z.strictObject({
                length: PatternLength,
                notes: z.array(
                  z.strictObject({
                    step: StepNumber,
                    pad: z.int().min(17).max(32).describe('Keyboard pad, as in the instructions.'),
                    gate: z
                      .number()
                      .min(1 / 6)
                      .max(16)
                      .default(1)
                      .describe('Length in steps.'),
                    velocity: MidiData.optional(),
                  }),
                ),
              }),
            )
            .min(1)
            .describe('Patterns played one after another, as when chained.'),
        }),
      )
      .default([]),
  })
  .superRefine((t, ctx) => {
    if (t.synths.length && !t.scale) {
      ctx.addIssue({ code: 'custom', path: ['scale'], message: 'synth parts need a scale and key' })
    }
    t.drums.forEach((d, i) =>
      d.hits.forEach((h, j) => {
        const step = typeof h === 'number' ? h : h.step
        if (step > d.length) {
          ctx.addIssue({
            code: 'custom',
            path: ['drums', i, 'hits', j],
            message: `step ${step} is beyond the pattern's ${d.length} steps`,
          })
        }
      }),
    )
    t.synths.forEach((s, i) =>
      s.chain.forEach((p, j) =>
        p.notes.forEach((n, k) => {
          if (n.step > p.length) {
            ctx.addIssue({
              code: 'custom',
              path: ['synths', i, 'chain', j, 'notes', k, 'step'],
              message: `step ${n.step} is beyond the pattern's ${p.length} steps`,
            })
          }
        }),
      ),
    )
  })
export type Target = z.infer<typeof Target>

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
    target: Target.optional().describe('The finished parts, so the app can play them.'),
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
