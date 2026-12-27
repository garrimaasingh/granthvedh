import { Link } from 'react-router-dom'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'

const MANAGERS = [
  {
    to: '/admin/books',
    title: 'Books',
    description: 'Create and edit catalogue records with their authors and subjects.',
  },
  {
    to: '/admin/authors',
    title: 'Authors',
    description: 'Create and maintain the author records used by the catalogue.',
  },
  {
    to: '/admin/subjects',
    title: 'Subjects',
    description: 'Maintain the academic subjects that classify books.',
  },
  {
    to: '/admin/locations',
    title: 'Library locations',
    description: 'Manage libraries, sections, racks and shelves. The single floor is handled automatically.',
  },
  {
    to: '/admin/academic',
    title: 'Academic structure',
    description: 'Universities, programs, branches and semesters used by syllabus documents.',
  },
  {
    to: '/admin/syllabus',
    title: 'Syllabus documents',
    description: 'Upload syllabus PDFs, extract their text and review the result.',
  },
  {
    to: '/settings',
    title: 'Server settings',
    description: 'Switch between the LAN development server and a production HTTPS server.',
  },
]

export function AdminHomePage() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-10 sm:px-6">
      <AdminPageHeader
        title="Librarian workspace"
        description="Manage the Granthवेध catalogue through the API. Every change is stored in PostgreSQL."
      />

      <nav aria-label="Catalogue managers" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {MANAGERS.map((manager) => (
          <Link
            key={manager.to}
            to={manager.to}
            className="rounded-sm border border-paper-200 bg-white/70 p-5 transition-colors hover:border-accent-300"
          >
            <h2 className="font-display text-xl text-ink-900">{manager.title}</h2>
            <p className="mt-1 text-sm text-ink-500">{manager.description}</p>
            <p className="mt-4 text-xs uppercase tracking-[0.18em] text-accent-600">Manage →</p>
          </Link>
        ))}
      </nav>

      <p className="text-sm text-ink-400">
        Books, physical copies, library locations and CSV/Excel import will be added here
        incrementally.
      </p>
    </div>
  )
}
