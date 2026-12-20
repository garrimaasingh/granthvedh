import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import type {
  Library,
  LibraryCreatePayload,
  Rack,
  RackCreatePayload,
  Section,
  SectionCreatePayload,
  Shelf,
  ShelfCreatePayload,
} from '../../../types/api'
import { Button } from '../../ui/Button'
import { FormField } from '../fields/FormField'
import { TextArea, TextInput } from '../fields/inputs'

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

export function LibraryForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<Library, LibraryCreatePayload>) {
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [address, setAddress] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setName(entity?.name ?? '')
    setCode(entity?.code ?? '')
    setAddress(entity?.address ?? '')
    setError(null)
  }, [entity])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      setError('Name is required.')
      return
    }
    setError(null)
    onSubmit({ name: name.trim(), code: code.trim() || null, address: address.trim() || null })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField label="Library name" htmlFor="library-name" required error={error ?? undefined}>
        <TextInput
          id="library-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={150}
          placeholder="e.g. Central Library"
        />
      </FormField>
      <FormField label="Code" htmlFor="library-code" hint="Optional short code.">
        <TextInput
          id="library-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={20}
        />
      </FormField>
      <FormField label="Address" htmlFor="library-address">
        <TextArea
          id="library-address"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          rows={2}
        />
      </FormField>
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add library"
        onCancel={onCancelEdit}
      />
    </form>
  )
}

export function SectionForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<Section, SectionCreatePayload>) {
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
    setError(null)
    onSubmit({ name: name.trim(), code: code.trim() || null })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField label="Section name" htmlFor="section-name" required error={error ?? undefined}>
        <TextInput
          id="section-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={100}
          placeholder="e.g. Computer Science"
        />
      </FormField>
      <FormField label="Code" htmlFor="section-code">
        <TextInput
          id="section-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={20}
        />
      </FormField>
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add section"
        onCancel={onCancelEdit}
      />
    </form>
  )
}

export function RackForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<Rack, RackCreatePayload>) {
  const [code, setCode] = useState('')
  const [description, setDescription] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setCode(entity?.code ?? '')
    setDescription(entity?.description ?? '')
    setError(null)
  }, [entity])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!code.trim()) {
      setError('Rack code is required.')
      return
    }
    setError(null)
    onSubmit({ code: code.trim(), description: description.trim() || null })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField label="Rack code" htmlFor="rack-code" required error={error ?? undefined}>
        <TextInput
          id="rack-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={20}
          placeholder="e.g. B4"
        />
      </FormField>
      <FormField label="Description" htmlFor="rack-description">
        <TextArea
          id="rack-description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          rows={2}
        />
      </FormField>
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add rack"
        onCancel={onCancelEdit}
      />
    </form>
  )
}

export function ShelfForm({
  entity,
  busy,
  onSubmit,
  onCancelEdit,
}: EntityFormProps<Shelf, ShelfCreatePayload>) {
  const [code, setCode] = useState('')
  const [capacity, setCapacity] = useState('')
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    setCode(entity?.code ?? '')
    setCapacity(entity?.capacity ? String(entity.capacity) : '')
    setError(null)
  }, [entity])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!code.trim()) {
      setError('Shelf code is required.')
      return
    }
    const capacityValue = capacity.trim() ? Number(capacity) : null
    if (capacityValue !== null && (!Number.isInteger(capacityValue) || capacityValue <= 0)) {
      setError('Capacity must be a positive whole number.')
      return
    }
    setError(null)
    onSubmit({ code: code.trim(), capacity: capacityValue })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField label="Shelf code" htmlFor="shelf-code" required error={error ?? undefined}>
        <TextInput
          id="shelf-code"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          maxLength={20}
          placeholder="e.g. 3"
        />
      </FormField>
      <FormField label="Capacity" htmlFor="shelf-capacity" hint="Optional number of copies.">
        <TextInput
          id="shelf-capacity"
          value={capacity}
          onChange={(event) => setCapacity(event.target.value)}
          inputMode="numeric"
        />
      </FormField>
      <FormActions
        busy={busy}
        editing={entity !== null}
        label="Add shelf"
        onCancel={onCancelEdit}
      />
    </form>
  )
}
