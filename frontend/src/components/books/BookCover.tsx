interface BookCoverProps {
  title: string
  coverImageUrl: string | null
  className?: string
}

export function BookCover({ title, coverImageUrl, className = '' }: BookCoverProps) {
  if (coverImageUrl) {
    return (
      <img
        src={coverImageUrl}
        alt={`Cover of ${title}`}
        className={`aspect-[3/4] w-full rounded-sm object-cover ${className}`}
        loading="lazy"
      />
    )
  }

  return (
    <div
      aria-hidden="true"
      className={`relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden rounded-sm bg-ink-900 p-4 text-paper-50 ${className}`}
    >
      <div className="absolute inset-y-0 left-0 w-1.5 bg-accent-600" />
      <span className="pl-2 text-[0.6rem] uppercase tracking-[0.25em] text-paper-50/50">
        Granthवेध
      </span>
      <span className="pl-2 font-display text-lg leading-snug">{title}</span>
    </div>
  )
}
