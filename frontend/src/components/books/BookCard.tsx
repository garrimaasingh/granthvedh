import { Link } from 'react-router-dom'

import type { BookListItem } from '../../types/api'
import { formatAuthors } from '../../utils/format'
import { AvailabilityBadge } from './AvailabilityBadge'
import { BookCover } from './BookCover'

interface BookCardProps {
  book: BookListItem
}

export function BookCard({ book }: BookCardProps) {
  return (
    <article className="group h-full rounded-sm border border-paper-200 bg-paper-100/70 p-4 transition-colors hover:border-accent-300">
      <Link
        to={`/books/${book.id}`}
        className="flex h-full flex-col gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-600/30"
      >
        <BookCover title={book.title} coverImageUrl={book.cover_image_url} />
        <div className="flex flex-1 flex-col gap-2">
          {book.subject && (
            <span className="text-[0.65rem] uppercase tracking-[0.18em] text-accent-600">
              {book.subject.name}
            </span>
          )}
          <h3 className="font-display text-lg leading-snug text-ink-900 group-hover:text-accent-700">
            {book.title}
          </h3>
          {book.authors.length > 0 && (
            <p className="text-sm text-ink-500">{formatAuthors(book.authors)}</p>
          )}
          <div className="mt-auto pt-2">
            <AvailabilityBadge available={book.available_copies} total={book.total_copies} />
          </div>
        </div>
      </Link>
    </article>
  )
}
