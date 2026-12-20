import type { Author, AuthorCreatePayload, AuthorUpdatePayload } from '../types/api'
import { apiRequest } from './api'

export function listAuthors(signal?: AbortSignal): Promise<Author[]> {
  return apiRequest('/authors', { signal })
}

export function createAuthor(payload: AuthorCreatePayload): Promise<Author> {
  return apiRequest('/authors', { method: 'POST', body: payload })
}

export function updateAuthor(authorId: string, payload: AuthorUpdatePayload): Promise<Author> {
  return apiRequest(`/authors/${encodeURIComponent(authorId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteAuthor(authorId: string): Promise<void> {
  return apiRequest(`/authors/${encodeURIComponent(authorId)}`, { method: 'DELETE' })
}
