# Landing page hero video: production plan

Follows the "Product video production" section of the [UX redesign brief](ux-redesign-brief.md).

## Status

**In use (prototype), 2026-12-12.** The landing page plays a 16-second loop made from draft 4
below, upscaled locally from 480p because the native 1080p final could not be paid for (see
[Production record](#production-record)). It is built from Novation's photos and is for the
private prototype only.

Generation needs the full Higgsfield connector (setup: https://higgsfield.ai/mcp?tab=claude);
the read-only "Higgsfield AI" directory connector can only list models and check credits.

## Approach

Text-only generation invents a groovebox that looks roughly right and is wrong in the details
(knob count, pad grid, labels, logo), so the video is generated from reference photos.

- **References:** Novation's own product shots (2400×2400, dark grey background) plus one retailer
  three-quarter shot with real lighting. They are kept out of git in `.hero-refs/`, with a
  numbered contact sheet at `.hero-refs/candidates.jpg`. Decision (2026-12-12): use them for a
  **private prototype**. They are Novation's images and are not licensed to us: get permission,
  or replace them with our own photos, before any public release. Uploading them to Higgsfield
  is part of that private use.
- **Model:** Seedance 2.5, mode `omni_reference`, photos as `image_references` (up to 30).
- **Draft first:** generate at 480p (`draft: true`), check it, then finalise the chosen draft at
  1080p with `draft_job_id`.
- **No model audio:** `generate_audio: false`. The page plays the hero muted.

Fallback if the device keeps coming out wrong: macro shots that never show the whole panel
(glowing pads, a hand on a knob, shallow focus). Failing that, keep the animated pad grid.

## References chosen (2026-12-12)

From the contact sheet, prepared as 2048 px JPEGs on dark grey in `.hero-refs/selected/`:

| #   | File                           | Source                          | Why                           |
| --- | ------------------------------ | ------------------------------- | ----------------------------- |
| 2   | `2-three-quarter-left-lit.jpg` | Andertons (Novation press shot) | Real lighting on the pads     |
| 5   | `5-straight-top.jpg`           | Novation product page           | Exact layout of every control |
| 6   | `6-left-top.jpg`               | Novation product page           | Three-quarter angle, left     |
| 7   | `7-right-top.jpg`              | Novation product page           | Three-quarter angle, right    |
| 8   | `8-front-top.jpg`              | Novation product page           | Low front angle               |
| 10  | `10-straight-front.jpg`        | Novation product page           | Knob heights in profile       |

Left out: the sides, rear and back views, which the shot never shows.

## Style reference

Novation's own "Circuit Tracks – Introduction" video (on the product page, 59 s) is the
inspiration, not something to copy: a desaturated, almost monochrome world of grey concrete and
soft daylight, the device at a low angle on a stone block, and colour only from the lit pads
(pink, violet, cyan). Bold white type is laid over it; our page sets its own type, so the video
has none.

## What the device looks like (check every take against this)

- Matte black rectangular body, no screen.
- "CIRCUIT TRACKS" printed top left, Novation logo (a white square badge) top right.
- 10 knobs in two staggered rows across the top: Master Volume at the far left, the eight Macro
  knobs, Master Filter at the far right of the lower row. Small coloured LEDs under the Macros.
- A row of small rectangular buttons under the knobs, then the track buttons.
- A 4 × 8 grid of square rubber pads, lit from inside; usually the top two rows cyan/blue and the
  bottom two violet/pink.
- A column of buttons down each side of the pads; Record (red dot) and Play (green triangle) at
  the bottom right.

## Shot and prompt

One continuous 10-second shot, 21:9 (crops cleanly to 16:9), designed to loop.

**Parameters:** model `seedance_2_5`, `mode: omni_reference`, `duration: 10`,
`aspect_ratio: 21:9`, `resolution: 480p` (draft), `generate_audio: false`,
`bitrate_mode: high` on the final.

**Prompt:**

> Cinematic product film of the Novation Circuit Tracks groovebox exactly as in the reference
> images: matte black body, ten knobs in two staggered rows, a 4 by 8 grid of glowing square
> pads, side button columns, no screen; nothing added or removed. A desaturated, near-monochrome
> world: the device rests at a low angle on a block of grey concrete, soft overcast light, deep
> shadow, faint haze. The only colour comes from the pads, which pulse in a steady four-on-the-
> floor rhythm in cyan, violet and pink, light spilling onto the concrete. Slow, smooth camera
> glide low across the pad grid towards the rightmost knob; a hand enters and slowly turns that
> knob. Shallow depth of field, anamorphic feel, calm and premium. No text, no graphics, no
> people's faces. Ends on a still three-quarter view of the whole device glowing in the dark.

**Reject a take with:** extra or missing knobs; pads not 4 × 8; any screen; wrong or warped
logo or lettering; warped hands; flicker.

## Delivery

- Trim to a seamless loop of 8 to 10 seconds.
- Encode `hero.webm` (VP9) and `hero.mp4` (H.264, for Safari), each under 4 MB, 1920 wide,
  no audio track, and a `hero-poster.jpg` from the final frame.
- Put them in `public/media/` and set `heroVideo` in `src/ui/heroMedia.ts`.
- Record in this file: model, date, prompt, draft and final job ids, and the source photos used.

The landing page already handles the rest: it shows the poster and skips playback under reduced
motion, offers a pause control, and falls back to the animated pad grid if the video fails to load.

## Production record

Generated on 2026-12-12 with **Seedance 2.5** (`seedance_2_5`, `mode: omni_reference`) on Higgsfield,
21:9, no audio, paid with the 3-day trial's unlimited generations (they ended 2026-12-15). The six
reference photos listed above were uploaded as `image_references`.

The account had 10 credits. A 480p draft lists at 30 credits for 10 s and 60 for 20 s; the 1080p
final of a 20 s draft lists at 320. The trial's unlimited generations covered the drafts but not
the 1080p final, and the account had no free 1080p upscale.

| Draft | Job id                                 | Length | Result                                                                                    |
| ----- | -------------------------------------- | ------ | ----------------------------------------------------------------------------------------- |
| 1     | `50cf9f8f-0927-4b7f-a6b5-818fe5f15ee2` | 10 s   | Prompt above. Device right; camera nearly static; ends with the hand in shot, so no loop. |
| 2     | `2a028761-7098-4dcc-90f2-de6ed5a1ecbb` | 10 s   | Hand enters and leaves; loops with a crossfade. Too static, too short.                    |
| 3     | `f2b06287-95d2-4969-b44d-9cd38d2228d1` | 20 s   | Five shots with close-ups; loops cleanly. Wide shot locked off, device on a stand.        |
| 4     | `5845feb6-733f-46bd-bbc2-722a2186f5ea` | 20 s   | **Used.** Orbiting wide shot, device flat. Shot 5 repeats shot 1, so the loop is 0–16 s.  |

**Draft 4 prompt:**

> Seamless looping multi-shot product film of the Novation Circuit Tracks groovebox exactly as in
> the reference images: matte black body, ten knobs in two staggered rows, a 4 by 8 grid of
> glowing square rubber pads, side button columns, white square Novation badge, no screen; nothing
> added or removed. The device lies flat on top of a block of grey concrete, no stand.
> Desaturated, near-monochrome world of grey concrete, soft overcast light, deep shadow, faint
> haze; the only colour comes from the pads glowing cyan, violet and pink, pulsing gently in a
> steady rhythm. Clean hard cuts between shots, all on the same device on the same concrete block.
> Shot 1 (0-4 s): low wide shot, the camera smoothly orbits around the device from its front-left
> three-quarter view towards the front, a slow continuous rotating pan with gentle parallax on the
> concrete. Shot 2 (4-8 s): extreme macro close-up of the glowing pads, very shallow depth of
> field, slow slide across the rows of square pads as they light up in sequence. Shot 3 (8-12 s):
> close-up of the rightmost knob, a hand slowly turns it, the small LED beneath it glowing. Shot 4
> (12-16 s): low macro glide along the front edge past the side buttons to the red record and
> green play buttons, pads glowing softly out of focus behind. Shot 5 (16-20 s): low wide shot,
> the camera smoothly orbits in from the left and settles exactly on the front-left three-quarter
> view where shot 1 begins, device alone, no hand, so the last frame matches the first frame and
> the motion flows into shot 1. Anamorphic feel, calm and premium. No text overlays, no graphics,
> no faces.

**What it shows:** an orbiting wide shot (0–4 s), a pad macro (4–8 s), a black-gloved hand turning
the Master Filter knob (8–12 s) and a macro of the Record and Play buttons (12–16 s), then back to
the start. Known flaws: small printed labels are garbled in the close-ups, and the wide shot
views the device from the side, knobs to the right.

**Delivery:** the 480p draft (992×432, 24 fps) trimmed to 0–16 s and upscaled with ffmpeg
(`scale=1920:836:flags=lanczos,unsharp=5:5:0.6`), then encoded two-pass:
`hero.webm` VP9 at 1.7 Mbit/s (3.4 MB), `hero.mp4` H.264 High at 1.8 Mbit/s (3.6 MB), no audio,
and `hero-poster.jpg` from frame 0, the frame the loop opens on. Drafts and the upscaled master
are kept in the git-ignored `.hero-refs/drafts/` and `.hero-refs/final/`.

**To replace with native 1080p:** with at least 320 credits, finalise job `5845feb6…` at 1080p
(`draft_job_id`, resending the prompt and references; drafts can be finalised within seven days
of 2026-12-12), trim to 0–16 s and re-encode as above.
