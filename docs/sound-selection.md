# Choosing sounds: research findings and design

For review: the Sound check design here isn't built yet. Lesson pages do now show the loaded Pack and
its sample names. Mock-up: `design-previews/sound-picker.html` (local, not committed).

## The problem

A Step says "pick a kick" and the learner faces 64 unlabelled pads. They don't know which pads hold
kicks, what a good one sounds like, or whether the one they have suits the genre.

## What the Device and the app can do

| Question                                          | Answer                                                                                                                                                                                                                                                                                                  | Source                                                                                                                           |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| Can the app choose a Drum Sample on the Device?   | **Not reliably.** CC 8 on channel 10 moves the lit selection, but notes sent for samples 1, 3 and 5 sounded the same, even 3 seconds later, though tapping those pads sounds clearly different. One jump to sample 33 did seem to change the sound. Cause unknown.                                      | PRG p.11; device test                                                                                                            |
| Can the app make the Device play it?              | Yes. Notes 60, 62, 64, 65 on channel 10 were heard on the Device.                                                                                                                                                                                                                                       | Device test, 2026-12-12                                                                                                          |
| Does the app hear which sample the learner picks? | **No.** Tapping sample pads sends only the drum note with velocity. CC Tx was on (the arrows sent CC 13), and no CC 8 came.                                                                                                                                                                             | Device test                                                                                                                      |
| Can the app tell which Sound Pack is loaded?      | **Yes**, with unofficial messages. The Device gives the Pack's short label (`PACK0`) and all 64 sample names, not the sample selected on a track. With several Packs on a microSD card, **not tested**.                                                                                                 | [Pack reading](research/pack-reading.md), [ADR 0009](adr/0009-read-the-pack-over-undocumented-sysex.md); device test, 2026-12-12 |
| Can the app hear the Device's audio?              | No. USB carries MIDI, not audio.                                                                                                                                                                                                                                                                        | [Getting started notes](research/getting-started.md)                                                                             |
| Where do the kicks and snares sit?                | Bottom two pad rows, 4 pages of 16. In each: 1–2 kicks, 3–4 snares, 5–6 closed hats, 7–8 open hats, 9–12 percussion, 13–16 tonal. The factory names confirm it, except that the third page ends in a shaker. Claps sit in the percussion, on a different pad from page to page. Other Packs may differ. | [Getting started notes](research/getting-started.md); names read from the Device                                                 |
| Can the learner get their samples into the app?   | Likely. Components downloads a `.circuittrackspack` file, reported to be a zip of WAVs. **Unverified**: needs one real file.                                                                                                                                                                            | [humerichmus.de](https://humerichmus.de/circuit/) (third party)                                                                  |

PRG: Circuit Tracks Programmer's Reference Guide v3.

Free official Packs found: [Synthwave](https://novationmusic.com/articles/new-soundpack-alert-synthwave-for-circuit-tracks/)
(80s), and the [original Circuit packs](https://novationmusic.com/articles/rediscover-the-original-circuit-packs-now-available-for-circuit-tracks/)
in Components (price not stated). Paid third-party 808/909 and drum and bass packs exist; we
haven't listened to any.

The Device also answered a MIDI device inquiry, and gave both synth Patch names through the
documented Current Patch Dump Request.

**Undocumented, seen on the Device:** pressing a track button sends
`F0 00 20 29 01 64 04 03 <track> 00 F7`. Seen: 00 Synth 1, 01 Synth 2, 04 Drum 1, 05 Drum 2. By
position, MIDI 1–2 should be 02–03 and Drum 3–4 06–07 (not tested). It could let "press Drum 1" be a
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

**Parked: choosing samples from the app.** It would let the app play an example, but CC 8 didn't
work reliably in testing (see the table). Revisit if the cause is found.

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

| Path          | Start with                                                                                                            | Also worth a look (not heard, price not checked)                                                                                                           |
| ------------- | --------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 80s synth-pop | [Synthwave](https://novationmusic.com/articles/new-soundpack-alert-synthwave-for-circuit-tracks/), free from Novation |                                                                                                                                                            |
| 909 house     | Factory                                                                                                               | [Isotonik Kinetic Tech](https://isotonikstudios.com/product/kinetic-tech/) (808, 909, 707), paid                                                           |
| Electro 808   | Factory                                                                                                               | [Soundghost 808](https://soundghost.net/product/808-circuit-drum-pack/), paid                                                                              |
| Drum and bass | Factory                                                                                                               | Techtronix Drum & Bass Foundations, paid ([listed at Isotonik](https://isotonikstudios.com/product-category/novation-circuit/circuit-tracks-patch-store/)) |

## Suggested build order

1. Drum glossary and Sound check block: descriptions, lit pads, hints.
2. Listening: follow track buttons and drum hits.
3. Curated picks per genre, after listening on the Device.
4. Sounds page and the Sounds and packs Path.
5. Pack import, if a real file confirms the format.

Synth Patches are out of scope for this round.

## Checks still to run

1. In drum view, do the up and down arrows change sample page? (Nothing is sent, so look at the pads.)
2. In Components, download your factory backup, so the file format can be checked.
