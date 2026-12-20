import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'

import type { Author, AuthorCreatePayload } from '../../../types/api'
import { Button } from '../../ui/Button'
import { FormField } from '../fields/FormField'
import { TextArea, TextInput } from '../fields/inputs'

interface AuthorFormProps {
  author: Author | null
  busy: boolean
  onSubmit: (payload: AuthorCreatePayload) => void
  onCancelEdit: () => void
}

export function AuthorForm({ author, busy, onSubmit, onCancelEdit }: AuthorFormProps) {
  const [name, setName] = useState('')
  const [bio, setBio] = useState('')
  const [validationError, setValidationError] = useState<string | null>(null)

  useEffect(() => {
    setName(author?.name ?? '')
    setBio(author?.bio ?? '')
    setValidationError(null)
  }, [author])

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!name.trim()) {
      setValidationError('Name is required.')
      return
    }
    setValidationError(null)
    onSubmit({ name: name.trim(), bio: bio.trim() || null })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <FormField
        label="Author name"
        htmlFor="author-name"
        required
        error={validationError ?? undefined}
      >
        <TextInput
          id="author-name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={200}
          placeholder="e.g. Abraham Silberschatz"
        />
      </FormField>

      <FormField label="Bio" htmlFor="author-bio" hint="Optional short biography.">
        <TextArea
          id="author-bio"
          value={bio}
          onChange={(event) => setBio(event.target.value)}
          rows={3}
        />
      </FormField>

      <div className="flex gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? 'Saving…' : author ? 'Save changes' : 'Add author'}
        </Button>
        {author && (
          <Button variant="ghost" onClick={onCancelEdit} disabled={busy}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  )
}
