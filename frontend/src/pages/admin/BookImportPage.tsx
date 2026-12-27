import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { AdminPageHeader } from '../../components/admin/AdminPageHeader'
import {
  FeedbackBanner,
  feedbackFromError,
  type Feedback,
} from '../../components/admin/FeedbackBanner'
import { Button } from '../../components/ui/Button'
import { importBooksCsv } from '../../services/books'
import type { BookImportResult } from '../../types/api'

export function BookImportPage() {
  const [file, setFile] = useState<File | null>(null)
  const [result, setResult] = useState<BookImportResult | null>(null)
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [busy, setBusy] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!file) {
      setFeedback({ tone: 'error', message: 'Choose a CSV file first.' })
      return
    }
    setBusy(true)
    setFeedback(null)
    setResult(null)
    try {
      const imported = await importBooksCsv(file)
      setResult(imported)
      setFeedback({
        tone: 'success',
        message: `Imported ${imported.created} of ${imported.total_rows} rows.`,
      })
    } catch (caught) {
      setFeedback(feedbackFromError(caught))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-10 sm:px-6">
      <Link
        to="/admin/books"
        className="text-sm text-ink-500 transition-colors hover:text-accent-700"
      >
        ← Back to books
      </Link>

      <AdminPageHeader
        title="Import books from CSV"
        description="Columns: title (required), subtitle, isbn, publisher, edition, publication_year, language, description, keywords (semicolon separated), subject (existing subject name), authors (semicolon separated, existing author names)."
      />

      {feedback && <FeedbackBanner feedback={feedback} onDismiss={() => setFeedback(null)} />}

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-sm border border-paper-200 bg-white/60 p-5"
      >
        <label htmlFor="books-csv" className="block text-sm font-medium text-ink-700">
          CSV file
        </label>
        <input
          id="books-csv"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full text-sm text-ink-600 file:mr-3 file:rounded-sm file:border-0 file:bg-paper-100 file:px-3 file:py-2 file:text-sm file:text-ink-700 hover:file:bg-paper-200"
        />
        <Button type="submit" disabled={busy}>
          {busy ? 'Importing…' : 'Import books'}
        </Button>
      </form>

      {result && (
        <section className="space-y-3">
          <h2 className="font-display text-lg text-ink-900">Import result</h2>
          <p className="text-sm text-ink-500">
            {result.created} created · {result.failed.length} failed · {result.total_rows} rows
          </p>
          {result.failed.length > 0 && (
            <ul className="divide-y divide-paper-200 border-y border-paper-200 text-sm">
              {result.failed.map((failure) => (
                <li key={failure.row} className="flex gap-3 py-2">
                  <span className="w-16 shrink-0 text-ink-400">Row {failure.row}</span>
                  <span className="text-rose-800">{failure.message}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  )
}
