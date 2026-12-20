import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'

import { bookListItemFixture } from '../../test/fixtures'
import { BookCard } from './BookCard'

describe('BookCard', () => {
  it('shows the book information and links to its detail page', () => {
    render(
      <MemoryRouter>
        <BookCard book={bookListItemFixture} />
      </MemoryRouter>,
    )

    expect(
      screen.getByRole('heading', { name: bookListItemFixture.title }),
    ).toBeInTheDocument()
    expect(screen.getByText('Abraham Silberschatz')).toBeInTheDocument()
    expect(screen.getByText('Database Management')).toBeInTheDocument()
    expect(screen.getByText('2 of 3 copies available')).toBeInTheDocument()
    expect(screen.getByRole('link')).toHaveAttribute('href', `/books/${bookListItemFixture.id}`)
  })

  it('reports when no copies are registered', () => {
    render(
      <MemoryRouter>
        <BookCard book={{ ...bookListItemFixture, total_copies: 0, available_copies: 0 }} />
      </MemoryRouter>,
    )

    expect(screen.getByText('No copies registered')).toBeInTheDocument()
  })
})
