# The panel view is our own schematic, drawn from a Panel Map

Superseded by [ADR 0008](0008-panel-view-is-a-product-photo.md).

The panel view is an SVG schematic that the app draws from a Panel Map (`src/panel/circuitTracks.ts`). The map lists every Control with its name, label, Shift function and position, all taken from the Hardware Overview in the official user guide. Lessons never use screen positions. They name Controls (`shift`, `pad-17`, `macro-1`), and a test checks that every name a lesson highlights is on the map.

We first planned to use Novation's product photos as a placeholder (kept out of any release) and draw an SVG later. Once the guide's Hardware Overview gave us every Control and its place, drawing the schematic directly was no more work than mapping a photo. It needs no copyrighted image, so nothing has to be removed before release, and the same drawing becomes the interactive grid the later lessons need.

## Considered Options

- **Novation product photos with hotspots.** Dropped: copyrighted, so they would have to be kept out of releases, and they can't light up individual pads cleanly.
- **The author's own photos.** Still possible as an extra layer behind the schematic if the schematic proves hard to match to the real Device.

## Consequences

- The schematic is not to scale. If it confuses anyone comparing it to the real Device, adjust the positions in the map. Lessons don't change.
