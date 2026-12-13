/**
 * Sound Packs to suggest beside a track build's "About the track" Step, and on Steps marked
 * `suggestPacks`. Checked 2026-12-13; Novation's Packs are described as Components describes them.
 * The loading instructions come from Novation's "Managing your data on the Circuit Tracks"
 * (https://userguides.novationmusic.com/hc/en-gb/articles/26207162875922) and "Circuit Tracks
 * Components guide" (https://support.novationmusic.com/hc/en-gb/articles/360020976619).
 */
export type RecommendedPack = {
  name: string
  by: string
  url: string
  cost: string
  /** Shown with a "$". */
  paid?: boolean
  about: string
  /** "pack" is sent to the Device as it is; "samples" are WAV files to add to a Pack first. */
  format: 'pack' | 'samples'
}

/** A Pack that ships in Components' "Novation Packs" list. */
function inComponents(name: string, id: number, about: string): RecommendedPack {
  return {
    name,
    by: 'Novation',
    url: `https://components.novationmusic.com/circuit-tracks/packs/factory-packs/${id}`,
    cost: 'Listed in Components, nothing to download',
    about,
    format: 'pack',
  }
}

const synthwave = inComponents(
  'Synthwave',
  489,
  '80s drums, bass and sawtooth leads, with eight demo Projects.',
)
const shadowChild = inComponents('Shadow Child', 315, 'Massive sounds from a house producer.')
const shawnRudiman = inComponents(
  'Shawn Rudiman Circuit Pack',
  402,
  'From a Detroit-influenced techno and house producer.',
)
const peakSamples = inComponents(
  'Peak Sample Pack',
  399,
  'Electronic kicks, snares and hats made on Novation’s Peak synth.',
)
const postIndustrial = inComponents(
  'Post Industrial Punch Circuit Pack',
  400,
  'Tough techno kicks, snares, hats and percussion.',
)
const dlr = inComponents('DLR / Sofa Sound', 282, 'A drum and bass Pack, with gritty full basses.')

const gabesOneShots: RecommendedPack = {
  name: 'Ultimate One-Shot Pack',
  by: 'Gabe Miller Music',
  url: 'https://gabemiller.gumroad.com/l/GabeOneShots',
  cost: 'Pay what you want, with a small minimum',
  paid: true,
  about: 'Over 200 samples: kicks, snares, hats, effects, basses, leads and pads.',
  format: 'samples',
}

/** By Lesson genre. */
export const recommendedPacks: Record<string, RecommendedPack[]> = {
  'synth-pop-80s': [synthwave, gabesOneShots],
  'house-909': [shadowChild, shawnRudiman, gabesOneShots],
  'electro-808': [peakSamples, postIndustrial, gabesOneShots],
  'drum-and-bass': [dlr, gabesOneShots],
}
