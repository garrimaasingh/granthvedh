interface AvailabilityBadgeProps {
  available: number
  total: number
}

export function AvailabilityBadge({ available, total }: AvailabilityBadgeProps) {
  if (total === 0) {
    return <span className="text-sm text-ink-400">No copies registered</span>
  }

  const isAvailable = available > 0

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-sm ${isAvailable ? 'text-moss-700' : 'text-amber-700'}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 rounded-full ${isAvailable ? 'bg-moss-600' : 'bg-amber-500'}`}
      />
      {available} of {total} {total === 1 ? 'copy' : 'copies'} available
    </span>
  )
}
