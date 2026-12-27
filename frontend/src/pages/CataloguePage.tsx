import { useEffect, useState } from 'react'

import { BookCard } from '../components/books/BookCard'
import { FilterBar } from '../components/search/FilterBar'
import { SearchBar } from '../components/search/SearchBar'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Pagination } from '../components/ui/Pagination'
import { BookGridSkeleton } from '../components/ui/Skeleton'
import { useBooks } from '../hooks/useBooks'
import { useDebouncedValue } from '../hooks/useDebouncedValue'
import { useSubjects } from '../hooks/useSubjects'

const PAGE_SIZE = 9

export function CataloguePage() {
  const [search, setSearch] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [availableOnly, setAvailableOnly] = useState(false)
  const [page, setPage] = useState(1)

  const debouncedSearch = useDebouncedValue(search, 300)
  const subjects = useSubjects()

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, subjectId, availableOnly])

  const { data, loading, error, reload } = useBooks({
    q: debouncedSearch || undefined,
    subject_id: subjectId || undefined,
    available_only: availableOnly,
    page,
    page_size: PAGE_SIZE,
  })

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
      <section className="mb-10 overflow-hidden rounded-sm bg-ink-900 px-5 py-8 text-paper-50 sm:px-8">
        <p className="text-xs uppercase tracking-[0.25em] text-accent-300">
          Academic resource discovery
        </p>
        <h1 className="mt-3 max-w-2xl font-display text-4xl leading-tight sm:text-5xl">
          Find the book that fits your syllabus.
        </h1>
        <p className="mt-3 max-w-2xl text-paper-200/80">
          Search the catalogue, compare availability and locate the copy on the shelf.
        </p>

        <div className="mt-6 max-w-2xl">
          <SearchBar value={search} onChange={setSearch} />
        </div>
        <div className="mt-4 max-w-2xl">
          <FilterBar
            subjects={subjects}
            subjectId={subjectId}
            onSubjectChange={setSubjectId}
            availableOnly={availableOnly}
            onAvailableOnlyChange={setAvailableOnly}
          />
        </div>
      </section>

      <section aria-labelledby="results-heading">
        <div className="mb-5 flex items-baseline justify-between">
          <h2 id="results-heading" className="font-display text-xl text-ink-900">
            Catalogue
          </h2>
          {!loading && data && (
            <span className="text-sm text-ink-400">
              {data.total} {data.total === 1 ? 'resource' : 'resources'}
            </span>
          )}
        </div>

        {loading ? (
          <BookGridSkeleton />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : data && data.items.length === 0 ? (
          <EmptyState
            title="No books match your search"
            description="Try a different title, author or ISBN, or clear the filters."
          />
        ) : data ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {data.items.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>
        ) : null}

        {!loading && !error && data && (
          <div className="mt-8">
            <Pagination
              page={data.page}
              pageSize={data.page_size}
              total={data.total}
              onPageChange={setPage}
            />
          </div>
        )}
      </section>
    </div>
  )
}
