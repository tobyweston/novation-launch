# Product photos as placeholder panel images, behind a Panel Map

For now the panel view uses Novation's product photos, kept in `assets/private/`. They are copyrighted and must be replaced with our own drawn SVG of the panel before any public release, the same rule as Private Packs (ADR 0005). Lessons never use photo coordinates. They name Controls (`shift`, `pad-17`, `macro-1`), and a Panel Map turns each name into a position on whichever image is showing, so swapping the photo for the SVG means changing one file, not every Lesson.

## Considered Options

- **Drawn SVG from the start.** Deferred, not rejected: it is the long-term answer, and it becomes the interactive grid, but it would slow down the first slice.
- **The author's own photos.** Possible, but they can't highlight anything precisely, and Novation's photos are cleaner for now.
