import { render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '../services/api'
import { bookDetailFixture } from '../test/fixtures'
import { BookDetailPage } from './BookDetailPage'

vi.mock('../services/books', () => ({
  getBook: vi.fn(),
  searchBooks: vi.fn(),
}))

import { getBook } from '../services/books'

const getBookMock = vi.mocked(getBook)

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/books/book-1']}>
      <Routes>
        <Route path="/books/:bookId" element={<BookDetailPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  getBookMock.mockReset()
})

describe('BookDetailPage', () => {
  it('renders metadata, availability and copy locations', async () => {
    getBookMock.mockResolvedValue(bookDetailFixture)

    renderPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: bookDetailFixture.title }),
    ).toBeInTheDocument()
    expect(screen.getByText('Abraham Silberschatz')).toBeInTheDocument()
    expect(screen.getByText('2 of 3 copies available')).toBeInTheDocument()
    expect(screen.getByText('Central Library')).toBeInTheDocument()
    expect(screen.getByText('Rack B4')).toBeInTheDocument()
    expect(screen.getByText('Shelf 3')).toBeInTheDocument()
    expect(screen.getByText('Available')).toBeInTheDocument()
    expect(screen.getByText('Processing')).toBeInTheDocument()
    expect(screen.getByText('Not shelved yet')).toBeInTheDocument()
  })

  it('renders a typed error state when the API fails', async () => {
    getBookMock.mockRejectedValue(
      new ApiError(404, 'BOOK_NOT_FOUND', "Book 'missing' was not found"),
    )

    renderPage()

    expect(await screen.findByRole('alert')).toHaveTextContent("Book 'missing' was not found")
    expect(screen.getByText(/error code: book_not_found/i)).toBeInTheDocument()
  })
})
