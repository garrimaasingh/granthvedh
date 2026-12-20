import { useState } from 'react'

import { EmptyState } from '../components/ui/EmptyState'
import { ErrorState } from '../components/ui/ErrorState'
import { Skeleton } from '../components/ui/Skeleton'
import { useApiQuery } from '../hooks/useApiQuery'
import { useSemesterOptions } from '../hooks/useSemesterOptions'
import { useSubjects } from '../hooks/useSubjects'
import { listAllSyllabusSections } from '../services/syllabus'

export function SyllabusPage() {
  const [semesterId, setSemesterId] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const semesters = useSemesterOptions()
  const subjects = useSubjects()

  const sections = useApiQuery(
    `public-syllabus-${semesterId}-${subjectId}`,
    (signal) =>
      listAllSyllabusSections(
        {
          semester_id: semesterId || undefined,
          subject_id: subjectId || undefined,
        },
        signal,
      ),
  )

  const subjectName = (id: string | null) =>
    subjects.find((subject) => subject.id === id)?.name ?? 'Unassigned subject'

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10 sm:px-6">
      <header className="border-b border-paper-200 pb-8">
        <p className="text-xs uppercase tracking-[0.25em] text-accent-600">Verified syllabi</p>
        <h1 className="mt-3 font-display text-4xl leading-tight text-ink-900">
          Your syllabus, unit by unit.
        </h1>
        <p className="mt-3 max-w-2xl text-ink-500">
          Browse the syllabus that librarians have reviewed and verified for your semester.
        </p>

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <label className="flex items-center gap-2 text-sm text-ink-500">
            <span className="text-xs uppercase tracking-[0.15em]">Semester</span>
            <select
              value={semesterId}
              onChange={(event) => setSemesterId(event.target.value)}
              className="rounded-sm border border-paper-300 bg-white px-3 py-1.5 text-sm text-ink-700 focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-600/15"
            >
              <option value="">All semesters</option>
              {semesters.options.map((option) => (
                <option key={option.semester.id} value={option.semester.id}>
                  {option.path}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-sm text-ink-500">
            <span className="text-xs uppercase tracking-[0.15em]">Subject</span>
            <select
              value={subjectId}
              onChange={(event) => setSubjectId(event.target.value)}
              className="rounded-sm border border-paper-300 bg-white px-3 py-1.5 text-sm text-ink-700 focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-600/15"
            >
              <option value="">All subjects</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <section className="mt-8 space-y-6">
        {sections.loading ? (
          <div className="space-y-3">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : sections.error ? (
          <ErrorState error={sections.error} onRetry={sections.reload} />
        ) : sections.data && sections.data.length === 0 ? (
          <EmptyState
            title="No verified syllabus yet"
            description="Once a librarian verifies a syllabus document, it appears here for your semester."
          />
        ) : (
          sections.data?.map((section) => (
            <article
              key={section.id}
              className="rounded-sm border border-paper-200 bg-white/60 p-5"
            >
              <header className="border-b border-paper-200 pb-3">
                <p className="text-xs uppercase tracking-[0.2em] text-accent-600">
                  {subjectName(section.subject_id)}
                </p>
                <h2 className="mt-1 font-display text-xl text-ink-900">{section.title}</h2>
              </header>
              <div className="mt-4 space-y-5">
                {section.units.map((unit) => (
                  <div key={unit.id}>
                    <h3 className="text-sm font-medium text-ink-700">
                      Unit {unit.number} · {unit.title}
                    </h3>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {unit.topics.map((topic) => (
                        <li
                          key={topic.id}
                          className="rounded-full bg-paper-100 px-2.5 py-0.5 text-xs text-ink-600"
                        >
                          {topic.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </article>
          ))
        )}
      </section>
    </div>
  )
}
