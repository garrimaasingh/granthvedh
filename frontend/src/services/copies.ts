import type { BookCopy, BookCopyUpdatePayload } from '../types/api'
import { apiRequest } from './api'

export function updateCopy(
  copyId: string,
  payload: BookCopyUpdatePayload,
): Promise<BookCopy> {
  return apiRequest(`/copies/${encodeURIComponent(copyId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteCopy(copyId: string): Promise<void> {
  return apiRequest(`/copies/${encodeURIComponent(copyId)}`, { method: 'DELETE' })
}
