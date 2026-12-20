import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import type { Author, BookCreatePayload, BookDetail, Subject } from '../../../types/api'
import { Button } from '../../ui/Button'
import { AuthorPicker } from '../fields/AuthorPicker'
import { FormField } from '../fields/FormField'
import { Select, TextArea, TextInput } from '../fields/inputs'

interface BookFormProps {
  initial?: BookDetail | null
  authors: Author[]
  subjects: Subject[]
  busy: boolean
  onSubmit: (payload: BookCreatePayload) => void
  onCancel: () => void
}

export function BookForm({
  initial = null,
  authors,
  subjects,
  busy,
  onSubmit,
  onCancel,
}: BookFormProps) {
  const [title, setTitle] = useState('')
  const [subtitle, setSubtitle] = useState('')
  const [isbn, setIsbn] = useState('')
  const [publisher, setPublisher] = useState('')
  const [edition, setEdition] = useState('')
  const [publicationYear, setPublicationYear] = useState('')
  const [language, setLanguage] = useState('English')
  const [description, setDescription] = useState('')
  const [keywords, setKeywords] = useState('')
  const [subjectId, setSubjectId] = useState('')
  const [authorIds, setAuthorIds] = useState<string[]>([])
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    setTitle(initial?.title ?? '')
    setSubtitle(initial?.subtitle ?? '')
    setIsbn(initial?.isbn ?? '')
    setPublisher(initial?.publisher ?? '')
    setEdition(initial?.edition ?? '')
    setPublicationYear(initial?.publication_year ? String(initial.publication_year) : '')
    setLanguage(initial?.language ?? 'English')
    setDescription(initial?.description ?? '')
    setKeywords(initial?.keywords.join(', ') ?? '')
    setSubjectId(initial?.subject?.id ?? '')
    setAuthorIds(initial?.authors.map((author) => author.id) ?? [])
    setFieldErrors({})
  }, [initial])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const errors: Record<string, string> = {}

    if (!title.trim()) errors.title = 'Title is required.'

    const yearText = publicationYear.trim()
    const year = yearText ? Number(yearText) : null
    if (year !== null && (!Number.isInteger(year) || year < 1000 || year > 2100)) {
      errors.publicationYear = 'Enter a year between 1000 and 2100.'
    }

    setFieldErrors(errors)
    if (Object.keys(errors).length > 0) return

    onSubmit({
      title: title.trim(),
      subtitle: subtitle.trim() || null,
      isbn: isbn.trim() || null,
      publisher: publisher.trim() || null,
      edition: edition.trim() || null,
      publication_year: year,
      language: language.trim() || 'English',
      description: description.trim() || null,
      keywords: keywords
        .split(',')
        .map((keyword) => keyword.trim())
        .filter(Boolean),
      subject_id: subjectId || null,
      author_ids: authorIds,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <FormField label="Title" htmlFor="book-title" required error={fieldErrors.title}>
            <TextInput
              id="book-title"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={300}
              placeholder="e.g. Database System Concepts"
            />
          </FormField>
        </div>

        <FormField label="Subtitle" htmlFor="book-subtitle">
          <TextInput
            id="book-subtitle"
            value={subtitle}
            onChange={(event) => setSubtitle(event.target.value)}
            maxLength={300}
          />
        </FormField>

        <FormField label="ISBN" htmlFor="book-isbn">
          <TextInput
            id="book-isbn"
            value={isbn}
            onChange={(event) => setIsbn(event.target.value)}
            maxLength={20}
          />
        </FormField>

        <FormField label="Publisher" htmlFor="book-publisher">
          <TextInput
            id="book-publisher"
            value={publisher}
            onChange={(event) => setPublisher(event.target.value)}
            maxLength={200}
          />
        </FormField>

        <FormField label="Edition" htmlFor="book-edition">
          <TextInput
            id="book-edition"
            value={edition}
            onChange={(event) => setEdition(event.target.value)}
            maxLength={50}
            placeholder="e.g. 6th"
          />
        </FormField>

        <FormField
          label="Publication year"
          htmlFor="book-year"
          error={fieldErrors.publicationYear}
        >
          <TextInput
            id="book-year"
            value={publicationYear}
            onChange={(event) => setPublicationYear(event.target.value)}
            inputMode="numeric"
            placeholder="e.g. 2010"
          />
        </FormField>

        <FormField label="Language" htmlFor="book-language">
          <TextInput
            id="book-language"
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
            maxLength={50}
          />
        </FormField>

        <div className="sm:col-span-2">
          <FormField label="Description" htmlFor="book-description">
            <TextArea
              id="book-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              rows={4}
            />
          </FormField>
        </div>

        <div className="sm:col-span-2">
          <FormField
            label="Keywords"
            htmlFor="book-keywords"
            hint="Comma separated, e.g. database, sql, normalization."
          >
            <TextInput
              id="book-keywords"
              value={keywords}
              onChange={(event) => setKeywords(event.target.value)}
            />
          </FormField>
        </div>

        <FormField label="Subject" htmlFor="book-subject">
          <Select
            id="book-subject"
            value={subjectId}
            onChange={(event) => setSubjectId(event.target.value)}
          >
            <option value="">No subject</option>
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </Select>
        </FormField>

        <div className="sm:col-span-2">
          <FormField
            label="Authors"
            htmlFor="book-authors"
            hint="Selection order becomes the author order shown in the catalogue."
          >
            <div id="book-authors">
              <AuthorPicker authors={authors} selectedIds={authorIds} onChange={setAuthorIds} />
            </div>
          </FormField>
        </div>
      </div>

      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : initial ? 'Save changes' : 'Create book'}
        </Button>
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Back to books
        </Button>
      </div>
    </form>
  )
}
