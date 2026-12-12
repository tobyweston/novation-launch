# Image credits and rights

Third-party images in this repository are **not** covered by the project's licences (Apache 2.0
for code, CC BY-SA 4.0 for lesson content). They belong to their owners.

| File                                                    | What                                                                                             | Source                                                                                                                                      | Owner                                                                            | Status                         |
| ------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- | ------------------------------ |
| `public/media/circuit-tracks-top.jpg`                   | Top-down photo of the Circuit Tracks, used on the panel reference, lesson and MIDI capture pages | Novation product page, image "Circuit Tracks Straight Top" (2400 × 2400), cropped to the device, resized to 1600 wide, flattened onto black | Focusrite Audio Engineering Ltd. (Novation)                                      | No licence granted. See below. |
| `public/media/circuit-tracks-back.jpg`                  | Rear photo of the Circuit Tracks, used on lesson steps about cables and power                    | Novation product page, image "Circuit Tracks Back" (2400 × 2400), cropped to the back panel, resized to 1600 wide, flattened onto black     | Focusrite Audio Engineering Ltd. (Novation)                                      | No licence granted. See below. |
| `public/media/screens/`                                 | Screenshots of Novation Components, shown beside lesson steps                                    | Screenshots of components.novationmusic.com with the project owner’s Circuit Tracks connected, cropped to the part each step needs          | Focusrite Audio Engineering Ltd. (Novation) owns the interface shown             | No licence granted. See below. |
| `public/media/hero.webm`, `hero.mp4`, `hero-poster.jpg` | Landing page hero video                                                                          | Generated with Seedance 2.5 on Higgsfield, using Novation and Andertons product photos as references (see [hero-video.md](hero-video.md))   | Generated output; depicts Novation's product and was made from Novation's images | Check before public release.   |

## What we checked (2026-12-12)

- **Novation's terms:** the site's [Terms and Conditions](https://novationmusic.com/terms-conditions)
  cover sales only and grant no licence for site images; product images are described as for
  illustrative purposes. No separate website terms of use were found.
- **Press resources:** Novation's [Press page](https://novationmusic.com/press) directs press
  enquiries and resources to a form or press@focusrite.com. No public media kit with usage terms
  was found; Focusrite's brand portal is not publicly browsable.
- **Free alternatives:** Wikimedia Commons and Openverse (which indexes Flickr and other Creative
  Commons sources) have no photos of the Circuit Tracks, only of the original Circuit (2015) and the
  Circuit Mono Station, which are different products with different panels.

So the photos are used without a licence, by decision of the project owner, while permission is
sought.

## To resolve before a public release

1. Ask Novation for permission via press@focusrite.com (or the Press page form): name the images,
   say how they're used (a free, independent learning app; panel reference and hero video) and ask
   for any credit wording they require.
2. If permission isn't given, replace the photos with ones we take of our own Circuit Tracks
   (top-down, even light, pads lit), and regenerate or remove the hero video. The pages that show it
   only need `PHOTO` and the spots in `src/panel/circuitTracksPhoto.ts` re-measured.

The app's own drawing of the panel, which needed no licence, has been removed (see
[ADR 0008](adr/0008-panel-view-is-a-product-photo.md)). It is `src/ui/PanelView.tsx` in commit
`53a4ba0` if it is ever wanted back.
