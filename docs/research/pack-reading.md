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

## Not checked

- With a microSD card holding several Packs, whether `0B 02` names the one in use.
- What happens if Components is reading at the same time.
