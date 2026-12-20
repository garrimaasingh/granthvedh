import { Button } from './Button'

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPageChange: (page: number) => void
}

export function Pagination({ page, pageSize, total, onPageChange }: PaginationProps) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  if (totalPages <= 1) return null

  return (
    <nav
      aria-label="Catalogue pages"
      className="flex items-center justify-between border-t border-paper-200 pt-6 text-sm"
    >
      <Button variant="ghost" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        ← Previous
      </Button>
      <span className="text-ink-500">
        Page {page} of {totalPages}
      </span>
      <Button variant="ghost" disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        Next →
      </Button>
    </nav>
  )
}
