# The panel view is a photo of the Device

Lessons, the MIDI capture page and the panel reference all show a top-down photo of the Circuit Tracks, with each Control placed on it by `src/panel/circuitTracksPhoto.ts`. Lessons and capture ring the named Controls and dim the rest. This replaces the schematic of ADR 0007, which has been removed.

The photo looks like the Device in front of the learner: real labels, staggered knob rows, side columns level with the pads. Highlighting and dimming individual pads, which ADR 0007 doubted a photo could do, works with an SVG mask over the image.

The Panel Map (`src/panel/circuitTracks.ts`) stays as the list of Controls, with their names, labels, Shift functions and shapes. Lessons still name Controls and never use screen positions.

The sockets and power button on the back are shown the same way, on a rear photo. Their names, labels and spots are in `src/panel/circuitTracksRear.ts`, apart from the Panel Map, so the panel reference and MIDI capture pages don't list them.

## Considered Options

- **Keep the schematic (ADR 0007).** Rejected: harder to match to the real Device than the photo.
- **Our own photo of the Device.** Not done yet. It is the fallback if Novation doesn't give permission.

## Consequences

- The photo is Novation's and we have no licence for it, so this has to be resolved before a public release. See [image credits](../image-credits.md).
- A new photo means measuring the spots again. Lessons don't change.
