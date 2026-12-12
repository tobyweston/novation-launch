# Official MIDI first; the reverse-engineered file protocol is experimental and added only when a feature needs it

The core of the app uses only what Novation documents in the Circuit Tracks Programmer's Reference Guide: CC/NRPN parameter control, Program Change for Patches and Projects, clock and transport, Patch dump and load over SysEx, and the notes and CCs the Device sends out. The community-reverse-engineered file protocol (project upload and download, the `.ncs` format; see namirsab/circuit-tracks-tools) can break with any firmware update and could overwrite a Project slot. It may be added later, behind an "experimental" flag, if a feature needs it (for example "load the finished version" or backups). Nothing core may depend on it.

## Consequences

- The app cannot write sequencer steps live. Lessons teach the learner to program Patterns by hand, and the app checks their work through Detected Steps.
- The Device's pad lights and screen cannot be controlled externally, so the app shows its own on-screen grid.
