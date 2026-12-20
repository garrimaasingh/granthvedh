import { Link } from 'react-router-dom'

export function NotFoundPage() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center gap-4 px-4 py-24 text-center">
      <p className="font-display text-6xl text-accent-600">404</p>
      <h1 className="font-display text-2xl text-ink-900">This page is not in the catalogue</h1>
      <Link
        to="/"
        className="text-sm text-ink-500 underline-offset-4 transition-colors hover:text-accent-700 hover:underline"
      >
        Return to the catalogue
      </Link>
    </div>
  )
}
