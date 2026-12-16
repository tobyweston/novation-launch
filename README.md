# Novation Launch

A companion app for learning the Novation Circuit Tracks, even if you've never touched one. You follow along on the device, and the app shows you which buttons to press and what they do.

It runs in the browser and connects over USB MIDI, so it can programme the device for you and listen as you play to track your progress.

[![The Launch landing page: the wordmark and "From unboxing your Circuit Tracks to making music, one lesson at a time" over a close-up of glowing cyan, blue and pink Circuit Tracks pads](docs/images/landing.jpg)](https://tobyweston.github.io/novation-launch)

Work in progress. Start with:

- [Product spec](docs/prd.md)
- [Glossary](CONTEXT.md)
- [Decisions](docs/adr/)
- [First slice plan](docs/plans/0001-first-slice.md)

## Development

Needs Node 22 (see `.nvmrc`). The app runs in Chrome or Edge, which have Web MIDI.

```bash
npm install
npm run dev       # start the app at http://localhost:5173
npm test          # run the tests once (npm run test:watch to keep watching)
npm run check     # lint, format check, tests and build: what CI runs
npm run schemas   # regenerate schemas/ after changing src/lessons/schema.ts
```

Lesson content lives in [`packs/`](packs/README.md). Pushes to `main` run CI and deploy to GitHub Pages.

After a Circuit Tracks firmware update, run the [Device check](docs/device-checks.md).

## Licence

This repository uses two licences, one for code and one for lesson content:

| What                                                                            | Licence                            | What it means                                                                                                                                                                                                     |
| ------------------------------------------------------------------------------- | ---------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Code: app source, build and test setup, and the Lesson schemas                  | [Apache License 2.0](LICENSE)      | A permissive software licence. Use, change and redistribute it freely, commercially too. Keep the copyright and licence notices. Includes an explicit patent grant.                                               |
| Lesson content in `packs/open/`: Lessons, Genre Cards and Lesson Pack manifests | [CC BY-SA 4.0](LICENSE-CONTENT.md) | Creative Commons Attribution-ShareAlike, the usual choice for teaching material. Share and adapt it for any purpose, as long as you credit this project and release your adapted versions under the same licence. |

`packs/private/` holds recreations of copyrighted songs for personal use. It is not licensed for distribution and will be removed before any public release.

The Circuit Tracks photo and the hero video in `public/media/` belong to their owners and are not covered by either licence; see [docs/image-credits.md](docs/image-credits.md).

See [ADR 0006](docs/adr/0006-apache-2-for-code-cc-by-sa-for-content.md) for why the licences are split.

Not affiliated with or endorsed by Novation or Focusrite.
