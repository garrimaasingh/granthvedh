import type { Subject, SubjectCreatePayload, SubjectUpdatePayload } from '../types/api'
import { apiRequest } from './api'

export function listSubjects(signal?: AbortSignal): Promise<Subject[]> {
  return apiRequest('/subjects', { signal })
}

export function createSubject(payload: SubjectCreatePayload): Promise<Subject> {
  return apiRequest('/subjects', { method: 'POST', body: payload })
}

export function updateSubject(
  subjectId: string,
  payload: SubjectUpdatePayload,
): Promise<Subject> {
  return apiRequest(`/subjects/${encodeURIComponent(subjectId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteSubject(subjectId: string): Promise<void> {
  return apiRequest(`/subjects/${encodeURIComponent(subjectId)}`, { method: 'DELETE' })
}
