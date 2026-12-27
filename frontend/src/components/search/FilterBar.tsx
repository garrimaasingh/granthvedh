import type { Subject } from '../../types/api'

interface FilterBarProps {
  subjects: Subject[]
  subjectId: string
  onSubjectChange: (subjectId: string) => void
  availableOnly: boolean
  onAvailableOnlyChange: (value: boolean) => void
}

export function FilterBar({
  subjects,
  subjectId,
  onSubjectChange,
  availableOnly,
  onAvailableOnlyChange,
}: FilterBarProps) {
  return (
    <div className="flex flex-col gap-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <label className="flex items-center gap-2 text-paper-200/80">
        <span className="text-xs uppercase tracking-[0.15em]">Subject</span>
        <select
          value={subjectId}
          onChange={(event) => onSubjectChange(event.target.value)}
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

      <label className="flex items-center gap-2 text-paper-200/80">
        <input
          type="checkbox"
          checked={availableOnly}
          onChange={(event) => onAvailableOnlyChange(event.target.checked)}
          className="h-4 w-4 rounded border-paper-300 accent-accent-600 focus:ring-accent-600/30"
        />
        Only books with available copies
      </label>
    </div>
  )
}
