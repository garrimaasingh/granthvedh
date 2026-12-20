import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '../../services/api'
import { authorFixture, bookDetailFixture, subjectFixture } from '../../test/fixtures'
import { BookFormPage } from './BookFormPage'

vi.mock('../../services/books', () => ({
  createBook: vi.fn(),
  updateBook: vi.fn(),
  getBook: vi.fn(),
  searchBooks: vi.fn(),
}))

vi.mock('../../services/authors', () => ({
  listAuthors: vi.fn().mockResolvedValue([authorFixture]),
}))

vi.mock('../../services/subjects', () => ({
  listSubjects: vi.fn().mockResolvedValue([subjectFixture]),
}))

import { createBook } from '../../services/books'

const createBookMock = vi.mocked(createBook)

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/books/new']}>
      <Routes>
        <Route path="/admin/books/new" element={<BookFormPage />} />
        <Route path="/admin/books/:bookId/edit" element={<div>Edit target</div>} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('BookFormPage', () => {
  it('requires a title before calling the API', async () => {
    const user = userEvent.setup()
    renderPage()

    await user.click(screen.getByRole('button', { name: /create book/i }))

    expect(screen.getByText('Title is required.')).toBeInTheDocument()
    expect(createBookMock).not.toHaveBeenCalled()
  })

  it('creates a book through the API and navigates to its edit page', async () => {
    createBookMock.mockResolvedValue({ ...bookDetailFixture, id: 'new-book' })
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByLabelText(/^title/i), 'Database System Concepts')
    await user.selectOptions(screen.getByLabelText(/^subject/i), subjectFixture.id)
    await user.selectOptions(screen.getByLabelText(/add author/i), authorFixture.id)
    await user.click(screen.getByRole('button', { name: /create book/i }))

    expect(createBookMock).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Database System Concepts',
        subject_id: subjectFixture.id,
        author_ids: [authorFixture.id],
      }),
    )
    expect(await screen.findByText('Edit target')).toBeInTheDocument()
  })

  it('shows an API conflict returned by the backend', async () => {
    createBookMock.mockRejectedValue(
      new ApiError(409, 'ISBN_ALREADY_EXISTS', 'A book with this ISBN already exists'),
    )
    const user = userEvent.setup()
    renderPage()

    await user.type(screen.getByLabelText(/^title/i), 'Duplicate ISBN Book')
    await user.click(screen.getByRole('button', { name: /create book/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A book with this ISBN already exists',
    )
    expect(screen.getByText('ISBN_ALREADY_EXISTS')).toBeInTheDocument()
  })
})
