import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'

import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Skeleton } from '../components/ui/Skeleton'
import { useApiQuery } from '../hooks/useApiQuery'
import { listLibraries, loadLibraryLayout } from '../services/locations'

export function LibraryMapPage() {
  const [searchParams] = useSearchParams()
  const [libraryId, setLibraryId] = useState(() => searchParams.get('library') ?? '')
  const highlightedShelfId = searchParams.get('shelf')

  const libraries = useApiQuery('libraries', (signal) => listLibraries(signal))
  const layout = useApiQuery(`library-layout-${libraryId}`, (signal) =>
    libraryId ? loadLibraryLayout(libraryId, signal) : Promise.resolve(null),
  )

  const highlightedShelf = layout.data
    ? layout.data.sections
        .flatMap((entry) => entry.racks.flatMap((rackEntry) => rackEntry.shelves))
        .find((shelf) => shelf.id === highlightedShelfId)
    : undefined

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <header className="border-b border-paper-200 pb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-accent-600">Library map</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-ink-900">
          Find your way to the shelf.
        </h1>
        <p className="mt-3 max-w-2xl text-ink-500">
          Schematic floor plan built from the library&apos;s real rack and shelf records.
        </p>

        <label className="mt-6 flex items-center gap-2 text-sm text-ink-500">
          <span className="text-xs uppercase tracking-[0.15em]">Library</span>
          <select
            value={libraryId}
            onChange={(event) => setLibraryId(event.target.value)}
            className="rounded-sm border border-paper-300 bg-white px-3 py-1.5 text-sm text-ink-700 focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-600/15"
          >
            <option value="">Select a library…</option>
            {libraries.data?.map((library) => (
              <option key={library.id} value={library.id}>
                {library.name}
              </option>
            ))}
          </select>
        </label>
      </header>

      {highlightedShelfId && (
        <div className="mt-6 rounded-sm border border-accent-300 bg-accent-300/20 px-4 py-3 text-sm text-ink-700">
          {highlightedShelf ? (
            <>
              Highlighted below: <strong>Shelf {highlightedShelf.code}</strong>.
            </>
          ) : (
            'The requested shelf is not on this library map.'
          )}
        </div>
      )}

      <section className="mt-8 space-y-6">
        {!libraryId ? (
          <EmptyState
            title="Choose a library"
            description="Select a library above to see its floor plan."
          />
        ) : layout.loading ? (
          <div className="space-y-3">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : layout.error ? (
          <ErrorState error={layout.error} onRetry={layout.reload} />
        ) : layout.data && layout.data.sections.length === 0 ? (
          <EmptyState
            title="This library has no sections yet"
            description="Add sections, racks and shelves in the librarian workspace first."
          />
        ) : (
          layout.data?.sections.map(({ section, racks }) => (
            <div
              key={section.id}
              className="rounded-sm border border-paper-200 bg-paper-100/50 p-5"
            >
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="font-display text-lg text-ink-900">{section.name}</h2>
                {section.code && (
                  <span className="text-xs uppercase tracking-[0.15em] text-ink-400">
                    {section.code}
                  </span>
                )}
              </div>

              {racks.length === 0 ? (
                <p className="mt-2 text-sm text-ink-400">No racks in this section.</p>
              ) : (
                <div className="mt-4 flex flex-wrap gap-4">
                  {racks.map(({ rack, shelves }) => (
                    <div
                      key={rack.id}
                      className="min-w-40 rounded-sm border border-paper-300 bg-white p-3"
                    >
                      <p className="text-xs font-medium uppercase tracking-[0.15em] text-ink-500">
                        Rack {rack.code}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {shelves.length === 0 && (
                          <span className="text-xs text-ink-400">No shelves</span>
                        )}
                        {shelves.map((shelf) => (
                          <span
                            key={shelf.id}
                            className={`rounded-sm px-2 py-1 text-xs ${
                              shelf.id === highlightedShelfId
                                ? 'bg-accent-600 font-medium text-white ring-2 ring-accent-300'
                                : 'bg-paper-100 text-ink-600'
                            }`}
                          >
                            Shelf {shelf.code}
                          </span>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))
        )}
      </section>
    </div>
  )
}
