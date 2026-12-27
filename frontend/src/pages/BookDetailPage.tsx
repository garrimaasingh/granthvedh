import { Link, useParams } from 'react-router-dom'

import { AvailabilityBadge } from '../components/books/AvailabilityBadge'
import { CopyLocation } from '../components/books/CopyLocation'
import { StatusBadge } from '../components/books/StatusBadge'
import { Chip } from '../components/ui/Chip'
import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { DetailSkeleton } from '../components/ui/Skeleton'
import { useBook } from '../hooks/useBook'
import { formatAuthors } from '../utils/format'

function Meta({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink-400">{label}</dt>
      <dd className="text-right text-ink-700">{value ?? '—'}</dd>
    </div>
  )
}

export function BookDetailPage() {
  const { bookId } = useParams<{ bookId: string }>()
  const { data: book, loading, error, reload } = useBook(bookId)

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <Link to="/" className="text-sm text-ink-500 transition-colors hover:text-accent-700">
        ← Back to catalogue
      </Link>

      <div className="mt-6">
        {loading ? (
          <DetailSkeleton />
        ) : error ? (
          <ErrorState error={error} onRetry={reload} />
        ) : book ? (
          <article className="space-y-10">
            <header className="rounded-sm bg-ink-900 px-5 py-8 text-paper-50 sm:px-8">
              {book.subject && (
                <p className="text-xs uppercase tracking-[0.25em] text-accent-300">
                  {book.subject.name}
                </p>
              )}
              <h1 className="mt-3 font-display text-4xl leading-tight">{book.title}</h1>
              {book.subtitle && (
                <p className="mt-2 font-display text-xl text-paper-200/70">{book.subtitle}</p>
              )}
              {book.authors.length > 0 && (
                <p className="mt-3 text-lg text-paper-100/80">
                  {formatAuthors(book.authors)}
                </p>
              )}
              <div className="mt-4 inline-flex rounded-full bg-paper-50 px-3 py-1">
                <AvailabilityBadge
                  available={book.available_copies}
                  total={book.total_copies}
                />
              </div>
            </header>

            <div className="grid gap-10 md:grid-cols-[2fr_1fr]">
              <div className="space-y-8">
                {book.description && (
                  <section>
                    <h2 className="font-display text-xl text-ink-900">About this book</h2>
                    <p className="mt-2 whitespace-pre-line leading-relaxed text-ink-600">
                      {book.description}
                    </p>
                  </section>
                )}

                <section>
                  <h2 className="font-display text-xl text-ink-900">Copies &amp; locations</h2>
                  {book.copies.length === 0 ? (
                    <p className="mt-2 text-sm text-ink-400">
                      No physical copies have been registered yet.
                    </p>
                  ) : (
                    <ul className="mt-3 divide-y divide-paper-200 border-y border-paper-200">
                      {book.copies.map((copy) => (
                        <li
                          key={copy.id}
                          className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1">
                            <p className="text-sm font-medium text-ink-700">
                              Accession {copy.accession_number}
                            </p>
                            <CopyLocation location={copy.location} />
                            {copy.location && (
                              <Link
                                to={`/map?library=${copy.location.library_id}&shelf=${copy.location.shelf_id}`}
                                className="inline-block text-xs text-accent-700 underline-offset-4 hover:underline"
                              >
                                View on library map →
                              </Link>
                            )}
                          </div>
                          <StatusBadge status={copy.status} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              </div>

              <aside className="space-y-6">
                <section className="rounded-sm border border-paper-200 bg-paper-100/60 p-5">
                  <h2 className="text-xs uppercase tracking-[0.2em] text-ink-400">
                    Bibliographic details
                  </h2>
                  <dl className="mt-4 space-y-3 text-sm">
                    <Meta label="Publisher" value={book.publisher} />
                    <Meta label="Edition" value={book.edition} />
                    <Meta
                      label="Year"
                      value={book.publication_year ? String(book.publication_year) : null}
                    />
                    <Meta label="ISBN" value={book.isbn} />
                    <Meta label="Language" value={book.language} />
                  </dl>
                </section>

                {book.keywords.length > 0 && (
                  <section>
                    <h2 className="text-xs uppercase tracking-[0.2em] text-ink-400">
                      Keywords
                    </h2>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {book.keywords.map((keyword) => (
                        <Chip key={keyword}>{keyword}</Chip>
                      ))}
                    </div>
                  </section>
                )}
              </aside>
            </div>
          </article>
        ) : (
          <EmptyState
            title="Book not found"
            description="This record may have been removed from the catalogue."
          />
        )}
      </div>
    </div>
  )
}
