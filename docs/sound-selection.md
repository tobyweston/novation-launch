# Choosing sounds: research findings and design

For review: the Sound check design here isn't built yet. Lesson pages do now show the loaded Pack and
its sample names. Mock-up: `design-previews/sound-picker.html` (local, not committed).

## The problem

A Step says "pick a kick" and the learner faces 64 unlabelled pads. They don't know which pads hold
kicks, what a good one sounds like, or whether the one they have suits the genre.

## What the Device and the app can do

Device answers marked 2026-12-13 are from firmware version bytes `01 01 23 06`. Earlier ones were
seen on the same unit before the version was recorded. Check numbers are those on the app's
[Device check](device-checks.md) page.

| Question                                          | Answer                                                                                                                                                                                                                                                                                                                                                                                                                                                           | Affects                                                                                                             | Last checked                                                                                                | Source                                                                                                  |
| ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Can the app choose a Drum Sample on the Device?   | **Yes.** CC 8/18/44/50 on channel 10 choose the samples: a playing loop changes with them, and so does a tap on the lit pad. The exception: notes the app sends while the sequencer is stopped can keep the old sound, until the drum's button is pressed. Earlier “not reliable” findings came from judging by those notes.                                                                                                                                     | “Set it up for me” on “Choose your sounds” (909 house, 808 electro, drum and bass); the pads marked under the photo | **2026-12-13**, by ear (see the trials below)                                                               | PRG p.11; device test                                                                                   |
| Can the app make the Device play it?              | Yes. Notes 60, 62, 64, 65 on channel 10 were heard on the Device.                                                                                                                                                                                                                                                                                                                                                                                                | A future “play me the example” button                                                                               | **2026-12-13**, by ear (check 7)                                                                            | Device test                                                                                             |
| Does the app hear which sample the learner picks? | **No.** Tapping sample pads sends only the drum note with velocity (notes 60, 62, 64, 65); no sample choice came. It also hears the track button that switched drum.                                                                                                                                                                                                                                                                                             | The Sound check design; Detected Steps that wait for a drum hit; MIDI capture                                       | **2026-12-13**, in the app (check 5)                                                                        | Device test                                                                                             |
| Can the app tell which Sound Pack is loaded?      | **Yes**, with unofficial messages. The Device gives the Pack's short label (`PACK0`) and all 64 sample names, not the sample selected on a track. With several Packs on a microSD card, **can't be tested** without a card.                                                                                                                                                                                                                                      | The Pack line on music Lessons; the pad names under the photo                                                       | **2026-12-13**, in the app                                                                                  | [Pack reading](research/pack-reading.md), [ADR 0009](adr/0009-read-the-pack-over-undocumented-sysex.md) |
| Can the app read the Synth Patch names?           | Yes, with the documented Current Patch Dump Request: Synth 1 `Random Decay`, Synth 2 `Saw Pad`.                                                                                                                                                                                                                                                                                                                                                                  | None yet (a future Sound check for Synth Patches)                                                                   | **2026-12-13**, in the app                                                                                  | PRG p.14                                                                                                |
| Can the app tell which firmware is on the Device? | Yes. A MIDI Device Inquiry answers with version bytes `01 01 23 06`. We haven't matched them to a version number Components shows.                                                                                                                                                                                                                                                                                                                               | Knowing whether an update is behind a changed answer                                                                | **2026-12-13**, in the app                                                                                  | Device test                                                                                             |
| Can the app hear the Device's audio?              | No. USB carries MIDI, not audio.                                                                                                                                                                                                                                                                                                                                                                                                                                 | Every “did it sound right?” needs the learner to answer                                                             | From the guide; not a device test                                                                           | [Getting started notes](research/getting-started.md)                                                    |
| Where do the kicks and snares sit?                | Bottom two pad rows, 4 pages of 16. In each: 1–2 kicks, 3–4 snares, 5–6 closed hats, 7–8 open hats, 9–12 percussion, 13–16 tonal. The factory names confirm it, except that the third page ends in a shaker. Claps sit in the percussion, on a different pad from page to page. Other Packs may differ. In drum view the arrows move between pages: the pad lights look the same, only the sounds change. The arrows send nothing, so the app can’t follow them. | Sound instructions in the genre Lessons, which give pad positions; the Sound check design                           | Names read **2026-12-13**. Arrows **2026-12-13**, by ear: they change the page, the lights don't (check 10) | [Getting started notes](research/getting-started.md); names read from the Device                        |
| Can the learner get their samples into the app?   | Likely. Components downloads a `.circuittrackspack` file, reported to be a zip of WAVs. **Unverified**: needs one real file.                                                                                                                                                                                                                                                                                                                                     | Importing a Pack for example sounds                                                                                 | **Not tested**                                                                                              | [humerichmus.de](https://humerichmus.de/circuit/) (third party)                                         |

PRG: Circuit Tracks Programmer's Reference Guide v3.

### Sample choice trials, 2026-12-13

| Trial                                                       | Heard                       |
| ----------------------------------------------------------- | --------------------------- |
| App note after choosing a pad by hand                       | Matched, both times         |
| Loop playing, app sends kick, snare, hi-hat                 | Right sound each time       |
| Stopped, app sends a choice then a note (same page)         | Same sound every time       |
| Stopped, the same across pages                              | Same sound every time       |
| Stopped, jumping to another page first                      | Same sound every time       |
| App chooses, learner taps the lit pad, then app note        | Right on the tap only       |
| App chooses with Synth 1 showing, press Drum 1, app note    | Right sound                 |
| Loop playing, all four drums chosen at once (as the button) | All four changed            |
| Listening while pressing ▼ ▼ ▲ ▲ in drum view               | The Device sent **nothing** |

**Undocumented, seen on the Device:** pressing a track button sends
`F0 00 20 29 01 64 04 03 <track> 00 F7`. All eight seen on 2026-12-13: 00–01 Synth 1–2, 02–03
MIDI 1–2, 04–07 Drum 1–4. It could let "press Drum 1" be a
Detected Step. It may change with firmware, so ADR 0002 applies: optional, never required.

## Design

Marked as in [the UX research findings](ux-research-findings.md): **Constraint** is a fact about the
Device or codebase (the table above), **Hypothesis** is a design bet to test with learners. No new
learning research was checked for this round, so nothing here is marked **Evidence**.

- **Hypothesis:** a compare, judge and hint loop finds a sound faster than a list of pad positions.
- **Hypothesis:** learners will tap the suggested pad and report back without the app checking.
- **Hypothesis:** naming the drum and what to listen for helps a beginner tell the pads apart.

### Principle: compare, decide, get a hint

Each sound choice is a short loop, not a lookup. **The learner taps; the app guides.**

1. **Say what it is.** One or two lines: the drum, its job, what to listen for.
2. **Suggest a pad.** "Tap pad 17", with the pads of the right type lit on screen.
3. **Learner taps it** on the Device and listens.
4. **Judge.** "That's the one", "Too boomy", "Too thin", "Too long", "Wrong drum".
5. **Act on the answer.** Most answers name the next pad to try; "Too long" points at Decay. "That's
   the one" records the choice and moves to the next drum.

To choose a sound, the app sends nothing to the Device. It only listens: a track button press can switch the screen to
that drum (undocumented message, optional), and a drum note prompts "how did it sound?". It can't
tell which sample was tapped, so the learner's answer is about the pad the app suggested, or one
they click on screen instead.

**Choosing samples from the app works** (see the trials), so a Sound check could choose a sample for
the learner. To play them an example, it would need a loop running or the drum's button pressed.

### Where it lives

- **In the Step** (recommended first): a Sound check block under the instructions, on any Step that
  names a drum.
- **Sounds page** (`#/sounds`): every drum type with its description, per-genre character, and which
  Sound Pack you're using.
- **Sounds and packs Path** (later, as you suggested): what a Pack is, backing up, getting a free
  one, sending it, switching to it.

### A note on ghost snares

A ghost snare isn't a special sample. It's a snare played very quietly between the main hits. The
glossary says so, so learners stop hunting for a "ghost" pad.

### "Best" sounds

Position tells us a pad is a kick, not that it's a good house kick. Someone has to listen on the
Device and record the picks as lesson data, for example "factory, slot 1: tight, punchy, house".
Until then the app shows pads of the right type and doesn't claim a best one.

### Example sounds

The app has no real example to play. The mock-up offers a "rough imitation" made by the browser, and
says so. Better options, none chosen yet:

- **Import your own pack file** (read in the browser, never uploaded). Exact sounds. Depends on the
  unverified file format.
- **Synthesised 808/909-style voices.** Licence-free, but approximate, and it reverses ADR 0004's
  "crude sounds" decision, so it needs a new ADR.

Bundling factory or bought samples is out: the repository is public and we have no licence.

### Where to get sounds, by genre

The app's **Getting the sound** pop-up lists these (`src/lessons/recommendedPacks.ts`). The Novation
ones are in Components with nothing to download. Picked from their descriptions, not by listening.

| Path          | Suggested                                                   |
| ------------- | ----------------------------------------------------------- |
| 80s synth-pop | Synthwave, Gabe Miller's one-shots (paid)                   |
| 909 house     | Shadow Child, Shawn Rudiman, Gabe Miller's one-shots (paid) |
| Electro 808   | Peak Sample Pack, Post Industrial Punch, Gabe's (paid)      |
| Drum and bass | DLR / Sofa Sound, Gabe Miller's one-shots (paid)            |

## Suggested build order

1. Drum glossary and Sound check block: descriptions, lit pads, hints.
2. Listening: follow track buttons and drum hits.
3. Curated picks per genre, after listening on the Device.
4. Sounds page and the Sounds and packs Path.
5. Pack import, if a real file confirms the format.

Synth Patches are out of scope for this round.

## Checks still to run

1. In Components, download your factory backup, so the file format can be checked.
