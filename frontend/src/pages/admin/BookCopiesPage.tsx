import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import { CopyForm, type CopyFormValues } from '../../components/admin/forms/CopyForm'
import { AvailabilityBadge } from '../../components/books/AvailabilityBadge'
import { CopyLocation } from '../../components/books/CopyLocation'
import { StatusBadge } from '../../components/books/StatusBadge'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useBook } from '../../hooks/useBook'
import { useShelfOptions } from '../../hooks/useShelfOptions'
import { addBookCopy, listBookCopies } from '../../services/books'
import { deleteCopy, updateCopy } from '../../services/copies'
import type { BookCopy } from '../../types/api'

export function BookCopiesPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const navigate = useNavigate()
  const book = useBook(bookId)
  const copies = useApiQuery(`copies-${bookId}`, (signal) =>
    bookId ? listBookCopies(bookId, signal) : Promise.resolve([]),
  )
  const shelves = useShelfOptions()

  const [editing, setEditing] = useState<BookCopy | null>(null)
  const [deleting, setDeleting] = useState<BookCopy | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(values: CopyFormValues) {
    if (!bookId) return
    setBusy(true)
    setFeedback(null)
    try {
      if (editing) {
        await updateCopy(editing.id, {
          shelf_id: values.shelfId,
          status: values.status,
          condition: values.condition,
          notes: values.notes,
        })
        setFeedback({
          tone: 'success',
          message: `Copy ${editing.accession_number} updated.`,
        })
      } else {
        await addBookCopy(bookId, {
          accession_number: values.accessionNumber,
          shelf_id: values.shelfId,
          status: values.status,
          condition: values.condition,
          notes: values.notes,
        })
        setFeedback({
          tone: 'success',
          message: `Copy ${values.accessionNumber} registered.`,
        })
      }
      setEditing(null)
      copies.reload()
      book.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    setFeedback(null)
    try {
      await deleteCopy(deleting.id)
      setFeedback({
        tone: 'success',
        message: `Copy ${deleting.accession_number} deleted.`,
      })
      setDeleting(null)
      copies.reload()
      book.reload()
    } catch (caught) {
      setDeleting(null)
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <button
        type="button"
        onClick={() => navigate('/admin/books')}
        className="text-sm text-ink-500 transition-colors hover:text-accent-700"
      >
        ← Back to books
      </button>

      <AdminPageHeader
        title={book.data ? `Copies · ${book.data.title}` : 'Physical copies'}
        description="Each copy is tracked separately with its own accession number, status and shelf location."
        actions={
          book.data ? (
            <AvailabilityBadge
              available={book.data.available_copies}
              total={book.data.total_copies}
            />
          ) : undefined
        }
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <section className="h-fit rounded-sm border border-paper-200 bg-white/60 p-5">
          <h2 className="font-display text-lg text-ink-900">
            {editing ? `Edit copy ${editing.accession_number}` : 'Register a copy'}
          </h2>
          <div className="mt-4">
            <CopyForm
              copy={editing}
              shelfOptions={shelves.options}
              shelvesLoading={shelves.loading}
              busy={busy}
              onSubmit={handleSubmit}
              onCancelEdit={() => setEditing(null)}
            />
          </div>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900">
            Copies
            {copies.data && (
              <span className="ml-2 text-sm font-normal text-ink-400">
                ({copies.data.length})
              </span>
            )}
          </h2>
          <div className="mt-4">
            {copies.loading ? (
              <div className="space-y-2">
                <Skeleton className="h-16 w-full" />
                <Skeleton className="h-16 w-full" />
              </div>
            ) : copies.error ? (
              <ErrorState error={copies.error} onRetry={copies.reload} />
            ) : copies.data && copies.data.length === 0 ? (
              <EmptyState
                title="No copies registered"
                description="Use the form to register the first physical copy."
              />
            ) : (
              <ul className="divide-y divide-paper-200 border-y border-paper-200">
                {copies.data?.map((copy) => (
                  <li
                    key={copy.id}
                    className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-medium text-ink-700">
                          Accession {copy.accession_number}
                        </p>
                        <StatusBadge status={copy.status} />
                      </div>
                      <CopyLocation location={copy.location} />
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" onClick={() => setEditing(copy)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => setDeleting(copy)}
                      >
                        Delete
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete copy ${deleting?.accession_number ?? ''}?`}
        description="This removes the physical copy record permanently."
        confirmLabel="Delete copy"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
