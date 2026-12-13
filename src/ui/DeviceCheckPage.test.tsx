import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it } from 'vitest'
import { testCatalog } from '../test/catalog.ts'
import { createFakeDevice } from '../test/fakeDevice.ts'
import { App } from './App.tsx'

beforeEach(() => localStorage.clear())

const open = () => {
  const device = createFakeDevice('connected')
  window.location.hash = '#/check'
  render(<App catalog={testCatalog()} device={device} />)
  return device
}
const row = (name: RegExp) => within(screen.getByRole('listitem', { name }))

describe('the Device check page', () => {
  it('judges what it hears while listening', async () => {
    const user = userEvent.setup()
    const device = open()
    const filter = row(/Master Filter/)
    await user.click(filter.getByRole('button', { name: 'Listen' }))
    device.receive({ type: 'cc', channel: 16, controller: 74, value: 3 })
    await user.click(filter.getByRole('button', { name: 'Done' }))
    expect(filter.getByRole('status')).toHaveTextContent('Yes. 1 CC 74 messages')
  })

  it('points out an answer that differs from last time', async () => {
    open()
    const kit = row(/does a playing loop change/)
    await userEvent.setup().click(kit.getByRole('button', { name: 'No' }))
    expect(kit.getByText(/Changed: on/)).toHaveTextContent('the answer was yes')
  })
})
