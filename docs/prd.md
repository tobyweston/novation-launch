# Circuit Tracks Coach: product spec

Terms in **bold** are defined in [CONTEXT.md](../CONTEXT.md). Decisions are recorded in [docs/adr](adr/).

## Goals

1. **Learn the Device quickly.** The author owns a new Circuit Tracks and doesn't know how to use it yet. This is the primary goal.
2. **Grow into an open-source product** for other Circuit Tracks owners. This is secondary and comes later.

The repo is public-ready from day one, but for now it is built for one user.

## The problem

The Circuit Tracks is a dense device: 32 pads, a few buttons with shifted functions, and very little on-screen feedback. The manual is a reference, not a teacher. YouTube videos teach well, but you can't follow along with them step by step, and they can't tell whether you got a step right.

## What it is

A browser app that sits on a laptop next to the Device. It walks the learner through Lessons and, over USB MIDI, listens to the Device to confirm each Step is done. It can also send changes to the Device when asked.

## Features

### Paths and Lessons

- A **Path** is an ordered sequence of Lessons. The app follows the Path to suggest "your next Lesson". The first Path is **Getting started**, then one Path per genre.
- **Skill Lessons** each teach one technique. **Track Builds** create a whole piece of music section by section, name the Skills they rely on, and link to the Skill Lesson the first time you meet one.
- Every **Step** is one of three kinds:
  - **Detected**: the app hears the expected note or CC from the Device.
  - **Self-Tick**: the learner marks it done. Used for navigation the Device doesn't report over MIDI.
  - **Applied**: on request, the app sends the change to the Device.
- A Step can be **optional**, for setup a learner may not have (MIDI to other gear, sync, recording into a DAW). Optional Steps can be skipped.
- Every Step has short instructions in our own words. It can also have links to the official user guide and an embedded YouTube clip starting at a set time. These help but never replace the instructions, so a dead link doesn't break a Lesson.
- Each Lesson records its **Firmware Target** and its **Sound Pack**. Before a Lesson starts, the app checks that the Sound Pack is in place: factory sounds at first, named downloadable packs with links later.
- An on-screen panel view shows the Device, highlights what to press, and shows what the app heard. This is needed because the Device's own pad lights can't be controlled (see ADR 0002). Lessons name **Controls**, and a **Panel Map** places them on our own SVG schematic of the panel (ADR 0007). A panel reference page shows every Control and its Shift function.
- Lessons are written for the latest firmware. Updating the firmware is part of Getting started.

### Getting started

The first Path takes a new Device from unboxing to basic navigation:

1. unboxing
2. connecting and powering on
3. registering with Novation's Easy Start
4. updating firmware and backing up in Components
5. connecting to this app
6. a panel tour
7. playing the demo Projects
8. views and Shift
9. tempo and swing
10. saving and loading

Where Novation's own tools already do the job (Easy Start, Components), the app sends you there and doesn't repeat them. See [the first-slice plan](plans/0001-first-slice.md).

### Genres

- Every genre has a **Genre Card**: history, signature gear, tempo and swing, signature patterns, and reference tracks with links.
- Lessons are themed by genre ("Build a classic 909 beat", not "Build a beat").
- Genre order, each genre adding a Skill:
  1. Classic 909 house/techno: drum steps, tempo
  2. 808 electro/hip-hop: syncopation, velocity
  3. Drum & bass: swing, probability, micro-timing
  4. 80s synth-pop: synth tracks, scales
  5. Then Track Builds of real 80s songs (Private Packs)

### Content packs

- **Open Packs** hold original material and "in the style of" pieces. They ship under CC BY-SA 4.0. The code, including the Lesson schemas, is Apache-2.0 (ADR 0006).
- **Private Packs** recreate real songs for personal use. They are committed in a separate folder and removed before any public release (ADR 0005).
- Content is YAML checked against a schema. It is written offline with LLM help, researched from existing guides, YouTube and music theory, and checked on the real Device (ADR 0003).

### Device control

- All Device traffic goes through the **Device Adapter**, which can be backed by the real Device or the **Emulator**.
- Core capabilities use only documented MIDI (ADR 0002):
  - CC/NRPN control of synth, drum, mixer and FX parameters
  - Program Change to select Patches and Projects
  - clock and transport
  - Patch dump and load over SysEx
  - listening to the notes and CCs the Device sends
- **Experimental, built only if a feature needs it:** Project upload and download via the reverse-engineered file protocol.
- **Later:** a patch editor and librarian like the one in Components.

### Emulator

- Required for offline development and automated tests, but not a replacement for the Device.
- It speaks the Device's MIDI and models a looping step sequencer, clock and tempo, and the selected sounds. It makes basic Web Audio sounds. It doesn't copy the Device's sound engine or its screens (ADR 0004).
- It is kept faithful to the hardware by **MIDI Captures** recorded from the real Device.

### MIDI Capture tool

- A developer screen that records the Device's MIDI output during labelled actions and saves it as a fixture file.
- Its first job is to answer the biggest open question: which button presses, if any, send MIDI. The answer decides which Steps can be Detected.

### Progress

- Progress is saved in the browser, with JSON export and import. There are no accounts.

## Platform

- Static TypeScript + React app built with Vite. Runs in Chrome, Edge or Firefox via Web MIDI and SysEx. Hosted on GitHub Pages (ADR 0001).
- Safari and iOS are not supported, because WebKit has no Web MIDI. A Tauri wrapper or a Kotlin Multiplatform rewrite are the routes if that changes.

## Non-goals (for now)

- A software sound engine or an accurate emulation of the Device's sound
- Running AI inside the app
- Accounts, a backend, or syncing between devices
- Support for Safari and iOS
- Repeating what Novation's Easy Start and Components already do (registration, firmware updates, librarian)

## What the Device exposes: research summary (Dec 2026)

- **Documented:**
  - Channels: Synth 1/2 on ch 1/2, MIDI tracks on ch 3/4, all four drums on ch 10 (notes 60/62/64/65), Project, mixer and FX on ch 16.
  - Synth parameters by CC and NRPN. Macros are CC80–87.
  - Drum level, pitch, decay, distortion, EQ, pan and sample select by CC.
  - Program Change: Patches on ch 1/2. Projects on ch 16, 0–63 switching immediately and 64–127 queued.
  - Patch SysEx (`F0 00 20 29 01 64 …`): request the current Patch, replace it in RAM, or write it to a slot.
  - The Device sends notes, CCs and clock out, with on/off settings for each in Setup View.
- **Reverse-engineered** (namirsab/circuit-tracks-tools): a file protocol for listing, downloading and uploading Projects, and the `.ncs` Project format, including Pattern step data.
- **Not possible:** controlling pad LEDs or the screen; reading Project or Pattern state live; writing steps live.
- **Unknown, to settle with MIDI Capture:**
  - whether navigation, mute, scene or pattern-select presses send anything
  - whether a Program Change is sent when you switch Patch or Project on the Device

Sources: the Circuit Tracks Programmer's Reference Guide v3 (novationmusic.com/downloads), https://github.com/namirsab/circuit-tracks-tools, https://caniuse.com/midi. Check every CC and NRPN number against the official PDF before relying on it.
