import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { SearchBar } from './SearchBar'

describe('SearchBar', () => {
  it('reports typed text through onChange', () => {
    const onChange = vi.fn()
    render(<SearchBar value="" onChange={onChange} />)

    fireEvent.change(screen.getByRole('searchbox', { name: /search books/i }), {
      target: { value: 'normalization' },
    })

    expect(onChange).toHaveBeenCalledWith('normalization')
  })

  it('clears the current value', async () => {
    const onChange = vi.fn()
    render(<SearchBar value="sql joins" onChange={onChange} />)

    await userEvent.setup().click(screen.getByRole('button', { name: /clear search/i }))

    expect(onChange).toHaveBeenCalledWith('')
  })
})
