import { useState } from 'react'
import type { ReactNode } from 'react'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import { ConfirmDialog } from '../../components/admin/ConfirmDialog'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import {
  BranchForm,
  ProgramForm,
  SemesterForm,
  UniversityForm,
} from '../../components/admin/forms/AcademicForms'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import type { ApiError } from '../../services/api'
import {
  createBranch,
  createProgram,
  createSemester,
  createUniversity,
  deleteBranch,
  deleteProgram,
  deleteSemester,
  deleteUniversity,
  listBranches,
  listPrograms,
  listSemesters,
  listUniversities,
  updateBranch,
  updateProgram,
  updateSemester,
  updateUniversity,
} from '../../services/academic'
import type {
  Branch,
  BranchCreatePayload,
  Program,
  ProgramCreatePayload,
  SemesterCreatePayload,
  University,
  UniversityCreatePayload,
} from '../../types/api'

function FormPanel({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="h-fit rounded-sm border border-paper-200 bg-white/60 p-5">
      <h2 className="font-display text-lg text-ink-900">{heading}</h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function ListPanel({
  heading,
  count,
  children,
}: {
  heading: string
  count?: number
  children: ReactNode
}) {
  return (
    <section>
      <h2 className="font-display text-lg text-ink-900">
        {heading}
        {count !== undefined && (
          <span className="ml-2 text-sm font-normal text-ink-400">({count})</span>
        )}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  )
}

interface ListStateProps {
  loading: boolean
  error: ApiError | null
  onRetry: () => void
  empty: boolean
  emptyTitle: string
  emptyDescription: string
  children: ReactNode
}

function ListState({
  loading,
  error,
  onRetry,
  empty,
  emptyTitle,
  emptyDescription,
  children,
}: ListStateProps) {
  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-14 w-full" />
        <Skeleton className="h-14 w-full" />
      </div>
    )
  }
  if (error) return <ErrorState error={error} onRetry={onRetry} />
  if (empty) return <EmptyState title={emptyTitle} description={emptyDescription} />
  return <ul className="divide-y divide-paper-200 border-y border-paper-200">{children}</ul>
}

interface StructureRowProps {
  title: string
  subtitle?: string
  onOpen?: () => void
  onEdit: () => void
  onDelete: () => void
}

function StructureRow({ title, subtitle, onOpen, onEdit, onDelete }: StructureRowProps) {
  return (
    <li className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        {onOpen ? (
          <button
            type="button"
            onClick={onOpen}
            className="text-left font-display text-base text-ink-900 hover:text-accent-700"
          >
            {title}
          </button>
        ) : (
          <p className="font-display text-base text-ink-900">{title}</p>
        )}
        {subtitle && <p className="mt-0.5 text-xs text-ink-400">{subtitle}</p>}
      </div>
      <div className="flex shrink-0 gap-1">
        {onOpen && (
          <Button variant="ghost" onClick={onOpen}>
            Open
          </Button>
        )}
        <Button variant="ghost" onClick={onEdit}>
          Edit
        </Button>
        <Button variant="ghost" className="text-rose-700 hover:bg-rose-50" onClick={onDelete}>
          Delete
        </Button>
      </div>
    </li>
  )
}

export function AcademicStructurePage() {
  const [university, setUniversity] = useState<University | null>(null)
  const [program, setProgram] = useState<Program | null>(null)
  const [branch, setBranch] = useState<Branch | null>(null)

  const universities = useApiQuery('universities', (signal) => listUniversities(signal))
  const programs = useApiQuery(`programs-${university?.id ?? 'none'}`, (signal) =>
    university ? listPrograms(university.id, signal) : Promise.resolve([]),
  )
  const branches = useApiQuery(`branches-${program?.id ?? 'none'}`, (signal) =>
    program ? listBranches(program.id, signal) : Promise.resolve([]),
  )
  const semesters = useApiQuery(`semesters-${branch?.id ?? 'none'}`, (signal) =>
    branch ? listSemesters(branch.id, signal) : Promise.resolve([]),
  )

  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  const editingUniversity = universities.data?.find((item) => item.id === editingId) ?? null
  const editingProgram = programs.data?.find((item) => item.id === editingId) ?? null
  const editingBranch = branches.data?.find((item) => item.id === editingId) ?? null
  const editingSemester = semesters.data?.find((item) => item.id === editingId) ?? null

  function resetEditing() {
    setEditingId(null)
  }

  function openUniversity(next: University) {
    setUniversity(next)
    setProgram(null)
    setBranch(null)
    resetEditing()
  }

  function openProgram(next: Program) {
    setProgram(next)
    setBranch(null)
    resetEditing()
  }

  function openBranch(next: Branch) {
    setBranch(next)
    resetEditing()
  }

  function goToUniversities() {
    setUniversity(null)
    setProgram(null)
    setBranch(null)
    resetEditing()
  }

  function goToPrograms() {
    setProgram(null)
    setBranch(null)
    resetEditing()
  }

  function goToBranches() {
    setBranch(null)
    resetEditing()
  }

  async function handleUniversitySubmit(payload: UniversityCreatePayload) {
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateUniversity(editingId, payload)
        setFeedback({ tone: 'success', message: `University “${payload.name}” updated.` })
      } else {
        await createUniversity(payload)
        setFeedback({ tone: 'success', message: `University “${payload.name}” created.` })
      }
      resetEditing()
      universities.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleProgramSubmit(payload: ProgramCreatePayload) {
    if (!university) return
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateProgram(editingId, payload)
        setFeedback({ tone: 'success', message: `Program “${payload.name}” updated.` })
      } else {
        await createProgram(university.id, payload)
        setFeedback({ tone: 'success', message: `Program “${payload.name}” created.` })
      }
      resetEditing()
      programs.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleBranchSubmit(payload: BranchCreatePayload) {
    if (!program) return
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateBranch(editingId, payload)
        setFeedback({ tone: 'success', message: `Branch “${payload.name}” updated.` })
      } else {
        await createBranch(program.id, payload)
        setFeedback({ tone: 'success', message: `Branch “${payload.name}” created.` })
      }
      resetEditing()
      branches.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleSemesterSubmit(payload: SemesterCreatePayload) {
    if (!branch) return
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateSemester(editingId, payload)
        setFeedback({ tone: 'success', message: `Semester ${payload.number} updated.` })
      } else {
        await createSemester(branch.id, payload)
        setFeedback({ tone: 'success', message: `Semester ${payload.number} created.` })
      }
      resetEditing()
      semesters.reload()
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
      if (branch) {
        await deleteSemester(deleting.id)
        semesters.reload()
      } else if (program) {
        await deleteBranch(deleting.id)
        branches.reload()
      } else if (university) {
        await deleteProgram(deleting.id)
        programs.reload()
      } else {
        await deleteUniversity(deleting.id)
        universities.reload()
      }
      setFeedback({ tone: 'success', message: `“${deleting.label}” deleted.` })
      setDeleting(null)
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
        title="Academic structure"
        description="University → program → branch → semester. Syllabus documents are attached to a subject and semester."
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      <nav aria-label="Academic path" className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          onClick={goToUniversities}
          className={university ? 'text-ink-500 hover:text-accent-700' : 'font-medium text-ink-900'}
        >
          Universities
        </button>
        {university && (
          <>
            <span aria-hidden="true" className="text-ink-300">
              ›
            </span>
            <button
              type="button"
              onClick={goToPrograms}
              className={program ? 'text-ink-500 hover:text-accent-700' : 'font-medium text-ink-900'}
            >
              {university.name}
            </button>
          </>
        )}
        {program && (
          <>
            <span aria-hidden="true" className="text-ink-300">
              ›
            </span>
            <button
              type="button"
              onClick={goToBranches}
              className={branch ? 'text-ink-500 hover:text-accent-700' : 'font-medium text-ink-900'}
            >
              {program.name}
            </button>
          </>
        )}
        {branch && (
          <>
            <span aria-hidden="true" className="text-ink-300">
              ›
            </span>
            <span className="font-medium text-ink-900">{branch.name}</span>
          </>
        )}
      </nav>

      {branch ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingSemester ? `Edit semester ${editingSemester.number}` : 'Add a semester'}>
            <SemesterForm
              entity={editingSemester}
              busy={busy}
              onSubmit={handleSemesterSubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading={`Semesters in ${branch.name}`} count={semesters.data?.length}>
            <ListState
              loading={semesters.loading}
              error={semesters.error}
              onRetry={semesters.reload}
              empty={semesters.data?.length === 0}
              emptyTitle="No semesters yet"
              emptyDescription="Add the first semester of this branch."
            >
              {semesters.data?.map((item) => (
                <StructureRow
                  key={item.id}
                  title={`Semester ${item.number}${item.name ? ` · ${item.name}` : ''}`}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeleting({ id: item.id, label: `Semester ${item.number}` })}
                />
              ))}
            </ListState>
          </ListPanel>
        </div>
      ) : program ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingBranch ? `Edit “${editingBranch.name}”` : 'Add a branch'}>
            <BranchForm
              entity={editingBranch}
              busy={busy}
              onSubmit={handleBranchSubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading={`Branches in ${program.name}`} count={branches.data?.length}>
            <ListState
              loading={branches.loading}
              error={branches.error}
              onRetry={branches.reload}
              empty={branches.data?.length === 0}
              emptyTitle="No branches yet"
              emptyDescription="Add the first branch of this program."
            >
              {branches.data?.map((item) => (
                <StructureRow
                  key={item.id}
                  title={item.name}
                  subtitle={item.code}
                  onOpen={() => openBranch(item)}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeleting({ id: item.id, label: item.name })}
                />
              ))}
            </ListState>
          </ListPanel>
        </div>
      ) : university ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingProgram ? `Edit “${editingProgram.name}”` : 'Add a program'}>
            <ProgramForm
              entity={editingProgram}
              busy={busy}
              onSubmit={handleProgramSubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading={`Programs in ${university.name}`} count={programs.data?.length}>
            <ListState
              loading={programs.loading}
              error={programs.error}
              onRetry={programs.reload}
              empty={programs.data?.length === 0}
              emptyTitle="No programs yet"
              emptyDescription="Add the first program of this university."
            >
              {programs.data?.map((item) => (
                <StructureRow
                  key={item.id}
                  title={item.name}
                  subtitle={item.code}
                  onOpen={() => openProgram(item)}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeleting({ id: item.id, label: item.name })}
                />
              ))}
            </ListState>
          </ListPanel>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingUniversity ? `Edit “${editingUniversity.name}”` : 'Add a university'}>
            <UniversityForm
              entity={editingUniversity}
              busy={busy}
              onSubmit={handleUniversitySubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading="Universities" count={universities.data?.length}>
            <ListState
              loading={universities.loading}
              error={universities.error}
              onRetry={universities.reload}
              empty={universities.data?.length === 0}
              emptyTitle="No universities yet"
              emptyDescription="Add the first university using the form."
            >
              {universities.data?.map((item) => (
                <StructureRow
                  key={item.id}
                  title={item.name}
                  subtitle={item.code}
                  onOpen={() => openUniversity(item)}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeleting({ id: item.id, label: item.name })}
                />
              ))}
            </ListState>
          </ListPanel>
        </div>
      )}

      <ConfirmDialog
        open={deleting !== null}
        title={`Delete “${deleting?.label ?? ''}”?`}
        description="This cannot be undone and removes everything below it in the hierarchy."
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
