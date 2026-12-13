/**
 * What a piece of instruction text names on the Device: pads, with the label the text gives them
 * ("pad 19 (F)"), and other Controls written in bold ("**Step Page**"). The Lesson's own words are
 * the source, because what a pad means depends on the view the Device is in.
 */
import type { PanelMap } from '../panel/panelMap.ts'
import { SCALE_NAMES } from '../panel/views.ts'

export type Mentions = {
  /** Control names to light on the photo. */
  controls: string[]
  /** What to write on a lit pad, by Control name. */
  labels: Record<string, string>
}

const NOTE = /^(?:low |high )?([A-G](?:#|♭)?)$/
/** A label worth writing on a pad, or `undefined` for a description such as "the fifth pad". */
function padLabel(text: string): string | undefined {
  const note = NOTE.exec(text.trim())
  if (note) return note[1]
  const name = text.trim().replace(/ minor$| major$/, (end) => end.replace(/ m/, ' M'))
  if (SCALE_NAMES.includes(name)) return name
  return /^pattern \d+$/i.test(text.trim()) ? text.trim() : undefined
}

/** "1, 5 and 9", "3–4" or "1, 3, 5 … 15" as numbers. */
function numbers(list: string): number[] {
  const out: number[] = []
  let joiner = ''
  for (const [, sep, digits] of list.matchAll(/(\D*?)(\d+)/g)) {
    joiner = sep!
    const n = Number(digits)
    const last = out.at(-1)
    if (last !== undefined && /[–-]/.test(joiner)) {
      for (let i = last + 1; i <= n; i++) out.push(i)
    } else if (last !== undefined && joiner.includes('…')) {
      const gap = last - (out.at(-2) ?? last - 1)
      for (let i = last + gap; i <= n; i += gap) out.push(i)
    } else out.push(n)
  }
  return out
}

const PADS = /\bpads?[:,]?\s+(\d+(?:\s*(?:,\s*and|,|and|–|-|…)\s*\d+)*)(?:\s*\(([^()]*)\))?/gi
const LABEL_FIRST = /([A-Z][\w♭#]*(?: [A-Z]\w*)?)\s+\(pads?\s+(\d+)\)/g
const PAD_FOR = /\bpad\s+(\d+)\s+for\s+([A-Z][a-z]+(?: [A-Z][a-z]+)?)/g

export function findMentions(markdown: string, map: PanelMap): Mentions {
  const controls = new Set<string>()
  const labels: Record<string, string> = {}
  const plain = markdown.replace(/\*\*/g, '')
  const secondPage = /\bsteps 17\s*[–-]\s*32\b/i.test(plain)
  const label = (pad: number, text: string | undefined) => {
    const value = text === undefined ? undefined : padLabel(text)
    if (value) labels[`pad-${pad}`] = value
  }

  for (const [, list, aside] of plain.matchAll(PADS)) {
    const pads = numbers(list!).filter((n) => n >= 1 && n <= 32)
    const names = aside?.split(/\s*(?:,\s*and|,|\band\b)\s*/) ?? []
    pads.forEach((pad, i) => {
      controls.add(`pad-${pad}`)
      // On the second Step Page the same pad stands for a step sixteen later.
      if (secondPage && pad <= 16) labels[`pad-${pad}`] = String(pad + 16)
      if (names.length === pads.length) label(pad, names[i])
    })
  }
  for (const [, name, pad] of plain.matchAll(LABEL_FIRST)) label(Number(pad), name)
  for (const [, pad, name] of plain.matchAll(PAD_FOR)) label(Number(pad), name)

  for (const [, bold] of markdown.matchAll(/\*\*([^*]+)\*\*/g)) {
    const found = map.controls.find((c) => c.label.toLowerCase() === bold!.trim().toLowerCase())
    if (found) controls.add(found.id)
  }
  return { controls: [...controls], labels }
}
