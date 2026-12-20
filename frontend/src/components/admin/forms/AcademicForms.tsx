import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import type {
  Branch,
  BranchCreatePayload,
  Program,
  ProgramCreatePayload,
  Semester,
  SemesterCreatePayload,
  University,
  UniversityCreatePayload,
} from '../../../types/api'
import { Button } from '../../ui/Button'
import { FormField } from '../fields/FormField'
import { TextInput } from '../fields/inputs'

interface EntityFormProps<TEntity, TPayload> {
  entity: TEntity | null
  busy: boolean
  onSubmit: (payload: TPayload) => void
  onCancelEdit: () => void
}

function FormActions({
  busy,
  editing,
  label,
  onCancel,
}: {
  busy: boolean
  editing: boolean
  label: string
  onCancel: () => void
}) {
  return (
    <div className="flex gap-2">
      <Button type="submit" disabled={busy}>
        {busy ? 'Saving…' : editing ? 'Save changes' : label}
      </Button>
      {editing && (
        <Button variant="ghost" onClick={onCancel} disabled={busy}>
          Cancel
        </Button>
      )}
    </div>
  )
}

function CodeFields({
  name,
  code,
  onName,
  onCode,
  nameLabel,
  namePlaceholder,
  error,
  idPrefix,
}: {
  name: string
  code: string
  onName: (value: string) => void
  onCode: (value: string) => void
  nameLabel: string
  namePlaceholder: string
  error: string | null
  idPrefix: string
}) {
  return (
    <>
      <FormField
        label={nameLabel}
        htmlFor={`${idPrefix}-name`}
        required
        error={error ?? undefined}
      >
        <TextInput
          id={`${idPrefix}-name`}
          value={name}
          onChange={(event) => onName(event.target.value)}
          maxLength={200}
          placeholder={namePlaceholder}
        />
      </FormField>
      <FormField label="Code" htmlFor={`${idPrefix}-code`} required>
        <TextInput
          id={`${idPrefix}-code`}
          value={code}
          onChange={(event) => onCode(event.target.value)}
          maxLength={20}
          placeholder="e.g. CSE"
        />
      </FormField>
    </>
  )
}

export function UniversityForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<University, UniversityCreatePayload>) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(entity?.name ?? '')
    setCode(entity?.code ?? '')
    setError(null)
  }, [entity])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Name is required.')
      return
    }
    if (!code.trim()) {
      setError('Code is required.')
      return
    }
    setError(null)
    onSubmit({ name: name.trim(), code: code.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <CodeFields
        name={name}
        code={code}
        onName={setName}
        onCode={setCode}
        nameLabel="University name"
        namePlaceholder="e.g. Rajiv Gandhi Proudyogiki Vishwavidyalaya"
        error={error}
        idPrefix="university"
      />
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add university"
        onCancel={onCancelEdit}
      />
    </form>
  )
}

export function ProgramForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<Program, ProgramCreatePayload>) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(entity?.name ?? '')
    setCode(entity?.code ?? '')
    setError(null)
  }, [entity])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim() || !code.trim()) {
      setError('Name and code are required.')
      return
    }
    setError(null)
    onSubmit({ name: name.trim(), code: code.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <CodeFields
        name={name}
        code={code}
        onName={setName}
        onCode={setCode}
        nameLabel="Program name"
        namePlaceholder="e.g. B.Tech"
        error={error}
        idPrefix="program"
      />
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add program"
        onCancel={onCancelEdit}
      />
    </form>
  )
}

export function BranchForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<Branch, BranchCreatePayload>) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(entity?.name ?? '')
    setCode(entity?.code ?? '')
    setError(null)
  }, [entity])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim() || !code.trim()) {
      setError('Name and code are required.')
      return
    }
    setError(null)
    onSubmit({ name: name.trim(), code: code.trim() })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <CodeFields
        name={name}
        code={code}
        onName={setName}
        onCode={setCode}
        nameLabel="Branch name"
        namePlaceholder="e.g. Information Technology"
        error={error}
        idPrefix="branch"
      />
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add branch"
        onCancel={onCancelEdit}
      />
    </form>
  )
}

export function SemesterForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<Semester, SemesterCreatePayload>) {
  const [number, setNumber] = useState('')
  const [name, setName] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setNumber(entity ? String(entity.number) : '')
    setName(entity?.name ?? '')
    setError(null)
  }, [entity])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const parsed = Number(number)
    if (!number.trim() || !Number.isInteger(parsed) || parsed < 1 || parsed > 12) {
      setError('Semester number must be a whole number between 1 and 12.')
      return
    }
    setError(null)
    onSubmit({ number: parsed, name: name.trim() || null })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField label="Semester number" htmlFor="semester-number" required error={error ?? undefined}>
        <TextInput
          id="semester-number"
          value={number}
          onChange={(event) => setNumber(event.target.value)}
          inputMode="numeric"
          placeholder="e.g. 5"
        />
      </FormField>
      <FormField label="Display name" htmlFor="semester-name" hint="Optional, e.g. V Semester.">
        <TextInput
          id="semester-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={50}
        />
      </FormField>
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add semester"
        onCancel={onCancelEdit}
      />
    </form>
  )
}
