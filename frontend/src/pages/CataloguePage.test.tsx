import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '../services/api'
import { bookPageFixture, emptyBookPageFixture } from '../test/fixtures'
import { CataloguePage } from './CataloguePage'

vi.mock('../services/books', () => ({
  searchBooks: vi.fn(),
}))

vi.mock('../services/subjects', () => ({
  listSubjects: vi.fn().mockResolvedValue([]),
}))

import { searchBooks } from '../services/books'

const searchBooksMock = vi.mocked(searchBooks)

function renderPage() {
  return render(
    <MemoryRouter>
      <CataloguePage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  searchBooksMock.mockReset()
})

describe('CataloguePage', () => {
  it('shows a loading state, then the books returned by the API', async () => {
    let resolvePage!: (value: typeof bookPageFixture) => void
    searchBooksMock.mockReturnValue(
      new Promise<typeof bookPageFixture>((resolve) => {
        resolvePage = resolve
      }),
    )

    renderPage()
    expect(screen.getByRole('status', { name: /loading books/i })).toBeInTheDocument()

    resolvePage(bookPageFixture)

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Database System Concepts' }),
    ).toBeInTheDocument()
    expect(screen.getByText('2 of 3 copies available')).toBeInTheDocument()
  })

  it('shows an empty state when nothing matches', async () => {
    searchBooksMock.mockResolvedValue(emptyBookPageFixture)

    renderPage()

    expect(await screen.findByText('No books match your search')).toBeInTheDocument()
  })

  it('shows an error state and retries the request', async () => {
    searchBooksMock.mockRejectedValueOnce(
      new ApiError(409, 'DATA_CONFLICT', 'The request conflicts with existing data.'),
    )
    searchBooksMock.mockResolvedValueOnce(bookPageFixture)

    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'The request conflicts with existing data.',
    )

    await userEvent.setup().click(screen.getByRole('button', { name: /try again/i }))

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Database System Concepts' }),
    ).toBeInTheDocument()
    expect(searchBooksMock).toHaveBeenCalledTimes(2)
  })
})
