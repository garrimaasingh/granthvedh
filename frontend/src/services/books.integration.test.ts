// @vitest-environment node
import { describe, expect, it } from 'vitest'

import { getBook, searchBooks } from './books'
import { listSubjects } from './subjects'

// Opt-in: needs the FastAPI backend running with seeded data.
// Run with: $env:VITE_RUN_INTEGRATION="1"; npm test -- books.integration
const enabled = import.meta.env.VITE_RUN_INTEGRATION === '1'

describe.runIf(enabled)('live API integration', () => {
  it('lists books from the running FastAPI backend', async () => {
    const page = await searchBooks({ page_size: 5 })

    expect(Array.isArray(page.items)).toBe(true)
    expect(page.total).toBeGreaterThan(0)
  })

  it('loads book details with copies and physical locations', async () => {
    const page = await searchBooks({ page_size: 1 })
    const book = await getBook(page.items[0].id)

    expect(book.title).toBeTruthy()
    expect(book.copies.length).toBeGreaterThan(0)
    expect(book.copies[0].location?.library).toBeTruthy()
  })

  it('lists subjects for the catalogue filter', async () => {
    const subjects = await listSubjects()

    expect(subjects.length).toBeGreaterThan(0)
  })
})
