# Plan: first slice, the "Getting started" Path

**Goal:** take a brand-new Circuit Tracks from unboxing to confident basic navigation, using the app as a guide. The first lessons need no Device connection (Self-Tick Steps only), so the app is useful before any MIDI work is done. Later lessons add Detected Steps, and the panel tour doubles as the MIDI Capture session. Build test-first, one thin vertical slice at a time. Each slice ends in something you can run.

## Proposed repo layout

```
src/
  device/        Device Adapter interface, Web MIDI backend, MIDI message codec
  emulator/      Emulator state model, Web Audio sounds, Emulator backend
  lessons/       schemas, loader, Path and Step runner; Apache-2.0 like all code
  ui/            React screens: Lesson player, panel view, MIDI Capture
packs/
  open/          Open Packs (CC BY-SA 4.0)
    core/        Paths, Skill Lessons, Genre Cards, Track Builds
  private/       Private Packs (not for release; see ADR 0005)
fixtures/
  captures/      MIDI Captures from the real Device
```

## The "Getting started" Path

1. **Unboxing.** What's in the box (the Device, a USB-A to USB-C cable, a USB power adapter, a safety sheet) and what isn't: you need your own headphones or audio cable.
2. **Connect and power on.** Power, headphones or speakers into the main out, USB to the laptop. Optional steps: MIDI to other gear, analogue sync, recording into a DAW.
3. **Register with Easy Start.** Send the learner to Novation's own Easy Start tool (also reachable from the "Click Here to Get Started" file on the Device's USB drive) and tick off when done. Registration unlocks the software bundle, Sound Collective and the standalone Components app. (Novation's firmware article says Components works without signing in.)
4. **Connect to Components.** Update the firmware first: Novation calls this crucial on first plug-in. Then a short tour of what Components manages (Projects, Drum Samples, Patches) and a first backup of the factory Projects.
5. **Connect to this app.** Allow MIDI access in Chrome. Detected: the step ticks itself off when the Device's MIDI port appears.
6. **Panel tour.** Each Control in turn on the panel view. "Press this pad" and "turn this knob" are Detected where the Device sends MIDI. The same actions record the MIDI Captures.
7. **Play the demo Projects.** Load, play, stop and switch Projects, so the first hour ends with music playing. Check what factory content exists against the user guide.
8. **Views and Shift.** The main views and what Shift does. Check names against the user guide.
9. **Tempo and swing.**
10. **Save and load.** Save your own Project to a slot and load it back.

## Slices, in order

1. ✅ **Scaffold.** Vite + React + TypeScript, Vitest, lint and format, and a GitHub Pages deploy. _Done when:_ an empty app is deployed and CI runs the tests.
2. ✅ **Lesson format: Paths, Lessons, Steps.** YAML schemas for Lesson Pack manifests, Paths, Lessons (with Firmware Target, Sound Pack, Skills, Genre) and Steps. Each Step has a kind (Detected, Self-Tick or Applied), an optional flag, instructions in our own words, and optional guide links and embedded YouTube clips (with a start time). Loader for `packs/`. _Done when:_ invalid content fails the tests with a clear message. _Built as:_ Zod schemas in `src/lessons/schema.ts` (the source of truth), JSON Schemas generated into `schemas/` for editor autocompletion, and a pure loader that reports every error with its file and field.
3. ✅ **Lesson player, Self-Tick only.** A Path view showing "your next Lesson", a Step-by-step player, optional Steps you can skip, a link and video panel, and Progress in localStorage with JSON export and import. _Done when:_ you can work through a test Path in the browser with no Device.
4. ✅ **Panel view.** An SVG schematic drawn from a **Panel Map** of Control names to positions (ADR 0007). Lessons highlight Controls by name. _Done when:_ a Step can say "highlight `shift`" and the panel shows it. _Also built:_ a panel reference page where clicking a Control names it and its Shift function.
5. ✍️ **Getting started content, lessons 1–4.** _(Written as drafts from the user guide, Novation support articles and YouTube tutorials; see [research notes](../research/getting-started.md). Waiting to be checked on the real Device.)_ Research the official user guide, Easy Start and the Components guide. Write the lessons in our own words and check them on your Device as you unbox it. _Done when:_ you have unboxed, registered and updated the firmware by following the app.
6. ✅ **MIDI codec.** Pure functions that turn raw bytes into typed messages and back: note, CC, NRPN, Program Change, clock and transport, SysEx. _Done when:_ round-trip tests pass for every message type in the PRD. _Built as:_ `src/device/midi.ts` (encoder and a streaming parser with running status, realtime bytes and chunked SysEx) and `src/device/nrpn.ts` (CC99/98/6 NRPN folding and encoding).
7. ✍️ **Device Adapter + Web MIDI backend + Detected Steps.** _(Built and tested against a fake Web MIDI, with lesson 5 written; waiting for the real Device.)_ Find the Circuit Tracks port, request SysEx permission, show connection state, filter out clock, and match incoming messages against a Detected Step's expected MIDI. _Done when:_ lesson 5 ticks itself off when you plug in.
8. ✍️ **MIDI Capture inside the panel tour.** _(Capture tool built: a MIDI capture page that records each labelled action — every button, Shift function and knob, plus pads, Projects, Patches, mute and transport — and downloads a fixture file. Waiting for the real Device.)_ Record each tour action as a labelled MIDI Capture and export fixtures. _Done when:_ captures are committed and we know which button presses send MIDI. Update the PRD's "Unknown" list.
9. ✍️ **Getting started content, lessons 6–10.** _(Drafted from the user guide and the [research notes](../research/getting-started.md), mostly as Self-Tick Steps; the Master Filter step is Detected. Convert more Steps to Detected once the captures show what the Device sends.)_ Use Detected Steps wherever the captures show MIDI is sent, and Self-Tick otherwise. _Done when:_ you've completed the whole Path on the Device.

## After this slice

- ✅ **Emulator core** (moved earlier, built while the Device was still boxed): four drum tracks with a 16-step sequencer, tempo, transport, sample select and master filter, behind the Device Adapter, with basic Web Audio sounds and an Emulator page. Still to do: test it against the captures from slice 8 (ADR 0004).
- ✍️ **"Build a classic 909 house beat"** and the 909 Genre Card, the first lesson in the 909 house Path. _(Drafted from the user guide, a MusicRadar tutorial and Wikipedia. The factory kit sounds aren't documented, so the lesson has you choose by ear from the kit layout, or pick the first kit's slots for you. Check on the Device.)_

- ✍️ **"Build an 808 electro beat"** and the 808 electro Genre Card, the 808 electro Path. Teaches syncopation, Velocity View and the drum Macros (2 pitch, 4 decay, 6 distortion, 8 EQ). _(Drafted from the user guide, a Studio Brootle tutorial and Wikipedia. Check on the Device.)_

- ✍️ **"Build a drum and bass two-step"** and the Drum and bass Genre Card and Path. Teaches ghost notes (quiet snares on their own track), Probability View and Micro Step View. _(Drafted from the user guide, a STRANJAH tutorial and Wikipedia. Check on the Device.)_

- ✍️ **"Build an 80s synth-pop groove"** and the 80s synth-pop Genre Card and Path: the first synth lesson. Teaches Patches, Scales View (A natural minor), step entry, an octave bassline, chords and Gate View. _(Drafted from the user guide, a SynthMania video and Wikipedia. Check on the Device.)_

- ✍️ **80s classics** (Private Pack, `packs/private/80s-classics`): track builds of Blue Monday, Sweet Dreams, Tainted Love, Cars and Only You, teaching 32-step patterns, duplicating and chaining patterns, power chords and arpeggios. Chords and melodies come from Hooktheory transcriptions (read from its public song data), plus The Beat Brick's Blue Monday grid, MusicRadar's Sweet Dreams riff and Wikipedia. Drum parts for four of the songs aren't documented in those sources and are marked as plain stand-ins. Generated by `scripts/generate-80s-classics.mjs`. _(Check by ear against the records and on the Device. Remove with the pack before any public release.)_

- ✅ **Hear the target.** Lessons can carry their finished parts as data (`target`: tempo, scale and key, drum hits with velocities, synth parts as chained patterns of keyboard pads with gate lengths). A "Hear the finished part" button plays them through a separate Emulator, which now plays 16/32-step drums, synth notes with gates, chords and chained patterns. Every genre lesson and track build has a target; the track builds' targets come from the same data as their instructions. Swing, probability and micro steps aren't played yet.

## Open questions

- Can the app read the Device's firmware version over MIDI, to check step 4 automatically?
- What factory Projects, Drum Samples and Patches ship on the current firmware? Researched in slice 5, checked on the Device.
