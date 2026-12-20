import type { LocationPath } from '../../types/api'

interface CopyLocationProps {
  location: LocationPath | null
}

export function CopyLocation({ location }: CopyLocationProps) {
  if (!location) {
    return <p className="text-sm text-ink-400">Not shelved yet</p>
  }

  const parts = [
    location.library,
    location.floor,
    location.section,
    `Rack ${location.rack}`,
    `Shelf ${location.shelf}`,
  ]

  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-ink-600">
      {parts.map((part, index) => (
        <span key={`${part}-${index}`} className="flex items-center gap-1.5">
          {index > 0 && (
            <span aria-hidden="true" className="text-ink-300">
              ›
            </span>
          )}
          <span>{part}</span>
        </span>
      ))}
    </p>
  )
}
