import { useState } from 'react'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import { AuthorForm } from '../../components/admin/forms/AuthorForm'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import { createAuthor, deleteAuthor, listAuthors, updateAuthor } from '../../services/authors'
import type { Author, AuthorCreatePayload } from '../../types/api'

export function AuthorsAdminPage() {
  const authors = useApiQuery('authors', (signal) => listAuthors(signal))
  const [editing, setEditing] = useState<Author | null>(null)
  const [deleting, setDeleting] = useState<Author | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(payload: AuthorCreatePayload) {
    setBusy(true)
    setFeedback(null)
    try {
      if (editing) {
        await updateAuthor(editing.id, payload)
        setFeedback({ tone: 'success', message: `Author “${payload.name}” updated.` })
      } else {
        await createAuthor(payload)
        setFeedback({ tone: 'success', message: `Author “${payload.name}” created.` })
      }
      setEditing(null)
      authors.reload()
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
      await deleteAuthor(deleting.id)
      setFeedback({ tone: 'success', message: `Author “${deleting.name}” deleted.` })
      setDeleting(null)
      authors.reload()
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
        title="Authors"
        description="Create, rename and remove authors. An author linked to books cannot be deleted."
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <section className="h-fit rounded-sm border border-paper-200 bg-white/60 p-5">
          <h2 className="font-display text-lg text-ink-900">
            {editing ? `Edit “${editing.name}”` : 'Add an author'}
          </h2>
          <div className="mt-4">
            <AuthorForm
              author={editing}
              busy={busy}
              onSubmit={handleSubmit}
              onCancelEdit={() => setEditing(null)}
            />
          </div>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900">
            All authors
            {authors.data && (
              <span className="ml-2 text-sm font-normal text-ink-400">
                ({authors.data.length})
              </span>
            )}
          </h2>
          <div className="mt-4">
            {authors.loading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : authors.error ? (
              <ErrorState error={authors.error} onRetry={authors.reload} />
            ) : authors.data && authors.data.length === 0 ? (
              <EmptyState
                title="No authors yet"
                description="Add the first author using the form."
              />
            ) : (
              <ul className="divide-y divide-paper-200 border-y border-paper-200">
                {authors.data?.map((author) => (
                  <li key={author.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-700">{author.name}</p>
                      {author.bio && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-ink-400">{author.bio}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" onClick={() => setEditing(author)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => setDeleting(author)}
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
        title={`Delete “${deleting?.name ?? ''}”?`}
        description="This cannot be undone. Authors linked to books cannot be deleted."
        confirmLabel="Delete author"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
