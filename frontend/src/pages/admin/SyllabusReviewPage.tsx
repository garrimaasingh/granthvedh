import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { DetailSkeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import { listSubjects } from '../../services/subjects'
import {
  createSyllabusTopic,
  createSyllabusUnit,
  deleteSyllabusSection,
  deleteSyllabusTopic,
  deleteSyllabusUnit,
  listSyllabusSections,
  updateSyllabusSection,
  verifySyllabusSection,
} from '../../services/syllabus'
import type { Subject, SyllabusSection } from '../../types/api'

interface TopicAdderProps {
  busy: boolean
  onAdd: (name: string) => Promise<boolean>
}

function TopicAdder({ busy, onAdd }: TopicAdderProps) {
  const [name, setName] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    setSubmitting(true)
    const added = await onAdd(trimmed)
    setSubmitting(false)
    if (added) setName('')
  }

  return (
    <form onSubmit={handleSubmit} className="flex gap-2">
      <input
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label="New topic name"
        placeholder="Add a topic…"
        maxLength={300}
        className="w-full max-w-xs rounded-sm border border-paper-300 bg-white px-2.5 py-1.5 text-xs text-ink-900 placeholder:text-ink-400 focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-600/15"
      />
      <Button
        type="submit"
        variant="outline"
        disabled={busy || submitting}
        className="px-3 py-1.5 text-xs"
      >
        Add
      </Button>
    </form>
  )
}

interface UnitAdderProps {
  busy: boolean
  onAdd: (number: number, title: string) => Promise<boolean>
}

function UnitAdder({ busy, onAdd }: UnitAdderProps) {
  const [number, setNumber] = useState('')
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = Number(number)
    if (!Number.isInteger(parsed) || parsed < 1 || !title.trim()) return
    setSubmitting(true)
    const added = await onAdd(parsed, title.trim())
    setSubmitting(false)
    if (added) {
      setNumber('')
      setTitle('')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-end gap-2 border-t border-paper-200 pt-3">
      <label className="text-xs text-ink-500">
        Unit
        <input
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          inputMode="numeric"
          placeholder="6"
          className="ml-1 w-14 rounded-sm border border-paper-300 bg-white px-2 py-1.5 text-xs text-ink-900 focus:border-accent-600 focus:outline-none"
        />
      </label>
      <label className="flex-1 text-xs text-ink-500">
        Title
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Add a missing unit…"
          maxLength={300}
          className="ml-1 w-full max-w-sm rounded-sm border border-paper-300 bg-white px-2.5 py-1.5 text-xs text-ink-900 placeholder:text-ink-400 focus:border-accent-600 focus:outline-none"
        />
      </label>
      <Button
        type="submit"
        variant="outline"
        disabled={busy || submitting}
        className="px-3 py-1.5 text-xs"
      >
        Add unit
      </Button>
    </form>
  )
}

export function SyllabusReviewPage() {
  const { documentId } = useParams<{ documentId: string }>()
  const sections = useApiQuery(`syllabus-sections-${documentId}`, (signal) =>
    documentId ? listSyllabusSections(documentId, signal) : Promise.resolve([]),
  )
  const subjects = useApiQuery('subjects', (signal) => listSubjects(signal))

  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState<SyllabusSection | null>(null)

  async function assignSubject(sectionId: string, subjectId: string) {
    setBusy(true)
    setFeedback(null)
    try {
      await updateSyllabusSection(sectionId, { subject_id: subjectId || null })
      setFeedback({ tone: 'success', message: 'Subject updated.' })
      sections.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function verifySection(sectionId: string) {
    setBusy(true)
    setFeedback(null)
    try {
      await verifySyllabusSection(sectionId)
      setFeedback({ tone: 'success', message: 'Section verified.' })
      sections.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function removeSection() {
    if (!deleting) return
    setBusy(true)
    setFeedback(null)
    try {
      await deleteSyllabusSection(deleting.id)
      setFeedback({ tone: 'success', message: 'Section deleted.' })
      setDeleting(null)
      sections.reload()
    } catch (caught) {
      setDeleting(null)
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function addUnit(sectionId: string, number: number, title: string): Promise<boolean> {
    setBusy(true)
    setFeedback(null)
    try {
      await createSyllabusUnit(sectionId, { number, title })
      sections.reload()
      return true
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function removeUnit(unitId: string) {
    setBusy(true)
    setFeedback(null)
    try {
      await deleteSyllabusUnit(unitId)
      sections.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function addTopic(unitId: string, name: string): Promise<boolean> {
    setBusy(true)
    setFeedback(null)
    try {
      await createSyllabusTopic(unitId, { name })
      sections.reload()
      return true
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function removeTopic(topicId: string) {
    setBusy(true)
    setFeedback(null)
    try {
      await deleteSyllabusTopic(topicId)
      sections.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  const subjectList: Subject[] = subjects.data ?? []

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-10 sm:px-6">
      <Link
        to="/admin/syllabus"
        className="text-sm text-ink-500 transition-colors hover:text-accent-700"
      >
        ← Back to syllabus documents
      </Link>

      <AdminPageHeader
        title="Review syllabus structure"
        description="Assign each parsed section to a subject, correct units and topics, then verify. Verified sections become read-only."
      />

      {feedback && <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />}

      {sections.loading ? (
        <DetailSkeleton />
      ) : sections.error ? (
        <ErrorState error={sections.error} onRetry={sections.reload} />
      ) : sections.data && sections.data.length === 0 ? (
        <EmptyState
          title="Nothing to review yet"
          description="Parse a syllabus document first, then come back to review its sections."
        />
      ) : (
        <div className="space-y-6">
          {sections.data?.map((section) => {
            const verified = section.status === 'verified'
            return (
              <article
                key={section.id}
                className="rounded-sm border border-paper-200 bg-white/60 p-5"
              >
                <header className="flex flex-col gap-2 border-b border-paper-200 pb-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="font-display text-lg text-ink-900">{section.title}</h2>
                    <p className="mt-1 text-xs text-ink-400">
                      {section.units.length} units ·{' '}
                      {section.units.reduce((sum, unit) => sum + unit.topics.length, 0)} topics
                    </p>
                  </div>
                  <span
                    className={`inline-flex w-fit items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                      verified
                        ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                        : 'bg-amber-50 text-amber-800 ring-amber-200'
                    }`}
                  >
                    {verified ? 'Verified' : 'Draft'}
                  </span>
                </header>

                {verified ? (
                  <p className="mt-3 text-sm text-ink-500">
                    Read-only. Corrections require a new document revision.
                  </p>
                ) : (
                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <label
                      htmlFor={`subject-${section.id}`}
                      className="text-sm text-ink-500"
                    >
                      Subject
                    </label>
                    <select
                      id={`subject-${section.id}`}
                      value={section.subject_id ?? ''}
                      onChange={(event) => assignSubject(section.id, event.target.value)}
                      disabled={busy}
                      className="rounded-sm border border-paper-300 bg-white px-3 py-1.5 text-sm text-ink-700 focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-600/15"
                    >
                      <option value="">Not assigned…</option>
                      {subjectList.map((subject) => (
                        <option key={subject.id} value={subject.id}>
                          {subject.name}
                        </option>
                      ))}
                    </select>
                    <Button
                      onClick={() => verifySection(section.id)}
                      disabled={busy || !section.subject_id}
                    >
                      Verify section
                    </Button>
                    <Button
                      variant="ghost"
                      className="text-rose-700 hover:bg-rose-50"
                      onClick={() => setDeleting(section)}
                      disabled={busy}
                    >
                      Delete section
                    </Button>
                  </div>
                )}

                <div className="mt-5 space-y-4">
                  {section.units.map((unit) => (
                    <div
                      key={unit.id}
                      className="rounded-sm border border-paper-200 bg-paper-50/60 p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-medium text-ink-700">
                          Unit {unit.number} · {unit.title}
                        </h3>
                        {!verified && (
                          <Button
                            variant="ghost"
                            className="text-rose-700 hover:bg-rose-50"
                            onClick={() => removeUnit(unit.id)}
                            disabled={busy}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                      <div className="mt-2 flex flex-wrap gap-2">
                        {unit.topics.map((topic) => (
                          <span
                            key={topic.id}
                            className="inline-flex items-center gap-1 rounded-full bg-paper-100 px-2.5 py-0.5 text-xs text-ink-600"
                          >
                            {topic.name}
                            {!verified && (
                              <button
                                type="button"
                                aria-label={`Delete ${topic.name}`}
                                onClick={() => removeTopic(topic.id)}
                                disabled={busy}
                                className="rounded-full px-0.5 leading-none text-ink-400 transition-colors hover:text-rose-700"
                              >
                                ×
                              </button>
                            )}
                          </span>
                        ))}
                        {unit.topics.length === 0 && (
                          <span className="text-xs text-ink-400">No topics.</span>
                        )}
                      </div>
                      {!verified && (
                        <div className="mt-3">
                          <TopicAdder busy={busy} onAdd={(name) => addTopic(unit.id, name)} />
                        </div>
                      )}
                    </div>
                  ))}

                  {section.units.length === 0 && (
                    <p className="text-sm text-ink-400">No units yet.</p>
                  )}

                  {!verified && (
                    <UnitAdder
                      busy={busy}
                      onAdd={(number, title) => addUnit(section.id, number, title)}
                    />
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete section “${deleting?.title ?? ''}”?`}
        description="The parsed units and topics of this section are removed. The uploaded PDF stays available."
        confirmLabel="Delete section"
        busy={busy}
        onConfirm={removeSection}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
