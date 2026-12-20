import type { BookCopyStatus } from '../../types/api'

const STATUS_CONFIG: Record<BookCopyStatus, { label: string; className: string }> = {
  available: { label: 'Available', className: 'bg-emerald-50 text-emerald-800 ring-emerald-200' },
  issued: { label: 'Issued', className: 'bg-amber-50 text-amber-800 ring-amber-200' },
  reserved: { label: 'Reserved', className: 'bg-sky-50 text-sky-800 ring-sky-200' },
  processing: { label: 'Processing', className: 'bg-stone-100 text-stone-700 ring-stone-200' },
  damaged: { label: 'Damaged', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
  lost: { label: 'Lost', className: 'bg-rose-50 text-rose-800 ring-rose-200' },
  withdrawn: { label: 'Withdrawn', className: 'bg-stone-100 text-stone-500 ring-stone-200' },
}

export function StatusBadge({ status }: { status: BookCopyStatus }) {
  const config = STATUS_CONFIG[status]

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${config.className}`}
    >
      {config.label}
    </span>
  )
}
