# Checking the Device still does what the app relies on

A firmware update can change what the Circuit Tracks sends or answers. There are two layers of test.

## Offline, in `npm run check`

`src/check/checks.test.ts` runs the automatic checks against replies recorded from a real Device
(`src/test/fixtures/device-replies.hex`). It catches the **app** breaking: a parser that no longer
reads what the Device said, a check that would send something that writes, or a Lesson using a
message that no check covers. It can't notice a firmware update, because it never talks to a Device.

## On the Device, by hand

Do this after a firmware update, in Chrome or Edge with the Circuit Tracks connected.

1. Open an empty Project and don't press Save. Some checks change which samples it plays.
2. Close Components.
3. Open the app at `#/check` (the "Check your device" link at the foot of the page) and connect.
4. Press **Run automatic checks**, then work down the rest. Each says what to do.
5. Look for **Changed**: an answer that differs from the last recorded one.
6. **Download report** to keep what was heard.

Each check names the features that depend on it. The checks only ever send a Device Inquiry, Current
Patch Dump Requests, the file session's read commands, drum notes and the drum sample CCs.

## Recording new answers

- Put the firmware version bytes, date and confirmed answers in `src/check/baseline.ts`.
- If a reply has changed shape, record the new one in `device-replies.hex` (a `->` line for what was
  sent, then a `<-` line for each reply) and fix the app until the offline tests pass.
- Update the table in [sound-selection.md](sound-selection.md).
