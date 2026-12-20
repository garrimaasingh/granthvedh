import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import {
  SyllabusUploadForm,
  type SyllabusUploadValues,
} from '../../components/admin/forms/SyllabusUploadForm'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import { useSemesterOptions } from '../../hooks/useSemesterOptions'
import {
  deleteSyllabusDocument,
  listSyllabusDocuments,
  processSyllabusDocument,
  syllabusDocumentFileUrl,
  uploadSyllabusDocument,
} from '../../services/syllabus'
import type { SyllabusDocument, SyllabusDocumentStatus } from '../../types/api'
import { formatFileSize } from '../../utils/format'

const STATUS_CONFIG: Record<
  SyllabusDocumentStatus,
  { label: string; className: string }
> = {
  uploaded: { label: 'Uploaded', className: 'bg-stone-100 text-stone-700 ring-stone-200' },
  processing: { label: 'Processing', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
  ready_for_review: {
    label: 'Ready for review',
    className: 'bg-amber-50 text-amber-800 ring-amber-200',
  },
  verified: { label: 'Verified', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  failed: { label: 'Failed', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
}

function SyllabusStatusBadge({ status }: { status: SyllabusDocumentStatus }) {
  const config = STATUS_CONFIG[status]
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${config.className}`}
    >
      {config.label}
    </span>
  )
}

export function SyllabusAdminPage() {
  const navigate = useNavigate()
  const documents = useApiQuery('syllabus-documents', (signal) =>
    listSyllabusDocuments({}, signal),
  )
  const semesters = useSemesterOptions()

  const [deleting, setDeleting] = useState<SyllabusDocument | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  const hasProcessing = documents.data?.some((item) => item.status === 'processing') ?? false

  // Extraction runs in the backend worker; refresh while work is in flight.
  useEffect(() => {
    if (!hasProcessing) return
    const timer = setInterval(documents.reload, 3000)
    return () => clearInterval(timer)
  }, [hasProcessing, documents.reload])

  async function handleUpload(values: SyllabusUploadValues) {
    setBusy(true)
    setFeedback(null)
    try {
      const created = await uploadSyllabusDocument(values)
      setFeedback({ tone: 'success', message: `Syllabus “${created.title}” uploaded.` })
      documents.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleProcess(document: SyllabusDocument) {
    setFeedback(null)
    try {
      await processSyllabusDocument(document.id)
      setFeedback({
        tone: 'success',
        message: `Extraction queued for “${document.title}”. The status refreshes automatically.`,
      })
      documents.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    }
  }

  async function handleDelete() {
    if (!deleting) return
    setBusy(true)
    setFeedback(null)
    try {
      await deleteSyllabusDocument(deleting.id)
      setFeedback({ tone: 'success', message: `Syllabus “${deleting.title}” deleted.` })
      setDeleting(null)
      documents.reload()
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
        title="Syllabus documents"
        description="Upload university syllabus PDFs, run text extraction and review the result. Files are stored on the server and indexed in PostgreSQL."
        actions={
          <Button variant="outline" onClick={documents.reload} disabled={documents.loading}>
            Refresh
          </Button>
        }
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
        <section className="h-fit rounded-sm border border-paper-200 bg-white/60 p-5">
          <h2 className="font-display text-lg text-ink-900">Upload a syllabus</h2>
          <div className="mt-4">
            <SyllabusUploadForm
              semesterOptions={semesters.options}
              semestersLoading={semesters.loading}
              busy={busy}
              onSubmit={handleUpload}
            />
          </div>
          {semesters.error && (
            <p className="mt-3 text-xs text-rose-700">
              Could not load semesters: {semesters.error.message}
            </p>
          )}
        </section>

        <section>
          <h2 className="font-display text-lg text-ink-900">
            Documents
            {documents.data && (
              <span className="ml-2 text-sm font-normal text-ink-400">
                ({documents.data.length})
              </span>
            )}
          </h2>
          <div className="mt-4">
            {documents.loading ? (
              <div className="space-y-2">
                <Skeleton className="h-20 w-full" />
                <Skeleton className="h-20 w-full" />
              </div>
            ) : documents.error ? (
              <ErrorState error={documents.error} onRetry={documents.reload} />
            ) : documents.data && documents.data.length === 0 ? (
              <EmptyState
                title="No syllabus documents yet"
                description="Upload the first PDF using the form."
              />
            ) : (
              <ul className="divide-y divide-paper-200 border-y border-paper-200">
                {documents.data?.map((document) => (
                  <li key={document.id} className="space-y-2 py-4">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-base text-ink-900">{document.title}</p>
                      <SyllabusStatusBadge status={document.status} />
                    </div>
                    <p className="text-xs text-ink-400">
                      {document.original_filename} · {formatFileSize(document.file_size)}
                      {document.page_count ? ` · ${document.page_count} pages` : ''}
                      {document.extraction_method
                        ? ` · extraction: ${document.extraction_method}`
                        : ''}
                    </p>
                    {document.error_message && (
                      <p className="text-xs text-amber-700">{document.error_message}</p>
                    )}
                    <div className="flex flex-wrap gap-1">
                      <Button
                        variant="ghost"
                        onClick={() => handleProcess(document)}
                        disabled={document.status === 'processing'}
                      >
                        Extract text
                      </Button>
                      <Button
                        variant="ghost"
                        onClick={() => navigate(`/admin/syllabus/${document.id}/review`)}
                      >
                        Review structure
                      </Button>
                      <a
                        href={syllabusDocumentFileUrl(document.id)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center rounded-sm px-4 py-2 text-sm font-medium text-ink-600 transition-colors hover:bg-paper-100 hover:text-ink-900"
                      >
                        Download PDF
                      </a>
                      <Button
                        variant="ghost"
                        className="text-rose-700 hover:bg-rose-50"
                        onClick={() => setDeleting(document)}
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
        title={`Delete “${deleting?.title ?? ''}”?`}
        description="The database record, the stored PDF and the extracted text are removed permanently."
        confirmLabel="Delete syllabus"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
