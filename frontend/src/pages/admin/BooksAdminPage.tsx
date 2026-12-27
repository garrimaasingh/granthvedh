import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { AvailabilityBadge } from '../../components/books/AvailabilityBadge'
import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import { SearchBar } from '../../components/search/SearchBar'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Pagination } from '../../components/ui/Pagination'
import { Skeleton } from '../../components/ui/Skeleton'
import { useBooks } from '../../hooks/useBooks'
import { useDebouncedValue } from '../../hooks/useDebouncedValue'
import { deleteBook } from '../../services/books'
import type { BookListItem } from '../../types/api'
import { formatAuthors } from '../../utils/format'

const PAGE_SIZE = 10

export function BooksAdminPage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const debouncedSearch = useDebouncedValue(search, 300)
  const books = useBooks({ q: debouncedSearch || undefined, page, page_size: PAGE_SIZE })

  const [deleting, setDeleting] = useState<BookListItem | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch])

  // If the last row of the last page is deleted, step back one page.
  useEffect(() => {
    if (
      !books.loading &&
      books.data &&
      books.data.total > 0 &&
      books.data.items.length === 0 &&
      page > 1
    ) {
      setPage((value) => value - 1)
    }
  }, [books.loading, books.data, page])

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    setFeedback(null)
    try {
      await deleteBook(deleting.id)
      setFeedback({ tone: 'success', message: `Book “${deleting.title}” deleted.` })
      setDeleting(null)
      books.reload()
    } catch (caught) {
      setDeleting(null)
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <AdminPageHeader
        title="Books"
        description="Catalogue records with authors and subjects. Physical copies are managed per book."
        actions={
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate('/admin/books/import')}>
              Import CSV
            </Button>
            <Button onClick={() => navigate('/admin/books/new')}>Add book</Button>
          </div>
        }
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      <SearchBar
        value={search}
        onChange={setSearch}
        placeholder="Search books by title, author or ISBN…"
      />

      <section>
        {books.loading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : books.error ? (
          <ErrorState error={books.error} onRetry={books.reload} />
        ) : books.data && books.data.items.length === 0 ? (
          <EmptyState
            title="No books found"
            description="Try another search, or add the first book."
            action={<Button onClick={() => navigate('/admin/books/new')}>Add book</Button>}
          />
        ) : (
          <ul className="divide-y divide-paper-200 border-y border-paper-200">
            {books.data?.items.map((book) => (
              <li
                key={book.id}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => navigate(`/admin/books/${book.id}/edit`)}
                    className="text-left font-display text-base text-ink-900 hover:text-accent-700"
                  >
                    {book.title}
                  </button>
                  <p className="mt-0.5 truncate text-xs text-ink-400">
                    {book.authors.length > 0 ? formatAuthors(book.authors) : 'No authors'}
                    {book.publication_year ? ` · ${book.publication_year}` : ''}
                    {book.isbn ? ` · ISBN ${book.isbn}` : ''}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    {book.subject?.name ?? 'No subject'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                  <AvailabilityBadge
                    available={book.available_copies}
                    total={book.total_copies}
                  />
                  <Button
                    variant="ghost"
                    onClick={() => navigate(`/admin/books/${book.id}/copies`)}
                  >
                    Copies
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => navigate(`/admin/books/${book.id}/edit`)}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    className="text-rose-700 hover:bg-rose-50"
                    onClick={() => setDeleting(book)}
                  >
                    Delete
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {!books.loading && !books.error && books.data && (
          <div className="mt-6">
            <Pagination
              page={books.data.page}
              pageSize={books.data.page_size}
              total={books.data.total}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete “${deleting?.title ?? ''}”?`}
        description="This cannot be undone. A book that still has physical copies cannot be deleted."
        confirmLabel="Delete book"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
