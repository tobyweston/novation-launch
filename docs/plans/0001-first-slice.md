# Plan: first slice, "Build a classic 909 beat"

**Goal:** one Lesson, start to finish, working against both the real Device and the Emulator, covering all three Step kinds. Built test-first, one thin vertical slice at a time. Each slice ends in something you can run.

## Proposed repo layout

```
src/
  device/        Device Adapter interface, Web MIDI backend, MIDI message codec
  emulator/      Emulator state model, Web Audio sounds, Emulator backend
  lessons/       schemas, loader, Step runner (Detected / Self-Tick / Applied); Apache-2.0 like all code
  ui/            React screens: grid, Lesson player, MIDI Capture
packs/
  open/          Open Packs (CC BY-SA 4.0)
    core/        Skill Lessons, Genre Cards, Track Builds
  private/       Private Packs (not for release; see ADR 0005)
fixtures/
  captures/      MIDI Captures from the real Device
```

## Slices, in order

1. **Scaffold.** Vite + React + TypeScript, Vitest, lint and format, and a GitHub Pages deploy. Add the licence files and the README. *Done when:* an empty app is deployed and CI runs the tests.
2. **MIDI codec.** Pure functions that turn raw bytes into typed messages and back: note, CC, NRPN (including running-status pairs), Program Change, clock and transport, SysEx. All tested without a browser. *Done when:* round-trip tests pass for every message type in the PRD.
3. **Device Adapter + Web MIDI backend.** Find the Circuit Tracks port, request SysEx permission, show connect and disconnect state, and filter out clock in the UI. *Done when:* plugging in the Device shows "connected", and pressing a pad shows a decoded message on screen.
4. **MIDI Capture tool.** A list of labelled actions ("press drum 1 pad", "press Shift", "change to Pattern view", "turn filter knob", …). Record each one and export it as a fixture JSON file. *Done when:* a first set of captures is committed and we have answered **which button presses send MIDI**. Update the PRD's "Unknown" list.
5. **Emulator core.** A Device Adapter backend with a 16-step drum sequencer for Drum 1–4, tempo and clock, drum sample selection by CC, crude Web Audio drum sounds, and on-screen pads that send what the Device sends. Tests replay the slice 4 captures. *Done when:* you can build and hear a beat in the Emulator with no Device connected.
6. **Lesson schema + loader.** YAML schemas for Lesson Pack manifests, Lessons (with Firmware Target, Sound Pack, Skills and Genre), Steps (the three kinds, with match rules for Detected Steps) and Genre Cards. Load from `packs/`, and load Private Packs from a local folder via the File System Access API. *Done when:* invalid content fails the tests with a clear message.
7. **Step runner + Lesson player UI.** A pure state machine that consumes Device Adapter events and learner actions (tick, apply) and drives the on-screen grid highlight. Progress is saved in localStorage, with JSON export and import. *Done when:* a test Lesson runs end to end against the Emulator in an automated test.
8. **Content: "Build a classic 909 beat" + 909 Genre Card.** Research it: the classic 909 house pattern, tempo, history, reference tracks, and factory sounds. Map the factory Drum Sample slots to names, then write the Lesson. It covers choosing drum sounds (Applied or Detected), kick on 1/5/9/13, clap or snare on 5/13, closed hats and open hats on the offbeats, tempo (Self-Tick, or Detected if clock settles it), and a filter sweep for fun. *Done when:* you have completed it on the real Device and it passes in the Emulator.

## Open questions for later slices

- What goes in the Device's factory Sound Pack (Drum Sample slots and Patch names) for your firmware version. This is researched in slice 8 and checked on the Device.
- Whether the "Steps" in a Track Build should also be checked by an Applied comparison (load the reference Project) once ADR 0002's experimental protocol is used.
