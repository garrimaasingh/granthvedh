import type {
  SyllabusDocument,
  SyllabusDocumentStatus,
  SyllabusSection,
  SyllabusTopic,
  SyllabusUnit,
} from '../types/api'
import { apiRequest, getApiBaseUrl } from './api'

interface SyllabusFilter {
  semester_id?: string
  status?: SyllabusDocumentStatus
}

export function listSyllabusDocuments(
  filters: SyllabusFilter = {},
  signal?: AbortSignal,
): Promise<SyllabusDocument[]> {
  const query = new URLSearchParams()
  if (filters.semester_id) query.set('semester_id', filters.semester_id)
  if (filters.status) query.set('status', filters.status)
  const queryString = query.toString()
  return apiRequest(`/syllabus-documents${queryString ? `?${queryString}` : ''}`, { signal })
}

export function uploadSyllabusDocument(input: {
  file: File
  semesterId: string
  title: string
}): Promise<SyllabusDocument> {
  const formData = new FormData()
  formData.append('file', input.file)
  formData.append('semester_id', input.semesterId)
  formData.append('title', input.title)
  return apiRequest('/syllabus-documents', { method: 'POST', body: formData })
}

export function processSyllabusDocument(
  documentId: string,
): Promise<{ document_id: string; queued: boolean }> {
  return apiRequest(`/syllabus-documents/${encodeURIComponent(documentId)}/process`, {
    method: 'POST',
  })
}

export function deleteSyllabusDocument(documentId: string): Promise<void> {
  return apiRequest(`/syllabus-documents/${encodeURIComponent(documentId)}`, {
    method: 'DELETE',
  })
}

export function syllabusDocumentFileUrl(documentId: string): string {
  return `${getApiBaseUrl()}/syllabus-documents/${encodeURIComponent(documentId)}/file`
}

// ---- structured sections ---------------------------------------------------
export function listSyllabusSections(
  documentId: string,
  signal?: AbortSignal,
): Promise<SyllabusSection[]> {
  return apiRequest(`/syllabus-documents/${encodeURIComponent(documentId)}/sections`, { signal })
}

export function listAllSyllabusSections(
  filters: { subject_id?: string; semester_id?: string; status?: string } = {},
  signal?: AbortSignal,
): Promise<SyllabusSection[]> {
  const query = new URLSearchParams()
  if (filters.subject_id) query.set('subject_id', filters.subject_id)
  if (filters.semester_id) query.set('semester_id', filters.semester_id)
  if (filters.status) query.set('status', filters.status)
  const queryString = query.toString()
  return apiRequest(`/syllabus-sections${queryString ? `?${queryString}` : ''}`, { signal })
}

export function updateSyllabusSection(
  sectionId: string,
  payload: { subject_id?: string | null; title?: string },
): Promise<SyllabusSection> {
  return apiRequest(`/syllabus-sections/${encodeURIComponent(sectionId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function verifySyllabusSection(sectionId: string): Promise<SyllabusSection> {
  return apiRequest(`/syllabus-sections/${encodeURIComponent(sectionId)}/verify`, {
    method: 'POST',
  })
}

export function deleteSyllabusSection(sectionId: string): Promise<void> {
  return apiRequest(`/syllabus-sections/${encodeURIComponent(sectionId)}`, {
    method: 'DELETE',
  })
}

export function createSyllabusUnit(
  sectionId: string,
  payload: { number: number; title: string; description?: string | null },
): Promise<SyllabusUnit> {
  return apiRequest(`/syllabus-sections/${encodeURIComponent(sectionId)}/units`, {
    method: 'POST',
    body: payload,
  })
}

export function deleteSyllabusUnit(unitId: string): Promise<void> {
  return apiRequest(`/syllabus-units/${encodeURIComponent(unitId)}`, { method: 'DELETE' })
}

export function createSyllabusTopic(
  unitId: string,
  payload: { name: string; description?: string | null },
): Promise<SyllabusTopic> {
  return apiRequest(`/syllabus-units/${encodeURIComponent(unitId)}/topics`, {
    method: 'POST',
    body: payload,
  })
}

export function deleteSyllabusTopic(topicId: string): Promise<void> {
  return apiRequest(`/syllabus-topics/${encodeURIComponent(topicId)}`, { method: 'DELETE' })
}
