import { useState } from 'react'
import type { FormEvent } from 'react'

import type { SemesterOption } from '../../../hooks/useSemesterOptions'
import { Button } from '../../ui/Button'
import { FormField } from '../fields/FormField'
import { Select, TextInput } from '../fields/inputs'

export interface SyllabusUploadValues {
  file: File
  semesterId: string
  title: string
}

interface SyllabusUploadFormProps {
  semesterOptions: SemesterOption[]
  semestersLoading?: boolean
  busy: boolean
  onSubmit: (values: SyllabusUploadValues) => void
}

export function SyllabusUploadForm({
  semesterOptions,
  semestersLoading = false,
  busy,
  onSubmit,
}: SyllabusUploadFormProps) {
  const [title, setTitle] = useState('')
  const [semesterId, setSemesterId] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!title.trim()) {
      setError('Title is required.')
      return
    }
    if (!semesterId) {
      setError('Select a semester.')
      return
    }
    if (!file) {
      setFileError('Choose a PDF file.')
      return
    }
    setError(null)
    setFileError(null)
    onSubmit({ file, semesterId, title: title.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField label="Title" htmlFor="syllabus-title" required error={error ?? undefined}>
        <TextInput
          id="syllabus-title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={200}
          placeholder="e.g. RGPV IT V-Semester syllabus"
        />
      </FormField>

      <FormField
        label="Semester"
        htmlFor="syllabus-semester"
        required
        hint={
          semestersLoading
            ? 'Loading semesters…'
            : 'The syllabus is attached to this semester.'
        }
      >
        <Select
          id="syllabus-semester"
          value={semesterId}
          onChange={(event) => setSemesterId(event.target.value)}
          disabled={semestersLoading}
        >
          <option value="">Select a semester…</option>
          {semesterOptions.map((option) => (
            <option key={option.semester.id} value={option.semester.id}>
              {option.path}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField
        label="Syllabus PDF"
        htmlFor="syllabus-file"
        required
        error={fileError ?? undefined}
        hint="PDF only, up to 20 MB."
      >
        <input
          id="syllabus-file"
          type="file"
          accept="application/pdf,.pdf"
          onChange={(event) => setFile(event.target.files?.[0] ?? null)}
          className="block w-full text-sm text-ink-600 file:mr-3 file:rounded-sm file:border-0 file:bg-paper-100 file:px-3 file:py-2 file:text-sm file:text-ink-700 hover:file:bg-paper-200"
        />
      </FormField>

      <Button type="submit" disabled={busy}>
        {busy ? 'Uploading…' : 'Upload syllabus'}
      </Button>
    </form>
  )
}
