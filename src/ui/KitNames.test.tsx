import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { factorySamples } from '../device/factorySamples.ts'
import { createEmulator } from '../emulator/emulator.ts'
import { testCatalog } from '../test/catalog.ts'
import { App } from './App.tsx'
import { KitNames } from './KitNames.tsx'

const pack = { name: 'PACK0', samples: [...factorySamples] }

describe('KitNames', () => {
  it('lays out the sample names on pads 17–32 and marks what the example uses', () => {
    render(<KitNames pack={pack} example={[{ track: 1, sample: 0 }]} />)
    const pads = within(screen.getByRole('list')).getAllByRole('listitem')
    expect(pads).toHaveLength(16)
    expect(pads[0]).toHaveTextContent('17')
    expect(pads[0]).toHaveAttribute('title', 'HouseKickA3')
    expect(pads[0]).toHaveTextContent('Drum 1')
    expect(pads[1]).not.toHaveTextContent('Drum')
  })

  it('steps through pages like the Device’s arrows', async () => {
    const user = userEvent.setup()
    render(<KitNames pack={pack} example={[]} />)
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Next page' }))
    expect(screen.getByTitle('TechnoKickA3')).toHaveTextContent('17')
    await user.click(screen.getByRole('button', { name: 'Previous page' }))
    expect(screen.getByTitle('HouseKickA3')).toHaveTextContent('17')
  })

  it('pages through all 64 samples', async () => {
    render(<KitNames pack={pack} example={[]} />)
    await userEvent.setup().click(screen.getByRole('button', { name: '2' }))
    expect(screen.getByTitle('TechnoKickA3')).toHaveTextContent('17')
  })
})

describe('the Pack on a lesson page', () => {
  const open = async (lesson: string) => {
    const device = createEmulator({ autoClock: false })
    await device.connect()
    window.location.hash = `#/lesson/${lesson}`
    render(<App catalog={testCatalog()} device={device} />)
  }

  it('says which sounds are loaded on a lesson that makes music', async () => {
    await open('house-beat')
    expect(await screen.findByText('factory sounds')).toBeInTheDocument()
    expect(screen.getByText(/PACK0/)).toBeInTheDocument()
  })

  it('says nothing on a lesson that makes no music', async () => {
    await open('first')
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(screen.queryByText('factory sounds')).toBeNull()
  })
})
