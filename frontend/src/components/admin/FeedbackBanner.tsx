import { toApiError } from '../../services/api'

export interface Feedback {
  tone: 'success' | 'error'
  message: string
  code?: string
}

export function feedbackFromError(caught: unknown): Feedback {
  const error = toApiError(caught)
  return { tone: 'error', message: error.message, code: error.code }
}

interface FeedbackBannerProps {
  feedback: Feedback
  onDismiss?: () => void
}

export function FeedbackBanner({ feedback, onDismiss }: FeedbackBannerProps) {
  const isError = feedback.tone === 'error'

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start justify-between gap-4 rounded-sm border px-4 py-3 text-sm ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-900'
          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
      }`}
    >
      <div>
        <p>{feedback.message}</p>
        {feedback.code && (
          <p className="mt-1 text-xs uppercase tracking-[0.15em] opacity-60">{feedback.code}</p>
        )}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="rounded-full px-1.5 py-0.5 text-lg leading-none opacity-60 transition-opacity hover:opacity-100"
        >
          ×
        </button>
      )}
    </div>
  )
}
