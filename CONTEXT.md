# Circuit Tracks Coach

A browser app that teaches you to use a Novation Circuit Tracks through lessons you follow along with. When the device is plugged in, the app listens to it and can control it.

## Language

### The device

**Device**:
The physical Novation Circuit Tracks groovebox.
_Avoid_: groovebox, the machine, hardware (when you mean this specific unit)

**Emulator**:
A software stand-in for the Device. It sends and receives the same MIDI and models enough internal state (sequencer, tempo, current sounds) to run Lessons offline. It makes simple sounds, not the Device's real ones.
_Avoid_: simulator, mock device, virtual Circuit

**Device Adapter**:
The single boundary through which the app talks to either the Device or the Emulator. Nothing else knows which one is connected.
_Avoid_: MIDI service, driver

**Device Track**:
One of the Device's eight sequencer tracks: Synth 1–2, MIDI 1–2 and Drum 1–4.
_Avoid_: track (on its own), channel

**Project**:
The Device's saved unit of work: patterns, sounds and mixer settings, stored in one of 64 slots.
_Avoid_: session (the old firmware name), song

**Pattern**:
A sequence of up to 32 steps on one Device Track. A Project holds 8 Patterns per Device Track.

**Patch**:
A saved synth sound for a Synth Device Track.
_Avoid_: preset, program

**Drum Sample**:
One of the Device's 64 sample slots, played by a Drum Device Track.
_Avoid_: drum patch, kit

**Control**:
A named physical control on the Device, such as a pad, button or knob (for example `shift`, `pad-17`, `macro-1`). Lessons refer to Controls by name, never by screen position.
_Avoid_: button (for knobs and pads), hotspot

**Panel Map**:
The link between each Control and its position on the current picture of the Device (for now a product photo, later a drawn diagram).
_Avoid_: hotspot map, image map

**Firmware Target**:
The Device firmware version a Lesson was written and checked against.

### Learning content

**Lesson**:
One follow-along unit made of ordered Steps. A Lesson is either a Skill Lesson or a Track Build.
_Avoid_: tutorial, course

**Skill Lesson**:
A short Lesson that teaches one Device technique, such as programming drum steps or using a macro.
_Avoid_: basics, tutorial

**Track Build**:
A Lesson that builds a whole piece of music section by section. It names the Skills it relies on. It recreates a real song or an original "in the style of" piece.
_Avoid_: song tutorial, recreation, track (on its own)

**Path**:
An ordered, curated sequence of Lessons that the app works through to suggest "your next Lesson", for example "Getting started" or "909 house".
_Avoid_: course, curriculum, track (on its own)

**Skill**:
One Device technique that a Skill Lesson teaches and other Lessons can require.

**Step**:
One instruction in a Lesson, together with how the app knows it is done. Every Step is a Detected Step, a Self-Tick Step or an Applied Step, and any Step may be optional.

**Detected Step**:
A Step the app completes itself when it hears the expected MIDI from the Device, such as a drum note or a knob turn.

**Self-Tick Step**:
A Step the learner marks done, used where the Device sends no MIDI for the action (for example, changing views).

**Applied Step**:
A Step where, if the learner asks, the app sends the change to the Device for them.
_Avoid_: auto step, magic step

**Genre Card**:
Background on one genre: its history, signature gear, tempo and swing, signature patterns and reference tracks. Lessons link to it.
_Avoid_: genre page, genre tag (a Genre Card is more than a tag)

**Lesson Pack**:
A folder of Lessons and Genre Cards with a manifest. A Lesson Pack is either an Open Pack or a Private Pack.
_Avoid_: pack (on its own: ambiguous with Sound Pack), content bundle

**Open Pack**:
A Lesson Pack of original material that may be shared under the content licence.

**Private Pack**:
A Lesson Pack that recreates copyrighted songs. It is for personal use and must be removed before any public release.

**Sound Pack**:
The set of Patches and Drum Samples a Lesson needs on the Device: either the factory sounds or a named pack downloaded from somewhere else.
_Avoid_: sample pack, kit, pack (on its own)

**Progress**:
The record of which Lessons and Steps the learner has completed and which Skills they have.

### Development

**MIDI Capture**:
A recording of the MIDI the Device actually sent during a known set of actions. MIDI Captures are the ground truth that the Emulator is tested against.
_Avoid_: log, trace, recording (on its own)
