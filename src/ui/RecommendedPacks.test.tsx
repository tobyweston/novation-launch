import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { createEmulator } from '../emulator/emulator.ts'
import type { Lesson } from '../lessons/schema.ts'
import { testCatalog } from '../test/catalog.ts'
import { App } from './App.tsx'

/** Opens a test Lesson with some of it changed. */
function open(id: string, change: (lesson: Lesson) => Partial<Lesson>) {
  const catalog = testCatalog()
  const lesson = catalog.lessons[id]!
  catalog.lessons[id] = { ...lesson, ...change(lesson) }
  window.location.hash = `#/lesson/${id}`
  render(<App catalog={catalog} device={createEmulator({ autoClock: false })} />)
}

const asTrackBuild = () => ({ kind: 'track-build' as const, genre: 'synth-pop-80s' })
const trigger = { name: 'Getting the sound' }
// jsdom doesn't hide a closed dialog from role queries, so ask it directly.
const isOpen = () => document.querySelector('dialog')!.open

describe('recommended Packs', () => {
  it('pops up on an introduction with no picture, marking the paid Pack', async () => {
    const user = userEvent.setup()
    open('third', asTrackBuild)
    expect(isOpen()).toBe(false)
    await user.click(screen.getByRole('button', trigger))
    const dialog = within(screen.getByRole('dialog', trigger))
    expect(dialog.getByRole('link', { name: /Ultimate One-Shot Pack/ })).toHaveAttribute(
      'href',
      'https://gabemiller.gumroad.com/l/GabeOneShots',
    )
    expect(dialog.getAllByRole('img', { name: 'Paid' })).toHaveLength(1)
    await user.click(dialog.getByRole('button', { name: 'Close' }))
    expect(isOpen()).toBe(false)
  })

  it('offers Packs that suit the genre on a Step that asks for them', async () => {
    open('house-beat', (lesson) => ({
      genre: 'drum-and-bass',
      steps: lesson.steps.map((step) => ({ ...step, suggestPacks: true })),
    }))
    await userEvent.setup().click(screen.getByRole('button', trigger))
    expect(screen.getByRole('link', { name: /DLR/ })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Synthwave/ })).toBeNull()
  })

  it('stays away from an introduction that lights up Controls', () => {
    open('first', asTrackBuild)
    expect(screen.queryByRole('button', trigger)).toBeNull()
  })
})
