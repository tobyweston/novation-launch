# Read the loaded Pack over undocumented SysEx

Lessons that make music show the loaded Pack's name and its Drum Sample names. The Programmer's
Reference Guide has no message for either, so the app uses the file management SysEx that Novation
Components uses, as worked out by others (see [pack reading](../research/pack-reading.md)). This is
the first use of an unofficial protocol, which we had agreed to add only when a feature needed it.

It is experimental and **read-only**: open a session, list, close. A test checks that no other
command is sent. If the Device doesn't answer in time, the app shows nothing.

## Considered Options

- **Import a backup `.circuittrackspack` file.** Official output, but it says what was backed up,
  not what is loaded now.
- **Hard-code the factory names.** Wrong as soon as the learner loads another Pack.

## Consequences

- A firmware update could break it. The lesson still works without it.
- The same commands family can write to the Device. Writing stays out of scope.
- The Pack's name is the Device's short label (`PACK0`), so "factory sounds" is inferred by matching
  sample names.
