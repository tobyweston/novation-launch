# Browser app in TypeScript and React, using Web MIDI, with no backend

The app is a static web app written in TypeScript and React (built with Vite). It talks to the Device through Web MIDI with SysEx, and it is hosted on GitHub Pages. Novation Components shows that a browser can reach everything the Device exposes, so the web costs us no hardware capability. TypeScript was picked over Kotlin, the author's usual language, because the app is mostly UI plus browser APIs: both have first-class TypeScript types, and AI tools write TypeScript and React most reliably.

## Considered Options

- **Kotlin/JS with React wrappers.** Rejected: browser MIDI and audio bindings would have to be written by hand, the tooling is thinner, and fewer people could contribute.
- **Kotlin Multiplatform with Compose (Wasm).** Rejected for now. This is the route to revisit if native iPad or desktop apps with CoreMIDI become a goal.

## Consequences

- Only Chromium browsers and Firefox can run it. Safari and every iOS browser are out, because WebKit has no Web MIDI.
- All MIDI goes through the Device Adapter, so the app can later be wrapped in Tauri for native MIDI without a rewrite.
