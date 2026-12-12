# Apache-2.0 for code, CC BY-SA 4.0 for lesson content

The repo uses two licences, because it holds two kinds of work:

- **Code: Apache License 2.0.** Covers the app source, the build and test setup, and the **Lesson schemas** (the files that define the Lesson format). A schema is code, not teaching material. Apache-2.0 is permissive and includes an explicit patent grant.
- **Lesson content: Creative Commons Attribution-ShareAlike 4.0 International (CC BY-SA 4.0).** Covers everything in `packs/open/`: Lessons, Genre Cards and Lesson Pack manifests. Creative Commons licences are the norm for educational material, and Creative Commons itself advises against them for software. Anyone may share and adapt the lessons, commercially too, as long as they credit the source (BY) and release their adapted versions under the same licence (SA). That keeps improved lessons open, the way Wikipedia works.

Private Packs (`packs/private/`) are under neither licence and are not distributed (see ADR 0005).

## Considered Options

- **CC BY (no ShareAlike).** Rejected: it would let others take the lessons into closed products without sharing improvements.
- **CC BY-NC-SA (non-commercial).** Rejected: common in education, but it would block commercial reuse of contributed lessons, including in a possible future paid version of this app.
- **One licence for everything.** Rejected: software licences fit prose and teaching material poorly, and CC licences fit code poorly.
