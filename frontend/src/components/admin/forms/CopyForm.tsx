import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import type { ShelfOption } from '../../../hooks/useShelfOptions'
import type { BookCopy, BookCopyStatus } from '../../../types/api'
import { Button } from '../../ui/Button'
import { FormField } from '../fields/FormField'
import { Select, TextArea, TextInput } from '../fields/inputs'

export interface CopyFormValues {
  accessionNumber: string
  shelfId: string | null
  status: BookCopyStatus
  condition: string | null
  notes: string | null
}

const STATUS_OPTIONS: { value: BookCopyStatus; label: string }[] = [
  { value: 'processing', label: 'Processing' },
  { value: 'available', label: 'Available' },
  { value: 'issued', label: 'Issued' },
  { value: 'reserved', label: 'Reserved' },
  { value: 'damaged', label: 'Damaged' },
  { value: 'lost', label: 'Lost' },
  { value: 'withdrawn', label: 'Withdrawn' },
]

interface CopyFormProps {
  copy: BookCopy | null
  shelfOptions: ShelfOption[]
  shelvesLoading?: boolean
  busy: boolean
  onSubmit: (values: CopyFormValues) => void
  onCancelEdit: () => void
}

export function CopyForm({
  copy,
  shelfOptions,
  shelvesLoading = false,
  busy,
  onSubmit,
  onCancelEdit,
}: CopyFormProps) {
  const [accessionNumber, setAccessionNumber] = useState('')
  const [shelfId, setShelfId] = useState('')
  const [status, setStatus] = useState<BookCopyStatus>('processing')
  const [condition, setCondition] = useState('')
  const [notes, setNotes] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    setAccessionNumber(copy?.accession_number ?? '')
    setShelfId(copy?.shelf_id ?? '')
    setStatus(copy?.status ?? 'processing')
    setCondition(copy?.condition ?? '')
    setNotes(copy?.notes ?? '')
    setValidationError(null)
  }, [copy])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!copy && !accessionNumber.trim()) {
      setValidationError('Accession number is required.')
      return
    }
    if (status === 'available' && !shelfId) {
      setValidationError('Assign a shelf before marking a copy as available.')
      return
    }
    setValidationError(null)
    onSubmit({
      accessionNumber: accessionNumber.trim(),
      shelfId: shelfId || null,
      status,
      condition: condition.trim() || null,
      notes: notes.trim() || null,
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField
        label="Accession number"
        htmlFor="copy-accession"
        required={!copy}
        hint={copy ? 'Accession numbers are immutable.' : undefined}
        error={validationError ?? undefined}
      >
        <TextInput
          id="copy-accession"
          value={accessionNumber}
          onChange={(event) => setAccessionNumber(event.target.value)}
          disabled={Boolean(copy)}
          maxLength={50}
          placeholder="e.g. ACC-1004"
        />
      </FormField>

      <FormField
        label="Shelf"
        htmlFor="copy-shelf"
        hint={
          shelvesLoading
            ? 'Loading shelves…'
            : 'A copy must be shelved before it can be marked available.'
        }
      >
        <Select
          id="copy-shelf"
          value={shelfId}
          onChange={(event) => setShelfId(event.target.value)}
          disabled={shelvesLoading}
        >
          <option value="">Not shelved yet</option>
          {shelfOptions.map((option) => (
            <option key={option.shelf.id} value={option.shelf.id}>
              {option.path}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Status" htmlFor="copy-status">
        <Select
          id="copy-status"
          value={status}
          onChange={(event) => setStatus(event.target.value as BookCopyStatus)}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </Select>
      </FormField>

      <FormField label="Condition" htmlFor="copy-condition">
        <TextInput
          id="copy-condition"
          value={condition}
          onChange={(event) => setCondition(event.target.value)}
          maxLength={50}
          placeholder="e.g. good, worn"
        />
      </FormField>

      <FormField label="Notes" htmlFor="copy-notes">
        <TextArea
          id="copy-notes"
          value={notes}
          onChange={(event) => setNotes(event.target.value)}
          rows={2}
        />
      </FormField>

      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : copy ? 'Save changes' : 'Register copy'}
        </Button>
        {copy && (
          <Button variant="ghost" onClick={onCancelEdit} disabled={busy}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
