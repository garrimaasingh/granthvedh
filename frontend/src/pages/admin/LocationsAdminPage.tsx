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
  LibraryForm,
  RackForm,
  SectionForm,
  ShelfForm,
} from '../../components/admin/forms/LocationForms'
import { Button } from '../../components/ui/Button'
import { EmptyState } from '../../components/ui/EmptyState'
import { ErrorState } from '../../components/ui/ErrorState'
import { Skeleton } from '../../components/ui/Skeleton'
import { useApiQuery } from '../../hooks/useApiQuery'
import type { ApiError } from '../../services/api'
import {
  createFloor,
  createLibrary,
  createRack,
  createSection,
  createShelf,
  deleteLibrary,
  deleteRack,
  deleteSection,
  deleteShelf,
  listFloors,
  listLibraries,
  listRacks,
  listSections,
  listShelves,
  updateLibrary,
  updateRack,
  updateSection,
  updateShelf,
} from '../../services/locations'
import type {
  Library,
  LibraryCreatePayload,
  Rack,
  RackCreatePayload,
  Section,
  SectionCreatePayload,
  ShelfCreatePayload,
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

interface LocationRowProps {
  title: string
  subtitle?: string
  onOpen?: () => void
  onEdit: () => void
  onDelete: () => void
}

function LocationRow({ title, subtitle, onOpen, onEdit, onDelete }: LocationRowProps) {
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

/**
 * Drill-down manager for the physical location hierarchy.
 *
 * The schema keeps Library -> Floor -> Section -> Rack -> Shelf, but this
 * library is single-floor, so the UI works with the library's one floor
 * implicitly (it is created on demand if missing) and never asks the librarian
 * about floors.
 */
export function LocationsAdminPage() {
  const [library, setLibrary] = useState<Library | null>(null)
  const [section, setSection] = useState<Section | null>(null)
  const [rack, setRack] = useState<Rack | null>(null)

  const libraries = useApiQuery('libraries', (signal) => listLibraries(signal))
  const floors = useApiQuery(`floors-${library?.id ?? 'none'}`, (signal) =>
    library ? listFloors(library.id, signal) : Promise.resolve([]),
  )
  const floor = floors.data?.[0] ?? null
  const sections = useApiQuery(`sections-${floor?.id ?? 'none'}`, (signal) =>
    floor ? listSections(floor.id, signal) : Promise.resolve([]),
  )
  const racks = useApiQuery(`racks-${section?.id ?? 'none'}`, (signal) =>
    section ? listRacks(section.id, signal) : Promise.resolve([]),
  )
  const shelves = useApiQuery(`shelves-${rack?.id ?? 'none'}`, (signal) =>
    rack ? listShelves(rack.id, signal) : Promise.resolve([]),
  )

  const [editingId, setEditingId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  const editingLibrary = libraries.data?.find((item) => item.id === editingId) ?? null
  const editingSection = sections.data?.find((item) => item.id === editingId) ?? null
  const editingRack = racks.data?.find((item) => item.id === editingId) ?? null
  const editingShelf = shelves.data?.find((item) => item.id === editingId) ?? null

  function resetEditing() {
    setEditingId(null)
  }

  function openLibrary(next: Library) {
    setLibrary(next)
    setSection(null)
    setRack(null)
    resetEditing()
  }

  function openSection(next: Section) {
    setSection(next)
    setRack(null)
    resetEditing()
  }

  function openRack(next: Rack) {
    setRack(next)
    resetEditing()
  }

  function goToLibraries() {
    setLibrary(null)
    setSection(null)
    setRack(null)
    resetEditing()
  }

  function goToSections() {
    setSection(null)
    setRack(null)
    resetEditing()
  }

  function goToRacks() {
    setRack(null)
    resetEditing()
  }

  async function handleLibrarySubmit(payload: LibraryCreatePayload) {
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateLibrary(editingId, payload)
        setFeedback({ tone: 'success', message: `Library “${payload.name}” updated.` })
      } else {
        await createLibrary(payload)
        setFeedback({ tone: 'success', message: `Library “${payload.name}” created.` })
      }
      resetEditing()
      libraries.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleSectionSubmit(payload: SectionCreatePayload) {
    if (!library) return
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateSection(editingId, payload)
        setFeedback({ tone: 'success', message: `Section “${payload.name}” updated.` })
      } else {
        // The library is single-floor: use its one floor, creating it only if
        // the library has never had one.
        const targetFloor =
          floor ?? (await createFloor(library.id, { name: 'Ground Floor', level: 0 }))
        if (!floor) floors.reload()
        await createSection(targetFloor.id, payload)
        setFeedback({ tone: 'success', message: `Section “${payload.name}” created.` })
      }
      resetEditing()
      sections.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleRackSubmit(payload: RackCreatePayload) {
    if (!section) return
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateRack(editingId, payload)
        setFeedback({ tone: 'success', message: `Rack ${payload.code} updated.` })
      } else {
        await createRack(section.id, payload)
        setFeedback({ tone: 'success', message: `Rack ${payload.code} created.` })
      }
      resetEditing()
      racks.reload()
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  async function handleShelfSubmit(payload: ShelfCreatePayload) {
    if (!rack) return
    setBusy(true)
    setFeedback(null)
    try {
      if (editingId) {
        await updateShelf(editingId, payload)
        setFeedback({ tone: 'success', message: `Shelf ${payload.code} updated.` })
      } else {
        await createShelf(rack.id, payload)
        setFeedback({ tone: 'success', message: `Shelf ${payload.code} created.` })
      }
      resetEditing()
      shelves.reload()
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
      if (rack) {
        await deleteShelf(deleting.id)
        shelves.reload()
      } else if (section) {
        await deleteRack(deleting.id)
        racks.reload()
      } else if (library) {
        await deleteSection(deleting.id)
        sections.reload()
      } else {
        await deleteLibrary(deleting.id)
        libraries.reload()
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
        title="Library locations"
        description="Manage the physical hierarchy: library → section → rack → shelf. This library has a single floor, so floors are handled automatically."
      />

      {feedback && (
        <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />
      )}

      <nav aria-label="Location path" className="flex flex-wrap items-center gap-2 text-sm">
        <button
          type="button"
          onClick={goToLibraries}
          className={library ? 'text-ink-500 hover:text-accent-700' : 'font-medium text-ink-900'}
        >
          Libraries
        </button>
        {library && (
          <>
            <span aria-hidden="true" className="text-ink-300">
              ›
            </span>
            <button
              type="button"
              onClick={goToSections}
              className={
                section ? 'text-ink-500 hover:text-accent-700' : 'font-medium text-ink-900'
              }
            >
              {library.name}
            </button>
          </>
        )}
        {section && (
          <>
            <span aria-hidden="true" className="text-ink-300">
              ›
            </span>
            <button
              type="button"
              onClick={goToRacks}
              className={rack ? 'text-ink-500 hover:text-accent-700' : 'font-medium text-ink-900'}
            >
              {section.name}
            </button>
          </>
        )}
        {rack && (
          <>
            <span aria-hidden="true" className="text-ink-300">
              ›
            </span>
            <span className="font-medium text-ink-900">Rack {rack.code}</span>
          </>
        )}
      </nav>

      {rack ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingShelf ? `Edit shelf ${editingShelf.code}` : 'Add a shelf'}>
            <ShelfForm
              entity={editingShelf}
              busy={busy}
              onSubmit={handleShelfSubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading={`Shelves in rack ${rack.code}`} count={shelves.data?.length}>
            <ListState
              loading={shelves.loading}
              error={shelves.error}
              onRetry={shelves.reload}
              empty={shelves.data?.length === 0}
              emptyTitle="No shelves yet"
              emptyDescription="Add the first shelf of this rack."
            >
              {shelves.data?.map((item) => (
                <LocationRow
                  key={item.id}
                  title={`Shelf ${item.code}`}
                  subtitle={item.capacity ? `Capacity ${item.capacity}` : undefined}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeleting({ id: item.id, label: `Shelf ${item.code}` })}
                />
              ))}
            </ListState>
          </ListPanel>
        </div>
      ) : section ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingRack ? `Edit rack ${editingRack.code}` : 'Add a rack'}>
            <RackForm
              entity={editingRack}
              busy={busy}
              onSubmit={handleRackSubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading={`Racks in ${section.name}`} count={racks.data?.length}>
            <ListState
              loading={racks.loading}
              error={racks.error}
              onRetry={racks.reload}
              empty={racks.data?.length === 0}
              emptyTitle="No racks yet"
              emptyDescription="Add the first rack of this section."
            >
              {racks.data?.map((item) => (
                <LocationRow
                  key={item.id}
                  title={`Rack ${item.code}`}
                  subtitle={item.description ?? undefined}
                  onOpen={() => openRack(item)}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeleting({ id: item.id, label: `Rack ${item.code}` })}
                />
              ))}
            </ListState>
          </ListPanel>
        </div>
      ) : library ? (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingSection ? `Edit “${editingSection.name}”` : 'Add a section'}>
            {floors.error && (
              <p className="mb-3 text-xs text-rose-700">
                Could not load the library floor: {floors.error.message}
              </p>
            )}
            <SectionForm
              entity={editingSection}
              busy={busy}
              onSubmit={handleSectionSubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading={`Sections in ${library.name}`} count={sections.data?.length}>
            <ListState
              loading={sections.loading}
              error={sections.error}
              onRetry={sections.reload}
              empty={sections.data?.length === 0}
              emptyTitle="No sections yet"
              emptyDescription="Add the first section of this library."
            >
              {sections.data?.map((item) => (
                <LocationRow
                  key={item.id}
                  title={item.name}
                  subtitle={item.code ?? undefined}
                  onOpen={() => openSection(item)}
                  onEdit={() => setEditingId(item.id)}
                  onDelete={() => setDeleting({ id: item.id, label: item.name })}
                />
              ))}
            </ListState>
          </ListPanel>
        </div>
      ) : (
        <div className="grid gap-8 lg:grid-cols-[1fr_1.4fr]">
          <FormPanel heading={editingLibrary ? `Edit “${editingLibrary.name}”` : 'Add a library'}>
            <LibraryForm
              entity={editingLibrary}
              busy={busy}
              onSubmit={handleLibrarySubmit}
              onCancelEdit={resetEditing}
            />
          </FormPanel>
          <ListPanel heading="Libraries" count={libraries.data?.length}>
            <ListState
              loading={libraries.loading}
              error={libraries.error}
              onRetry={libraries.reload}
              empty={libraries.data?.length === 0}
              emptyTitle="No libraries yet"
              emptyDescription="Add the first library using the form."
            >
              {libraries.data?.map((item) => (
                <LocationRow
                  key={item.id}
                  title={item.name}
                  subtitle={[item.code, item.address].filter(Boolean).join(' · ') || undefined}
                  onOpen={() => openLibrary(item)}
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
        description="This cannot be undone. A location that still holds book copies cannot be deleted."
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </div>
  )
}
