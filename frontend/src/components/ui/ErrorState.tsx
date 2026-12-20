import type { ApiError } from '../../services/api'
import { Button } from './Button'

interface ErrorStateProps {
  error: ApiError
  onRetry?: () => void
}

export function ErrorState({ error, onRetry }: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-3 rounded-sm border border-rose-200 bg-rose-50/60 px-6 py-12 text-center"
    >
      <p className="font-display text-xl text-ink-900">We couldn’t load this right now</p>
      <p className="max-w-lg text-sm text-ink-600">{error.message}</p>
      <p className="text-xs uppercase tracking-[0.15em] text-ink-400">Error code: {error.code}</p>
      {onRetry && (
        <Button variant="outline" onClick={onRetry} className="mt-2">
          Try again
        </Button>
      )}
    </div>
  )
}
