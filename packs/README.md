# Lesson Packs

Lesson content lives here as YAML, one file per item (see [CONTEXT.md](../CONTEXT.md) for the terms):

```
packs/<open|private>/<pack-id>/
  pack.yaml            the pack manifest
  paths/<id>.yaml      Paths: ordered lists of Lessons
  lessons/<id>.yaml    Skill Lessons and Track Builds
  genres/<id>.yaml     Genre Cards
```

- `open/` holds original content, licensed CC BY-SA 4.0.
- `private/` holds recreations of copyrighted songs, for personal use. It must be removed before any public release (ADR 0005).

Each item's `id` must match its file name. The schemas in [`schemas/`](../schemas) give editors autocompletion and checking via the `yaml-language-server` comment at the top of each file. `npm test` validates every pack.
