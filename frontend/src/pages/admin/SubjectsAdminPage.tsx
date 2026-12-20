import { useState } from 'react'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import { SubjectForm } from '../../components/admin/forms/SubjectForm'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import {
  createSubject,
  deleteSubject,
  listSubjects,
  updateSubject,
} from '../../services/subjects'
import type { Subject, SubjectCreatePayload } from '../../types/api'

export function SubjectsAdminPage() {
  const subjects = useApiQuery('subjects', (signal) => listSubjects(signal))
  const [editing, setEditing] = useState<Subject | null>(null)
  const [deleting, setDeleting] = useState<Subject | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(payload: SubjectCreatePayload) {
    setBusy(true)
    setFeedback(null)
    try {
      if (editing) {
        await updateSubject(editing.id, payload)
        setFeedback({ tone: 'success', message: `Subject “${payload.name}” updated.` })
      } else {
        await createSubject(payload)
        setFeedback({ tone: 'success', message: `Subject “${payload.name}” created.` })
      }
      setEditing(null)
      subjects.reload()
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
      await deleteSubject(deleting.id)
      setFeedback({
        tone: 'success',
        message: `Subject “${deleting.name}” deleted. Books keep their records and lose the subject.`,
      })
      setDeleting(null)
      subjects.reload()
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
        title="Subjects"
        description="Academic subjects classify books in the catalogue. Deleting a subject detaches it from books without deleting them."
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <section className="h-fit rounded-sm border border-paper-200 bg-white/60 p-5">
          <h2 className="font-display text-lg text-ink-900">
            {editing ? `Edit “${editing.name}”` : 'Add a subject'}
          </h2>
          <div className="mt-4">
            <SubjectForm
              subject={editing}
              busy={busy}
              onSubmit={handleSubmit}
              onCancelEdit={() => setEditing(null)}
            />
          </div>
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900">
            All subjects
            {subjects.data && (
              <span className="ml-2 text-sm font-normal text-ink-400">
                ({subjects.data.length})
              </span>
            )}
          </h2>
          <div className="mt-4">
            {subjects.loading ? (
              <div className="space-y-2">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : subjects.error ? (
              <ErrorState error={subjects.error} onRetry={subjects.reload} />
            ) : subjects.data && subjects.data.length === 0 ? (
              <EmptyState
                title="No subjects yet"
                description="Add the first subject using the form."
              />
            ) : (
              <ul className="divide-y divide-paper-200 border-y border-paper-200">
                {subjects.data?.map((subject) => (
                  <li key={subject.id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-ink-700">
                        {subject.name}
                        {subject.code && (
                          <span className="ml-2 text-xs uppercase tracking-[0.12em] text-ink-400">
                            {subject.code}
                          </span>
                        )}
                      </p>
                      {subject.description && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-ink-400">
                          {subject.description}
                        </p>
                      )}
                    </div>
                    <div className="flex shrink-0 gap-1">
                      <Button variant="ghost" onClick={() => setEditing(subject)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => setDeleting(subject)}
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
        description="Books that use this subject will keep their records and simply lose the subject."
        confirmLabel="Delete subject"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
