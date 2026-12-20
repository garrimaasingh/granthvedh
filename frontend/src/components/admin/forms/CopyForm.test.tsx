import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { shelfFixture } from '../../../test/fixtures'
import { CopyForm } from './CopyForm'

const shelfOption = {
  shelf: shelfFixture,
  path: 'Central Library › Computer Science › Rack B4 › Shelf 3',
}

describe('CopyForm', () => {
  it('requires a shelf before a copy can be marked available', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <CopyForm
        copy={null}
        shelfOptions={[]}
        busy={false}
        onSubmit={onSubmit}
        onCancelEdit={() => {}}
      />,
    )

    await user.type(screen.getByLabelText(/accession number/i), 'ACC-1')
    await user.selectOptions(screen.getByLabelText(/^status/i), 'available')
    await user.click(screen.getByRole('button', { name: /register copy/i }))

    expect(
      screen.getByText('Assign a shelf before marking a copy as available.'),
    ).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits a shelved available copy', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(
      <CopyForm
        copy={null}
        shelfOptions={[shelfOption]}
        busy={false}
        onSubmit={onSubmit}
        onCancelEdit={() => {}}
      />,
    )

    await user.type(screen.getByLabelText(/accession number/i), 'ACC-2')
    await user.selectOptions(screen.getByLabelText(/^shelf/i), shelfFixture.id)
    await user.selectOptions(screen.getByLabelText(/^status/i), 'available')
    await user.click(screen.getByRole('button', { name: /register copy/i }))

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        accessionNumber: 'ACC-2',
        shelfId: shelfFixture.id,
        status: 'available',
      }),
    )
  })
})
