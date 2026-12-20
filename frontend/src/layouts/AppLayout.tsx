import { Link, Outlet } from 'react-router-dom'

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-paper-200 bg-paper-50/90 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-baseline gap-3">
            <span className="font-display text-2xl tracking-tight text-ink-900">
              Granth<span className="text-accent-600">वेध</span>
            </span>
            <span className="hidden text-xs uppercase tracking-[0.2em] text-ink-400 sm:inline">
              Academic discovery
            </span>
          </Link>
          <nav className="flex items-center gap-5 text-sm">
            <Link to="/" className="text-ink-600 transition-colors hover:text-accent-700">
              Catalogue
            </Link>
            <Link to="/syllabus" className="text-ink-600 transition-colors hover:text-accent-700">
              Syllabus
            </Link>
            <Link to="/admin" className="text-ink-600 transition-colors hover:text-accent-700">
              Librarian
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-paper-200 py-6 text-center text-xs text-ink-400">
        Granthवेध · syllabus-aware academic resource discovery
      </footer>
    </div>
  )
}
