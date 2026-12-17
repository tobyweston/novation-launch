// Generates the private 80s classics track builds (packs/private/80s-classics/lessons).
// Run: node scripts/generate-80s-classics.mjs "$PWD", then npx prettier --write packs/private
// Private Pack content: remove this script with the pack before any public release (ADR 0005).
import { createRequire } from 'node:module'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'

const repo = process.argv[2]
const require = createRequire(join(repo, 'package.json'))
const { Document, visit } = require('yaml')

// ---- helpers -------------------------------------------------------------

/** "pads 1, 5, 9 and 13" */
const list = (xs) =>
  xs.length === 1 ? `pad ${xs[0]}` : `pads ${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`

/** Note entries [step, pad, name] -> markdown lines, split into Step Page 1 and 2. */
function entries(notes) {
  const page1 = notes.filter(([s]) => s <= 16)
  const page2 = notes.filter(([s]) => s > 16)
  const line = ([s, p, n]) =>
    `- hold **step pad ${s > 16 ? s - 16 : s}**, press **pad ${p}** (${n})`
  const out = []
  if (page1.length) {
    if (page2.length) out.push('**Steps 1–16** (Step Page blue):', '')
    out.push(...page1.map(line))
  }
  if (page2.length) {
    out.push('', '**Steps 17–32**: press **Step Page** so it lights orange, then:', '')
    out.push(...page2.map(line))
    out.push('', 'Press **Step Page** again to go back to steps 1–16.')
  }
  return out.join('\n')
}

/** Eighth notes on odd steps from `from` to `to`, all the same pad. */
const eighths = (from, to, pad, name) => {
  const out = []
  for (let s = from; s <= to; s += 2) out.push([s, pad, name])
  return out
}

/** Target notes from [step, pad, name] entries. */
const notes = (entries, gate) =>
  entries.map(([step, pad]) => ({ step, pad, ...(gate ? { gate } : {}) }))
/** A chord held for a whole 32-step pattern: on steps 1 and 17, 16 steps each. */
const heldChord = (pads) => [1, 17].flatMap((step) => pads.map((pad) => ({ step, pad, gate: 16 })))
const BACKBEAT = [
  { track: 1, sample: 0, hits: [1, 9] },
  { track: 2, sample: 2, hits: [5, 13] },
  { track: 3, sample: 4, hits: [1, 3, 5, 7, 9, 11, 13, 15] },
]

const highlightSteps = (notes) => [...new Set(notes.map(([s]) => `pad-${s > 16 ? s - 16 : s}`))]

const step = (id, title, instructions, extra = {}) => ({
  id,
  title,
  kind: 'self-tick',
  ...extra,
  instructions,
})

const GUIDE = {
  label: 'Circuit Tracks user guide (Novation)',
  url: 'https://userguides.novationmusic.com/hc/en-gb/articles/25494476232594-Introduction-to-the-Circuit-Tracks',
}

const common = {
  newProject: step(
    'new-project',
    'Start a new Project',
    'Press **Projects** and choose an empty (dim blue) pad.',
    {
      highlight: ['projects'],
    },
  ),
  save: (what) => step('save', 'Save it', `Press **Save** twice. ${what}`, { highlight: ['save'] }),
}

function setup({ bpm, scalePad, scaleName, keyPad, keyName }) {
  return step(
    'tempo-and-key',
    'Set the tempo and key',
    `Press **Tempo/Swing** and set **Macro 1** to **${bpm} BPM** (swing at 50).

Then press **Synth 1**, **Scales**, and choose **${scaleName}** (**pad ${scalePad}**) in the key of **${keyName}** (**pad ${keyPad}**). A scale is a set of notes that sound right together. This sets it for both synths, so every note on the keyboard pads will fit the song.`,
    { highlight: ['tempo-swing', 'macro-1', 'scales', `pad-${scalePad}`, `pad-${keyPad}`] },
  )
}

function lesson({ id, title, summary, minutes, sources, teaches, requires, steps, target }) {
  return {
    id,
    title,
    kind: 'track-build',
    status: 'draft',
    genre: 'synth-pop-80s',
    summary,
    estimatedMinutes: minutes,
    firmwareTarget: 'latest',
    sources: [GUIDE, ...sources],
    soundPack: { id: 'factory' },
    skills: { teaches, requires },
    steps,
    ...(target ? { target } : {}),
  }
}

/** Which parts the app plays back at each step, by lesson and step id. */
const HEAR = {
  'blue-monday': {
    sounds: [],
    'snare-hats': ['drum-2', 'drum-3'],
    'stutter-kick': ['drum-1'],
    'bass-1': ['synth-1/1'],
    'bass-2': ['synth-1/2'],
    chain: ['synth-1'],
    hook: ['synth-2'],
    gate: ['synth-2'],
  },
  'sweet-dreams': {
    drums: ['drum-1', 'drum-2', 'drum-3'],
    bass: ['synth-1'],
    riff: ['synth-2'],
    movement: [],
    build: [],
  },
  'tainted-love': {
    drums: ['drum-1', 'drum-2', 'drum-3'],
    chords: ['synth-2'],
    bass: ['synth-1'],
    chain: ['synth-1', 'synth-2'],
    bink: [],
  },
  cars: {
    drums: ['drum-1', 'drum-2', 'drum-3'],
    riff: ['synth-1/1'],
    'riff-2': ['synth-1/2'],
    'riff-3': ['synth-1/3'],
    strings: ['synth-2'],
    chain: ['synth-1', 'synth-2'],
  },
  'only-you': {
    drums: ['drum-1', 'drum-2', 'drum-3'],
    'arp-1': ['synth-1/1'],
    'arp-2': ['synth-1/2'],
    'arp-3': ['synth-1/3'],
    'arp-4': ['synth-1/4'],
    'chain-arp': ['synth-1'],
    'melody-1': ['synth-2/1'],
    'melody-2': ['synth-2/2'],
    'melody-3': ['synth-2/3'],
    'chain-melody': ['synth-2'],
    gate: [],
  },
}

const header = () =>
  `# yaml-language-server: $schema=../../../../schemas/lesson.schema.json\n# Private Pack: recreates a copyrighted song for personal learning. Remove before any public release (ADR 0005).\n`

function write(l) {
  const file = join(repo, 'packs/private/80s-classics/lessons', `${l.id}.yaml`)
  const steps = l.steps.map(({ id, ...rest }) => {
    const hear = HEAR[l.id]?.[id]
    return hear ? { id, hear, ...rest } : { id, ...rest }
  })
  const doc = new Document({ ...l, steps })
  visit(doc, {
    Pair(_, pair) {
      if (pair.key.value !== 'hear') return
      pair.value.flow = true
      for (const item of pair.value.items) item.type = 'QUOTE_SINGLE'
    },
  })
  writeFileSync(file, header() + doc.toString({ lineWidth: 0, flowCollectionPadding: false }))
  console.log('wrote', file)
}

const approx = (what) =>
  `> **Not from the record:** ${what} We couldn't find out how it goes, so this is a simple version. If you know the original, change it until it sounds right to you.`

// ---- Blue Monday -----------------------------------------------------------
{
  // D Dorian keyboard: bottom row 25 D, 26 E, 27 F, 28 G, 29 A, 30 B, 31 C, 32 D'; upper row 17 D' … 19 F', 20 G'.
  const F = 19,
    G = 20,
    C = 31,
    D = 32
  const bass1 = [...eighths(1, 7, F, 'F'), ...eighths(9, 15, C, 'C'), ...eighths(17, 31, D, 'D')]
  const hook = [
    [1, F, 'F'],
    [3, F, 'F'],
    [5, F, 'F'],
    [7, G, 'G'],
    [9, C, 'C'],
    [15, D, 'D'],
    [17, D, 'D'],
    [21, D, 'D'],
    [23, D, 'D'],
    [27, D, 'D'],
    [29, D, 'D'],
  ]
  write(
    lesson({
      id: 'blue-monday',
      title: 'Blue Monday (New Order, 1983)',
      summary:
        'Build the drums, bassline and four-note tune, and learn to join patterns together into something longer',
      minutes: 45,
      sources: [
        {
          label: 'Blue Monday (Hooktheory TheoryTab)',
          url: 'https://www.hooktheory.com/theorytab/view/new-order/blue-monday',
        },
        {
          label: 'Blue Monday lesson (The Beat Brick)',
          url: 'https://www.makebeatsanywhere.com/learn/blue-monday',
        },
        {
          label: 'Blue Monday (Wikipedia)',
          url: 'https://en.wikipedia.org/wiki/Blue_Monday_(New_Order_song)',
        },
      ],
      teaches: ['step-page', 'duplicate-patterns', 'pattern-chaining'],
      target: {
        bpm: 130,
        scale: { name: 'dorian', root: 'D' },
        drums: [
          {
            track: 1,
            sample: 0,
            length: 32,
            hits: [1, 5, 9, 10, 11, 12, 13, 14, 15, 16, 17, 21, 25, 29],
          },
          { track: 2, sample: 2, hits: [5, 13] },
          { track: 3, sample: 4, hits: [3, 4, 7, 8, 11, 12, 15, 16] },
        ],
        synths: [
          {
            track: 1,
            octave: -1,
            chain: [
              { length: 32, notes: notes(bass1) },
              {
                length: 32,
                notes: notes(bass1.map(([st, p, n]) => (p === F ? [st, G, 'G'] : [st, p, n]))),
              },
            ],
          },
          { track: 2, chain: [{ length: 32, notes: notes(hook, 2) }] },
        ],
      },
      requires: ['drum-steps', 'synth-notes', 'scales'],
      steps: [
        step(
          'about',
          'About the track',
          `"Blue Monday" was programmed into machines instead of being played by hand. The drums are an **Oberheim DMX** drum machine, and the bassline is a **Moog Source** synth run by a sequencer Bernard Sumner built himself. It repeats every four bars: **F – C – D**, then **G – C – D**.

A pattern is normally 16 steps, which is one bar. In this lesson you'll make patterns **32 steps** long (two bars) and **chain** two of them, so that one plays after the other. That's how you make anything longer on the Circuit Tracks.

Sources differ slightly on the tempo (125–132 BPM), so we use 130.`,
        ),
        common.newProject,
        setup({ bpm: 130, scalePad: 19, scaleName: 'Dorian', keyPad: 10, keyName: 'D' }),
        step(
          'sounds',
          'Choose your sounds',
          `- **Drum 1**: a punchy kick · **Drum 2**: a snare · **Drum 3**: a closed hi-hat
- **Synth 1** (Preset): a fat, buzzy bass
- **Synth 2** (Preset): a bright, simple lead

The record also has some choir and orchestra sounds. You can leave those out for now.`,
          { highlight: ['drum-1', 'drum-2', 'drum-3', 'synth-1', 'synth-2', 'preset'] },
        ),
        step(
          'snare-hats',
          'Add the snare and hi-hats',
          `- **Drum 2** (snare): ${list([5, 13])}
- **Drum 3** (closed hat): ${list([3, 4, 7, 8, 11, 12, 15, 16])}, two quick hits between each beat

These stay one bar long (16 steps) and just repeat under the longer parts.`,
          { highlight: ['drum-2', 'drum-3'] },
        ),
        step(
          'stutter-kick',
          'Add the kick',
          `The kick (the bass drum) is the famous bit: a steady beat, then a burst of very fast hits. Press **Drum 1**, then press **Step Page** once: the pattern is now **32 steps** (two bars) and the button lights blue for steps 1–16.

- **Steps 1–16**: ${list([1, 5, 9, 10, 11, 12, 13, 14, 15, 16])}
- Press **Step Page** (orange, steps 17–32): ${list([1, 5, 9, 13])}

Press **Play**. You'll hear a kick on every beat, and a machine-gun roll at the end of every other bar.`,
          { highlight: ['drum-1', 'step-page', 'pad-9', 'pad-16'] },
        ),
        step(
          'bass-1',
          'Add the first half of the bassline',
          `Press **Synth 1**, then **Note**, and press **down** once so the keyboard plays lower notes. Press **Step Page** to make this pattern 32 steps too.

The bass plays on every other step: F then C in the first bar, and D for the whole second bar.

${entries(bass1)}`,
          { highlight: ['synth-1', 'down', 'step-page', `pad-${F}`, `pad-${C}`, `pad-${D}`] },
        ),
        step(
          'bass-2',
          'Copy it for the second half',
          `The second half of the bassline is the same, except that it starts on **G** instead of F. You can copy what you've done instead of putting it all in again.

Press **Patterns**. Each column is a track (Synth 1 is the first column) and each row is a pattern. Hold **Duplicate**, press **pad 1** (Synth 1, pattern 1), then press **pad 9** (pattern 2). Press **pad 9** to select the copy and go back to **Note**.

Now change the four F notes to G. For each of **step pads 1, 3, 5 and 7**: hold the step, press **pad ${F}** to remove the F, then press **pad ${G}** to add a G.`,
          { highlight: ['patterns', 'duplicate', 'pad-1', 'pad-9', `pad-${F}`, `pad-${G}`] },
        ),
        step(
          'chain',
          'Join the two halves together',
          `In **Patterns**, hold **pad 1** and press **pad 9**. Both pads light up. Synth 1 now plays pattern 1 and then pattern 2, over and over, which gives you the whole four-bar bassline: F C | D | G C | D.

The other tracks keep repeating their own patterns underneath.`,
          { highlight: ['patterns', 'pad-1', 'pad-9'] },
        ),
        step(
          'hook',
          'Add the tune',
          `Press **Synth 2**, then **Note**, and **Step Page** for 32 steps. Leave the keyboard where it is, without going lower. The tune only uses four notes, **F, G, C and D**:

${entries(hook)}`,
          {
            highlight: [
              'synth-2',
              ...highlightSteps(hook),
              `pad-${F}`,
              `pad-${G}`,
              `pad-${C}`,
              `pad-${D}`,
            ],
          },
        ),
        step(
          'gate',
          'Make the notes longer',
          `Each note in the tune should last two steps. How long a note lasts is called its **gate**. Press **Gate**, then select each step that has a note on it and press **pad 18** (the second pad of the fader).`,
          { optional: true, highlight: ['gate', 'pad-18'] },
        ),
        step(
          'build',
          'Build it up like the record',
          `The record starts small and adds one part at a time. Press **Mixer**, mute everything except **Drum 1**, press **Play**, and unmute the parts one by one: kick, then hats and snare, then bass, then the hook.`,
          { optional: true, highlight: ['mixer'] },
        ),
        common.save(
          "That's four bars of Blue Monday, and you can use the same copying and chaining on your own tracks.",
        ),
      ],
    }),
  )
}

// ---- Sweet Dreams ----------------------------------------------------------
{
  // C natural minor: 25 C, 26 D, 27 Eb, 28 F, 29 G, 30 Ab, 31 Bb, 32 C'.
  const C = 25,
    Eb = 27,
    G = 29,
    Ab = 30,
    Chi = 32
  const riff = [
    [1, C, 'C'],
    [3, C, 'C'],
    [5, C, 'C'],
    [7, C, 'C'],
    [9, Eb, 'E♭'],
    [11, Eb, 'E♭'],
    [13, C, 'C'],
    [15, C, 'C'],
    [17, Ab, 'A♭'],
    [19, Ab, 'A♭'],
    [21, Ab, 'A♭'],
    [23, Chi, 'high C'],
    [25, G, 'G'],
    [27, G, 'G'],
    [29, G, 'G'],
    [31, Chi, 'high C'],
  ]
  const bass = [...eighths(1, 15, C, 'C'), ...eighths(17, 23, Ab, 'A♭'), ...eighths(25, 31, G, 'G')]
  write(
    lesson({
      id: 'sweet-dreams',
      title: 'Sweet Dreams (Are Made of This) (Eurythmics, 1983)',
      summary: 'Build the famous synth riff, with drums and a simple bassline under it',
      minutes: 35,
      sources: [
        {
          label: 'Sweet Dreams (Hooktheory TheoryTab)',
          url: 'https://www.hooktheory.com/theorytab/view/eurythmics/sweet-dreams---are-made-of-this',
        },
        {
          label: "Get the sound of Eurythmics' Sweet Dreams (MusicRadar)",
          url: 'https://www.musicradar.com/tuition/tech/get-the-sound-of-eurythmics-sweet-dreams-565782',
        },
        {
          label: 'Sweet Dreams (Wikipedia)',
          url: 'https://en.wikipedia.org/wiki/Sweet_Dreams_(Are_Made_of_This)',
        },
      ],
      teaches: ['riff-programming'],
      target: {
        bpm: 126,
        scale: { name: 'natural-minor', root: 'C' },
        drums: BACKBEAT,
        synths: [
          { track: 1, octave: -1, chain: [{ length: 32, notes: notes(bass) }] },
          { track: 2, chain: [{ length: 32, notes: notes(riff) }] },
        ],
      },
      requires: ['pattern-chaining', 'gate'],
      steps: [
        step(
          'about',
          'About the track',
          `Dave Stewart programmed the beat and riff in a tiny studio, and Annie Lennox played along on another synth. Those two synths playing off each other became the song.

Almost all of it is the same **two bars** going round: **C minor** for a bar, then **A♭** and **G** for half a bar each, at about 126 BPM.

On the record there are two riffs, one in each speaker. Here **Synth 1** plays the bass and **Synth 2** the main riff.`,
        ),
        common.newProject,
        setup({ bpm: 126, scalePad: 17, scaleName: 'Natural Minor', keyPad: 9, keyName: 'C' }),
        step(
          'drums',
          'Add the drums',
          `Pick a kick, a snare or clap and a closed hat, then:

- **Drum 1** (kick): ${list([1, 9])}
- **Drum 2** (snare/clap): ${list([5, 13])}
- **Drum 3** (closed hat): ${list([1, 3, 5, 7, 9, 11, 13, 15])}

${approx('the exact drum part.')}`,
          { highlight: ['drum-1', 'drum-2', 'drum-3'] },
        ),
        step(
          'bass',
          'Add the bassline',
          `Press **Synth 1**, choose a bass sound, called a Patch (**Preset**), go back to **Note**, press **down** once, and press **Step Page** for 32 steps. The bass plays the main note of each chord, on every other step:

${entries(bass)}

> **Simplified:** the real bassline does more than this. MusicRadar's tutorial gives its notes (C, A♭, G and B♭) but not its rhythm, so work it out by ear if you want the exact part.`,
          { highlight: ['synth-1', 'down', 'step-page', `pad-${C}`, `pad-${Ab}`, `pad-${G}`] },
        ),
        step(
          'riff',
          'Add the riff',
          `Press **Synth 2**, choose a bright, buzzy Patch (look for one with pulse or saw in the name), go back to **Note** and press **Step Page** for 32 steps. The riff is sixteen notes over the two bars, one on every other step: **C C C C, E♭ E♭, C C** over C minor, then **A♭ A♭ A♭, C** and **G G G, C**.

${entries(riff)}

Our source names the notes but doesn't say which C is the high one. We use the higher C after the A♭s and Gs; try **pad 25** instead if it sounds wrong to you.`,
          { highlight: ['synth-2', 'step-page', ...highlightSteps(riff)] },
        ),
        step(
          'movement',
          'Make the riff change as it plays',
          `On the record the riff slowly gets fatter and thinner as it goes. While it plays, slowly turn a few **Macros** on Synth 2 and see if you can find something similar.`,
          {
            optional: true,
            highlight: [
              'macro-1',
              'macro-2',
              'macro-3',
              'macro-4',
              'macro-5',
              'macro-6',
              'macro-7',
              'macro-8',
            ],
          },
        ),
        step(
          'build',
          'Play the intro',
          `Press **Mixer**, mute **Synth 2**, and play, so you hear the drums and bass on their own. Unmute Synth 2 after a few goes round to bring the riff in.`,
          { optional: true, highlight: ['mixer'] },
        ),
        common.save("That's Sweet Dreams."),
      ],
    }),
  )
}

// ---- Tainted Love ------------------------------------------------------------
{
  // G natural minor: 25 G, 26 A, 27 Bb, 28 C, 29 D, 30 Eb, 31 F, 32 G'; upper 17 G', 18 A', 19 Bb', 20 C'.
  const chords = [
    { name: 'G (power chord)', pads: [25, 29, 32], notes: 'G, D, G', bass: [25, 'G'] },
    { name: 'B♭ major', pads: [27, 29, 31], notes: 'B♭, D, F', bass: [27, 'B♭'] },
    { name: 'E♭ major', pads: [30, 32, 19], notes: 'E♭, G, B♭', bass: [30, 'E♭'] },
    { name: 'C minor', pads: [28, 30, 32], notes: 'C, E♭, G', bass: [28, 'C'] },
    { name: 'Csus2', pads: [28, 29, 32], notes: 'C, D, G', bass: [28, 'C'] },
  ]
  const patternPad = (track, n) =>
    n <= 4 ? `pad ${(n - 1) * 8 + track}` : `pad ${(n - 5) * 8 + track} on page 2`
  const chordList = chords
    .map(
      (c, i) =>
        `${i + 1}. **${c.name}**: hold **step pad 1**, press **${list(c.pads).replace('pads', 'pads')}** (${c.notes})`,
    )
    .join('\n')
  const bassList = chords
    .map((c, i) => `${i + 1}. **${c.bass[1]}**: **pad ${c.bass[0]}** on step pads 1, 3, 5 … 15`)
    .join('\n')
  write(
    lesson({
      id: 'tainted-love',
      title: 'Tainted Love (Soft Cell, 1981)',
      summary: 'Build the chorus, with its chords, bassline and the famous "bink bink"',
      minutes: 45,
      sources: [
        {
          label: 'Tainted Love (Hooktheory TheoryTab)',
          url: 'https://www.hooktheory.com/theorytab/view/soft-cell/tainted-love',
        },
        {
          label: 'The 40 greatest synth sounds: Tainted Love (MusicRadar)',
          url: 'https://www.musicradar.com/news/the-40-greatest-synth-sounds-of-all-time-no-26-soft-cell-tainted-love',
        },
        { label: 'Tainted Love (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Tainted_Love' },
      ],
      teaches: ['long-chains', 'power-chords'],
      target: {
        bpm: 145,
        scale: { name: 'natural-minor', root: 'G' },
        drums: BACKBEAT,
        synths: [
          {
            track: 1,
            octave: -1,
            chain: chords.map((c) => ({
              length: 32,
              notes: notes(eighths(1, 31, c.bass[0], c.bass[1])),
            })),
          },
          { track: 2, chain: chords.map((c) => ({ length: 32, notes: heldChord(c.pads) })) },
        ],
      },
      requires: ['pattern-chaining', 'chords', 'gate'],
      steps: [
        step(
          'about',
          'About the track',
          `Soft Cell turned Gloria Jones's 1964 soul song into a synth-pop hit. They used a **Roland CR-78** drum machine, a battered **Korg Synthe-Bass** and a **Synclavier** for the lead. The "bink bink" is a **Synare** electronic drum with a short echo on it. Their version is in **G minor** at about **145 BPM**.

In this lesson you'll build the **chorus**. It has five chords that last two bars each, so you'll make five patterns and chain them together.`,
        ),
        common.newProject,
        setup({ bpm: 145, scalePad: 17, scaleName: 'Natural Minor', keyPad: 13, keyName: 'G' }),
        step(
          'drums',
          'A drum machine beat',
          `- **Drum 1** (kick): ${list([1, 9])}
- **Drum 2** (snare): ${list([5, 13])}
- **Drum 3** (closed hat): ${list([1, 3, 5, 7, 9, 11, 13, 15])}

${approx('the CR-78 part.')}`,
          { highlight: ['drum-1', 'drum-2', 'drum-3'] },
        ),
        step(
          'power-chord',
          'About the first chord',
          `The chorus starts on **G major**, but G major's middle note (B) isn't in G minor, so it isn't on the keyboard. So you'll play **G and D** with the G above, and leave the middle note out. That's called a **power chord**, and it fits whether the song is major or minor.`,
        ),
        step(
          'chords',
          'Add the chords',
          `A chord is a few notes played at the same time. Press **Synth 2** and choose a soft, long sound (look for pad or strings in the name). For each chord below:

- in **Patterns**, press the pattern's pad in the **Synth 2 column** (patterns 1–4 are ${patternPad(2, 1)}, ${patternPad(2, 2)}, ${patternPad(2, 3)} and ${patternPad(2, 4)}; pattern 5 is ${patternPad(2, 5)}, reached with the arrow buttons)
- go to **Note** and enter the chord on step 1
- in **Gate**, select step 1 and press **pad 32** so it lasts all 16 steps
- hold **Duplicate** and press **Step Page**: the pattern becomes 32 steps with the chord again on step 17

${chordList}`,
          { highlight: ['synth-2', 'patterns', 'gate', 'duplicate', 'step-page', 'pad-32'] },
        ),
        step(
          'bass',
          'Add the bassline',
          `Press **Synth 1**, choose a bass Patch and press **down** once. Make five patterns the same way, in the **Synth 1 column**. Each one plays the main note of its chord on every other step. Then use **Duplicate** + **Step Page** to fill the second bar:

${bassList}`,
          { highlight: ['synth-1', 'down', 'patterns', 'duplicate', 'step-page'] },
        ),
        step(
          'chain',
          'Join the five patterns together',
          `In **Patterns**, chain patterns 1 to 5 on both synths: hold pattern 1's pad, use the arrow button to move to page 2, and press pattern 5's pad. Do it for the **Synth 1** column and the **Synth 2** column. Press **Play** and you'll hear the whole chorus, ten bars long.`,
          { highlight: ['patterns', 'up', 'down', 'pad-1', 'pad-2'] },
        ),
        step(
          'bink',
          'The "bink bink"',
          `On the record this is an electronic drum with a short, metallic echo (a **delay**). Try a pitched sound from the end of a kit (pads 29–32) on **Drum 4**, short and bright, as two quick hits at the start of the loop, and add a little **delay** in **FX**.

${approx('the exact rhythm and sound of the bleep.')}`,
          { optional: true, highlight: ['drum-4', 'fx'] },
        ),
        common.save("That's the chorus of Tainted Love."),
      ],
    }),
  )
}

// ---- Cars --------------------------------------------------------------------
{
  // A Mixolydian, keyboard dropped an octave so A sits on pad 32:
  // 30 F#, 31 G, 32 A, upper row 17 A, 18 B, 19 C#, 20 D.
  const D = 20,
    Cs = 19,
    G = 31,
    A = 32,
    Fs = 30,
    B = 18
  const riffBar = (offset) => [
    [1 + offset, D, 'D'],
    [3 + offset, Cs, 'C♯'],
    [5 + offset, G, 'G'],
    [7 + offset, A, 'A'],
    [11 + offset, A, 'A'],
    [13 + offset, A, 'A'],
  ]
  const p1 = [...riffBar(0), ...riffBar(16)]
  const p3 = [
    [1, G, 'G'],
    [5, B, 'B'],
    [7, G, 'G'],
    [15, Fs, 'F♯'],
    [17, G, 'G'],
    [21, B, 'B'],
    [23, G, 'G'],
  ]
  write(
    lesson({
      id: 'cars',
      title: 'Cars (Gary Numan, 1979)',
      summary: 'Build the riff the whole song grew from, and put long string chords over it',
      minutes: 35,
      sources: [
        {
          label: 'Cars (Hooktheory TheoryTab)',
          url: 'https://www.hooktheory.com/theorytab/view/gary-numan/cars',
        },
        { label: 'Cars (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Cars_(song)' },
      ],
      teaches: ['riff-patterns'],
      target: {
        bpm: 126,
        scale: { name: 'mixolydian', root: 'A' },
        drums: BACKBEAT,
        synths: [
          {
            track: 1,
            octave: -1,
            chain: [
              { length: 32, notes: notes(p1) },
              { length: 32, notes: notes([...p1, [31, Fs, 'F♯']]) },
              { length: 32, notes: notes(p3) },
            ],
          },
          {
            track: 2,
            chain: [
              { length: 32, notes: heldChord([25, 27, 29]) },
              { length: 32, notes: heldChord([25, 27, 29]) },
              { length: 32, notes: heldChord([31, 18, 20]) },
            ],
          },
        ],
      },
      requires: ['pattern-chaining', 'chords', 'gate'],
      steps: [
        step(
          'about',
          'About the track',
          `Gary Numan wrote "Cars" in half an hour, starting from a **riff** (a short tune that repeats) on a bass guitar he'd just bought. On the record a **Minimoog** synth plays the riff with the bass and a **Polymoog** plays cold string chords over the top. It reached number one in 1979.

The riff sits on **A** for four bars, then moves to **G** for two. We're following a transcription of the intro, in **A Mixolydian** at about 126 BPM. We've left out the instrumental tune, because the transcription we found for it is in a different key.`,
        ),
        common.newProject,
        setup({ bpm: 126, scalePad: 21, scaleName: 'Mixolydian', keyPad: 14, keyName: 'A' }),
        step(
          'drums',
          'Add the drums',
          `- **Drum 1** (kick): ${list([1, 9])}
- **Drum 2** (snare): ${list([5, 13])}
- **Drum 3** (closed hat): ${list([1, 3, 5, 7, 9, 11, 13, 15])}

${approx("the drummer's part (it was a live rhythm section).")}`,
          { highlight: ['drum-1', 'drum-2', 'drum-3'] },
        ),
        step(
          'riff',
          'Add the riff',
          `Press **Synth 1**, choose a fat bass Patch, go to **Note**, and press **down** once so **A is on pad 32**. Press **Step Page** for 32 steps. The riff is one bar, played twice:

${entries(p1)}`,
          {
            highlight: [
              'synth-1',
              'down',
              'step-page',
              `pad-${D}`,
              `pad-${Cs}`,
              `pad-${G}`,
              `pad-${A}`,
            ],
          },
        ),
        step(
          'riff-2',
          'Add an extra note the second time',
          `In **Patterns**, hold **Duplicate**, press **pad 1** then **pad 9** to copy the riff to pattern 2. Select **pad 9**, go to **Note**, press **Step Page** (orange), and add one note: hold **step pad 15**, press **pad ${Fs}** (F♯). That note leads you into the change of chord.`,
          { highlight: ['patterns', 'duplicate', 'pad-1', 'pad-9', 'pad-15', `pad-${Fs}`] },
        ),
        step(
          'riff-3',
          'Add the riff over G',
          `In **Patterns**, press **pad 17** (Synth 1, pattern 3), go to **Note**, press **Step Page** for 32 steps:

${entries(p3)}`,
          { highlight: ['patterns', 'pad-17', ...highlightSteps(p3)] },
        ),
        step(
          'strings',
          'Add the strings',
          `Press **Synth 2** and choose a cold, long sound (look for strings or pad in the name). Make three patterns in the **Synth 2 column** (pads 2, 10 and 18):

1. **A major** (pads 25, 27, 29): hold step 1 and press them, set **Gate** to 16 (**pad 32**), then **Duplicate** + **Step Page**
2. copy pattern 1 to pattern 2 (**Duplicate**, pad 2, pad 10)
3. **G major** (pads 31, 18, 20) the same way as pattern 1`,
          { highlight: ['synth-2', 'gate', 'duplicate', 'step-page'] },
        ),
        step(
          'chain',
          'Join it all together',
          `In **Patterns**, hold **pad 1** and press **pad 17** to chain Synth 1's patterns 1–3, then hold **pad 2** and press **pad 18** for Synth 2. Press **Play** and you'll hear four bars on A, then two on G, round and round.`,
          { highlight: ['patterns', 'pad-1', 'pad-17', 'pad-2', 'pad-18'] },
        ),
        common.save("That's Cars."),
      ],
    }),
  )
}

// ---- Only You ----------------------------------------------------------------
{
  // A major: 25 A, 26 B, 27 C#, 28 D, 29 E, 30 F#, 31 G#, 32 A'; upper 17 A', 18 B', 20 D', 21 E'.
  // Root, root an octave up, fifth, third: the shape of the intro figure in the guitar tab.
  const arps = {
    D: [
      [28, 'D'],
      [20, 'high D'],
      [32, 'A'],
      [30, 'F♯'],
    ],
    E: [
      [29, 'E'],
      [21, 'high E'],
      [18, 'B'],
      [31, 'G♯'],
    ],
    A: [
      [25, 'A'],
      [32, 'high A'],
      [29, 'E'],
      [27, 'C♯'],
    ],
  }
  const arpBar = (chord, offset) => {
    const notes = []
    for (let i = 0; i < 8; i++) {
      const [pad, name] = arps[chord][i % 4]
      notes.push([offset + 1 + i * 2, pad, name])
    }
    return notes
  }
  const bars = [
    ['D', 'E'],
    ['A', 'D'],
    ['D', 'E'],
    ['A', 'A'],
  ]
  const A = 25,
    B = 26,
    Cs = 27,
    D = 28
  const melody = [
    [
      [5, D, 'D'],
      [7, D, 'D'],
      [9, D, 'D'],
      [11, Cs, 'C♯'],
      [13, Cs, 'C♯'],
      [15, Cs, 'C♯'],
      [17, Cs, 'C♯'],
      [19, B, 'B'],
      [23, B, 'B'],
      [27, Cs, 'C♯'],
    ],
    [
      [5, Cs, 'C♯'],
      [7, Cs, 'C♯'],
      [9, Cs, 'C♯'],
      [11, B, 'B'],
      [13, B, 'B'],
      [15, B, 'B'],
      [17, B, 'B'],
      [19, A, 'A'],
      [23, A, 'A'],
      [31, A, 'A'],
    ],
    [
      [1, D, 'D'],
      [5, Cs, 'C♯'],
      [9, B, 'B'],
      [11, A, 'A'],
      [15, B, 'B'],
      [27, Cs, 'C♯'],
      [29, A, 'A'],
      [31, A, 'A'],
    ],
  ]
  const arpSteps = bars.map(([a, b], i) =>
    step(
      `arp-${i + 1}`,
      `Arpeggio pattern ${i + 1}: ${a} then ${b}`,
      `${i === 0 ? 'Press **Synth 1** and choose a soft, bell-like Patch. ' : ''}In **Patterns**, select **pad ${i * 8 + 1}** (Synth 1, pattern ${i + 1}), go to **Note** and press **Step Page** for 32 steps. Each chord is played the same way: its main note, the same note higher up, then the two notes in between coming back down. That's four notes, played twice a bar.

${entries([...arpBar(a, 0), ...arpBar(b, 16)])}`,
      { highlight: ['synth-1', 'patterns', `pad-${i * 8 + 1}`, 'step-page'] },
    ),
  )
  const melodySteps = melody.map((notes, i) =>
    step(
      `melody-${i + 1}`,
      `Tune pattern ${i + 1}`,
      `${i === 0 ? 'Press **Synth 2** and choose a warm lead Patch. This part is the tune that is sung in the chorus. ' : ''}In **Patterns**, select **pad ${i * 8 + 2}** (Synth 2, pattern ${i + 1}), go to **Note**, press **Step Page** for 32 steps:

${entries(notes)}`,
      { highlight: ['synth-2', 'patterns', `pad-${i * 8 + 2}`] },
    ),
  )
  write(
    lesson({
      id: 'only-you',
      title: 'Only You (Yazoo, 1982)',
      summary:
        'Build the chorus, with chords played one note at a time on one synth and the tune on the other',
      minutes: 50,
      sources: [
        {
          label: 'Only You (Hooktheory TheoryTab)',
          url: 'https://www.hooktheory.com/theorytab/view/yazoo/only-you',
        },
        {
          label: 'Only You intro arpeggio, guitar tab (GuitareTab)',
          url: 'https://www.guitaretab.com/y/yazoo/364710.html',
        },
        {
          label: 'Only You (Wikipedia)',
          url: 'https://en.wikipedia.org/wiki/Only_You_(Yazoo_song)',
        },
      ],
      teaches: ['arpeggios'],
      target: {
        bpm: 108,
        scale: { name: 'major', root: 'A' },
        drums: BACKBEAT,
        synths: [
          {
            track: 1,
            chain: bars.map(([a, b]) => ({
              length: 32,
              notes: notes([...arpBar(a, 0), ...arpBar(b, 16)]),
            })),
          },
          { track: 2, chain: [...melody, []].map((m) => ({ length: 32, notes: notes(m, 2) })) },
        ],
      },
      requires: ['pattern-chaining', 'chords'],
      steps: [
        step(
          'about',
          'About the track',
          `Vince Clarke wrote "Only You" on guitar just after leaving Depeche Mode, then turned the guitar part into a synth **arpeggio**, which is a chord played one note at a time. It was Yazoo's first single, and it reached number two in the UK in 1982. It's in **A major** at about **108 BPM**.

In this lesson you'll build the **chorus**. It's eight bars, so each synth gets four 32-step patterns chained together. The chords and melody follow a Hooktheory transcription; nobody seems to have written down the synth arpeggio from the record, so ours takes its shape from a guitar tab of the intro and uses it on each chord.`,
        ),
        common.newProject,
        setup({ bpm: 108, scalePad: 18, scaleName: 'Major', keyPad: 14, keyName: 'A' }),
        step(
          'drums',
          'Add the drums',
          `- **Drum 1** (kick): ${list([1, 9])}
- **Drum 2** (snare): ${list([5, 13])}
- **Drum 3** (closed hat): ${list([1, 3, 5, 7, 9, 11, 13, 15])}

${approx('the drum part.')}`,
          { highlight: ['drum-1', 'drum-2', 'drum-3'] },
        ),
        ...arpSteps,
        step(
          'chain-arp',
          'Join the arpeggio together',
          `In **Patterns**, hold **pad 1** and press **pad 25** to chain Synth 1's patterns 1–4: **D E | A D | D E | A A**. Press **Play** and let it go round.`,
          { highlight: ['patterns', 'pad-1', 'pad-25'] },
        ),
        ...melodySteps,
        step(
          'chain-melody',
          'Join the tune together',
          `Pattern 4 of the tune stays empty (the last note rings over it). In **Patterns**, hold **pad 2** and press **pad 26** to chain Synth 2's patterns 1–4. Press **Play** to hear the whole chorus.`,
          { highlight: ['patterns', 'pad-2', 'pad-26'] },
        ),
        step(
          'gate',
          'Make some notes longer',
          `Some notes in the tune should last longer. In **Gate**, try lengthening the last note of each phrase (for example the A on step 23 of pattern 2) to four steps or more.`,
          { optional: true, highlight: ['gate'] },
        ),
        common.save("That's the chorus of Only You."),
      ],
    }),
  )
}
