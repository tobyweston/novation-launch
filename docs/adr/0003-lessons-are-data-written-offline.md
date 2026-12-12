# Lessons are schema-checked data written offline; no AI at runtime

Lessons, Genre Cards and Lesson Pack manifests are YAML files checked against a schema. They are written ahead of time with LLM help, researched from existing material (guides, YouTube, music theory), checked on the real Device, and committed. The app never calls an AI service, so it works offline and anyone running it needs no API keys or accounts. Because each Step declares how it is completed (Detected, Self-Tick or Applied), the app can check progress against the Device, and the content belongs to no programming language.

## Consequences

- Every Lesson records its Firmware Target and the Sound Pack it needs (factory sounds at first, downloadable packs with links later).
- A live AI tutor, if one is ever added, would be optional and bring-your-own-key.
