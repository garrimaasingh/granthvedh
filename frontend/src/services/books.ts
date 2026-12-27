import type {
  BookCopy,
  BookCopyCreatePayload,
  BookCreatePayload,
  BookDetail,
  BookImportResult,
  BookListItem,
  BookSearchParams,
  BookUpdatePayload,
  Page,
} from '../types/api'
import { apiRequest } from './api'

function toQueryString(params: BookSearchParams): string {
  const query = new URLSearchParams()
  if (params.q?.trim()) query.set('q', params.q.trim())
  if (params.subject_id) query.set('subject_id', params.subject_id)
  if (params.author_id) query.set('author_id', params.author_id)
  if (params.available_only) query.set('available_only', 'true')
  if (params.page && params.page > 1) query.set('page', String(params.page))
  if (params.page_size) query.set('page_size', String(params.page_size))
  if (params.sort) query.set('sort', params.sort)
  const queryString = query.toString()
  return queryString ? `?${queryString}` : ''
}

export function searchBooks(
  params: BookSearchParams = {},
  signal?: AbortSignal,
): Promise<Page<BookListItem>> {
  return apiRequest(`/books${toQueryString(params)}`, { signal })
}

export function getBook(bookId: string, signal?: AbortSignal): Promise<BookDetail> {
  return apiRequest(`/books/${encodeURIComponent(bookId)}`, { signal })
}

export function createBook(payload: BookCreatePayload): Promise<BookDetail> {
  return apiRequest('/books', { method: 'POST', body: payload })
}

export function importBooksCsv(file: File): Promise<BookImportResult> {
  const formData = new FormData()
  formData.append('file', file)
  return apiRequest('/books/import', { method: 'POST', body: formData })
}

export function updateBook(bookId: string, payload: BookUpdatePayload): Promise<BookDetail> {
  return apiRequest(`/books/${encodeURIComponent(bookId)}`, { method: 'PATCH', body: payload })
}

export function deleteBook(bookId: string): Promise<void> {
  return apiRequest(`/books/${encodeURIComponent(bookId)}`, { method: 'DELETE' })
}

export function listBookCopies(bookId: string, signal?: AbortSignal): Promise<BookCopy[]> {
  return apiRequest(`/books/${encodeURIComponent(bookId)}/copies`, { signal })
}

export function addBookCopy(bookId: string, payload: BookCopyCreatePayload): Promise<BookCopy> {
  return apiRequest(`/books/${encodeURIComponent(bookId)}/copies`, {
    method: 'POST',
    body: payload,
  })
}
