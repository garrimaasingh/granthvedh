import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ApiError } from '../../services/api'
import { authorFixture } from '../../test/fixtures'
import { AuthorsAdminPage } from './AuthorsAdminPage'

vi.mock('../../services/authors', () => ({
  listAuthors: vi.fn(),
  createAuthor: vi.fn(),
  updateAuthor: vi.fn(),
  deleteAuthor: vi.fn(),
}))

import { createAuthor, deleteAuthor, listAuthors } from '../../services/authors'

const listAuthorsMock = vi.mocked(listAuthors)
const createAuthorMock = vi.mocked(createAuthor)
const deleteAuthorMock = vi.mocked(deleteAuthor)

function renderPage() {
  return render(
    <MemoryRouter>
      <AuthorsAdminPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AuthorsAdminPage', () => {
  it('lists authors loaded from the API', async () => {
    listAuthorsMock.mockResolvedValue([authorFixture])

    renderPage()

    expect(await screen.findByText('Abraham Silberschatz')).toBeInTheDocument()
  })

  it('creates an author through the API and reloads the list', async () => {
    listAuthorsMock.mockResolvedValue([])
    createAuthorMock.mockResolvedValue(authorFixture)
    const user = userEvent.setup()

    renderPage()

    await user.type(await screen.findByLabelText(/author name/i), 'Abraham Silberschatz')
    await user.click(screen.getByRole('button', { name: /add author/i }))

    expect(createAuthorMock).toHaveBeenCalledWith({
      name: 'Abraham Silberschatz',
      bio: null,
    })
    expect(await screen.findByText(/created/i)).toBeInTheDocument()
    expect(listAuthorsMock).toHaveBeenCalledTimes(2)
  })

  it('shows an API conflict when the author name already exists', async () => {
    listAuthorsMock.mockResolvedValue([])
    createAuthorMock.mockRejectedValue(
      new ApiError(409, 'AUTHOR_NAME_EXISTS', 'An author with this name already exists'),
    )
    const user = userEvent.setup()

    renderPage()

    await user.type(await screen.findByLabelText(/author name/i), 'Elmasri')
    await user.click(screen.getByRole('button', { name: /add author/i }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'An author with this name already exists',
    )
    expect(screen.getByText('AUTHOR_NAME_EXISTS')).toBeInTheDocument()
  })

  it('deletes an author after confirmation', async () => {
    listAuthorsMock.mockResolvedValue([authorFixture])
    deleteAuthorMock.mockResolvedValue(undefined)
    const user = userEvent.setup()

    renderPage()

    await user.click(await screen.findByRole('button', { name: /^delete$/i }))
    await user.click(screen.getByRole('button', { name: /delete author/i }))

    expect(deleteAuthorMock).toHaveBeenCalledWith(authorFixture.id)
    expect(await screen.findByRole('status')).toHaveTextContent(/deleted/i)
  })
})
