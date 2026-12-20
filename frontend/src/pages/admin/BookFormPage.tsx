import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import { BookForm } from '../../components/admin/forms/BookForm'
import { ErrorState } from '../../components/ui/ErrorState'
import { DetailSkeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useBook } from '../../hooks/useBook'
import { listAuthors } from '../../services/authors'
import { createBook, updateBook } from '../../services/books'
import { listSubjects } from '../../services/subjects'
import type { BookCreatePayload } from '../../types/api'

export function BookFormPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const navigate = useNavigate()
  const book = useBook(bookId)
  const authorsQuery = useApiQuery('authors', (signal) => listAuthors(signal))
  const subjectsQuery = useApiQuery('subjects', (signal) => listSubjects(signal))

  const [busy, setBusy] = useState(false)
  const [feedback, setFeedback] = useState<Feedback | null>(null)

  const isEdit = Boolean(bookId)

  async function handleSubmit(payload: BookCreatePayload) {
    setBusy(true)
    setFeedback(null)
    try {
      if (bookId) {
        const updated = await updateBook(bookId, payload)
        setFeedback({ tone: 'success', message: `Book “${updated.title}” saved.` })
        book.reload()
      } else {
        const created = await createBook(payload)
        navigate(`/admin/books/${created.id}/edit`)
      }
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 px-4 py-10 sm:px-6">
      <Link to="/admin/books" className="text-sm text-ink-500 transition-colors hover:text-accent-700">
        ← Back to books
      </Link>

      <AdminPageHeader
        title={isEdit ? 'Edit book' : 'Add a book'}
        description={
          isEdit
            ? book.data?.title
            : 'Create the catalogue record first; physical copies are added afterwards.'
        }
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      {isEdit && book.loading ? (
        <DetailSkeleton />
      ) : isEdit && book.error ? (
        <ErrorState error={book.error} onRetry={book.reload} />
      ) : (
        <section className="rounded-sm border border-paper-200 bg-white/60 p-5 sm:p-6">
          <BookForm
            initial={book.data}
            authors={authorsQuery.data ?? []}
            subjects={subjectsQuery.data ?? []}
            busy={busy}
            onSubmit={handleSubmit}
            onCancel={() => navigate('/admin/books')}
          />
        </section>
      )}
    </div>
  )
}
