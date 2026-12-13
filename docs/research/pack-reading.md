# Reading the loaded Pack

## Sources

- [circuit-tracks-tools, SysEx file protocol](https://github.com/namirsab/circuit-tracks-tools/blob/main/docs/sysex-file-protocol.md)
  by namirsab (MIT licence), reverse-engineered from Novation Components. We wrote our own code from
  its description.
- A read from a real Circuit Tracks on 2026-12-12, kept as `src/test/fixtures/circuit-tracks-pack.hex`.

## The messages the app uses

All start `F0 00 20 29 01 64 03` and end `F7`.

| Send       | Reply                                                                           |
| ---------- | ------------------------------------------------------------------------------- |
| `40`       | `04 …` acknowledgement                                                          |
| `0B 01`    | `0B 01 01`                                                                      |
| `09 01 00` | `09 01 …`                                                                       |
| `0B 02`    | `0B 02 01`, then `0C 02 <slot> "00_PACK0"`                                      |
| `0B 05 00` | `0B 05 00 40 00`, then 64 × `0C 05 <slot high> <slot low> "00_HouseKickA3.wav"` |
| `41`       | close                                                                           |

## Checked again

2026-12-13, firmware version bytes `01 01 23 06`, from the app in Chrome: `PACK0`, 64 samples named,
factory sounds, with a Components tab open on its new-Pack screen. The [Device check](../device-checks.md) page repeats this after a firmware update.
Used by the Pack line on music Lessons and the pad names under the photo.

The `40` and `41` commands are each answered by two messages: the `04 …` above, and before it a
`F0 00 20 29 01 64 08 00 F7` whose meaning we don't know.

## Not checked

- With a microSD card holding several Packs, whether `0B 02` names the one in use (needs a card).
- What happens if Components is reading at the same time.
