import type { Author } from '../../../types/api'
import { inputClasses } from './inputs'

interface AuthorPickerProps {
  authors: Author[]
  selectedIds: string[]
  onChange: (ids: string[]) => void
}

/**
 * Ordered multi-select for a book's authors. The order of the selected ids is
 * the author order stored in book_authors.author_order.
 */
export function AuthorPicker({ authors, selectedIds, onChange }: AuthorPickerProps) {
  const selected = selectedIds
    .map((id) => authors.find((author) => author.id === id))
    .filter((author): author is Author => author !== undefined)
  const available = authors.filter((author) => !selectedIds.includes(author.id))

  return (
    <div className="space-y-2">
      <div className="flex min-h-9 flex-wrap gap-2 rounded-sm border border-paper-200 bg-paper-50 p-2">
        {selected.length === 0 && (
          <span className="px-1 py-1 text-xs text-ink-400">No authors selected.</span>
        )}
        {selected.map((author, index) => (
          <span
            key={author.id}
            className="inline-flex items-center gap-1 rounded-full bg-paper-100 px-2.5 py-1 text-xs text-ink-700"
          >
            <span className="text-ink-400">{index + 1}.</span>
            {author.name}
            <button
              type="button"
              aria-label={`Remove ${author.name}`}
              onClick={() => onChange(selectedIds.filter((id) => id !== author.id))}
              className="rounded-full px-0.5 leading-none text-ink-400 transition-colors hover:text-rose-700"
            >
              ×
            </button>
          </span>
        ))}
      </div>

      {available.length > 0 ? (
        <select
          aria-label="Add author"
          value=""
          onChange={(event) => {
            if (event.target.value) onChange([...selectedIds, event.target.value])
          }}
          className={inputClasses}
        >
          <option value="">Add author…</option>
          {available.map((author) => (
            <option key={author.id} value={author.id}>
              {author.name}
            </option>
          ))}
        </select>
      ) : (
        authors.length > 0 && (
          <p className="text-xs text-ink-400">Every author is already selected.</p>
        )
      )}
    </div>
  )
}
