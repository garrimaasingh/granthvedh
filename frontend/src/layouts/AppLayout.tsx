import { Link, NavLink, Outlet } from 'react-router-dom'

const MOBILE_TABS = [
  { to: '/', label: 'Catalogue', end: true },
  { to: '/syllabus', label: 'Syllabus', end: false },
  { to: '/map', label: 'Map', end: false },
  { to: '/admin', label: 'Librarian', end: false },
]

export function AppLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b border-ink-700 bg-ink-900 text-paper-50">
        <div className="mx-auto flex w-full max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-baseline gap-3">
            <span className="font-display text-2xl tracking-tight text-paper-50">
              Granth<span className="text-accent-300">वेध</span>
            </span>
            <span className="hidden text-xs uppercase tracking-[0.2em] text-paper-200/70 sm:inline">
              Academic discovery
            </span>
          </Link>
          <nav className="hidden items-center gap-5 text-sm sm:flex">
            <Link to="/" className="text-paper-100/80 transition-colors hover:text-accent-300">
              Catalogue
            </Link>
            <Link
              to="/syllabus"
              className="text-paper-100/80 transition-colors hover:text-accent-300"
            >
              Syllabus
            </Link>
            <Link to="/map" className="text-paper-100/80 transition-colors hover:text-accent-300">
              Map
            </Link>
            <Link
              to="/admin"
              className="text-paper-100/80 transition-colors hover:text-accent-300"
            >
              Librarian
            </Link>
          </nav>
        </div>
      </header>

      <main className="flex-1 pb-16 sm:pb-0">
        <Outlet />
      </main>

      <footer className="hidden border-t border-ink-700 bg-ink-900 py-6 text-center text-xs text-paper-200/60 sm:block">
        Granthवेध · syllabus-aware academic resource discovery
      </footer>

      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 flex border-t border-ink-700 bg-ink-900 pb-[env(safe-area-inset-bottom)] sm:hidden"
      >
        {MOBILE_TABS.map((tab) => (
          <NavLink
            key={tab.to}
            to={tab.to}
            end={tab.end}
            className={({ isActive }) =>
              `flex-1 py-3 text-center text-xs uppercase tracking-[0.12em] transition-colors ${
                isActive ? 'text-accent-300' : 'text-paper-200/70'
              }`
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
