# An Emulator with basic sounds, kept faithful by MIDI Captures, instead of a sound engine

Using the app needs the real Device, but development and automated tests run against an Emulator behind the same Device Adapter. The Emulator speaks the Device's MIDI and models just enough state to run Lessons: a looping step sequencer per Device Track, clock and tempo, and the currently selected sounds. It makes deliberately crude Web Audio sounds (sine-wave kick, noise snare and hats, sawtooth synth). We will not copy the Device's sound engine or its screens and views. MIDI Captures recorded from the real Device are the test fixtures the Emulator must reproduce, so it cannot quietly drift from the hardware.

## Considered Options

- **A full software sound engine.** Rejected: a huge job that does nothing for learning to use the real Device.
- **No Emulator.** Rejected: development would need the Device on the desk, and Lessons could not be tested automatically.
