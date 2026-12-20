import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import type { Subject, SubjectCreatePayload } from '../../../types/api'
import { Button } from '../../ui/Button'
import { FormField } from '../fields/FormField'
import { TextArea, TextInput } from '../fields/inputs'

interface SubjectFormProps {
  subject: Subject | null
  busy: boolean
  onSubmit: (payload: SubjectCreatePayload) => void
  onCancelEdit: () => void
}

export function SubjectForm({ subject, busy, onSubmit, onCancelEdit }: SubjectFormProps) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    setName(subject?.name ?? '')
    setCode(subject?.code ?? '')
    setDescription(subject?.description ?? '')
    setValidationError(null)
  }, [subject])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      setValidationError('Name is required.')
      return
    }
    setValidationError(null)
    onSubmit({
      name: name.trim(),
      code: code.trim() || null,
      description: description.trim() || null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField
        label="Subject name"
        htmlFor="subject-name"
        required
        error={validationError ?? undefined}
      >
        <TextInput
          id="subject-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={120}
          placeholder="e.g. Database Management Systems"
        />
      </FormField>

      <FormField label="Code" htmlFor="subject-code" hint="Short code, e.g. DBMS.">
        <TextInput
          id="subject-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={20}
        />
      </FormField>

      <FormField label="Description" htmlFor="subject-description">
        <TextArea
          id="subject-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={3}
        />
      </FormField>

      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : subject ? 'Save changes' : 'Add subject'}
        </Button>
        {subject && (
          <Button variant="ghost" onClick={onCancelEdit} disabled={busy}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
