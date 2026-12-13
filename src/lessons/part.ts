/** The share of a Lesson's finished track that one Step adds, so it can be heard by itself. */
import type { Step, Target } from './schema.ts'

type Wanted = { track: string; pattern?: number; from: number; to: number }

function parse(text: string): Wanted {
  const [, track, pattern, from, to] = /^([a-z]+-\d)(?:\/(\d))?(?:@(\d+)-(\d+))?$/.exec(text)!
  return {
    track: track!,
    ...(pattern ? { pattern: Number(pattern) } : {}),
    from: Number(from ?? 1),
    to: Number(to ?? 32),
  }
}

export function partOf(target: Target, step: Step): Target | undefined {
  const names = step.hear ?? (step.highlight ?? []).filter((id) => /^(drum|synth)-\d$/.test(id))
  const wanted = names.map(parse)
  const drums = target.drums.flatMap((drum) => {
    const want = wanted.find((w) => w.track === `drum-${drum.track}`)
    if (!want) return []
    const hits = drum.hits.filter((h) => {
      const at = typeof h === 'number' ? h : h.step
      return at >= want.from && at <= want.to
    })
    return hits.length ? [{ ...drum, hits }] : []
  })
  const synths = target.synths.flatMap((synth) => {
    const want = wanted.find((w) => w.track === `synth-${synth.track}`)
    if (!want) return []
    const patterns = want.pattern ? synth.chain.slice(want.pattern - 1, want.pattern) : synth.chain
    const chain = patterns.map((p) => ({
      ...p,
      notes: p.notes.filter((n) => n.step >= want.from && n.step <= want.to),
    }))
    return chain.some((p) => p.notes.length) ? [{ ...synth, chain }] : []
  })
  return drums.length || synths.length ? { ...target, drums, synths } : undefined
}
