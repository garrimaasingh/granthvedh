import type {
  Branch,
  BranchCreatePayload,
  BranchUpdatePayload,
  Program,
  ProgramCreatePayload,
  ProgramUpdatePayload,
  Semester,
  SemesterCreatePayload,
  SemesterUpdatePayload,
  University,
  UniversityCreatePayload,
  UniversityUpdatePayload,
} from '../types/api'
import { apiRequest } from './api'

// ---- universities ------------------------------------------------------------
export function listUniversities(signal?: AbortSignal): Promise<University[]> {
  return apiRequest('/universities', { signal })
}

export function createUniversity(payload: UniversityCreatePayload): Promise<University> {
  return apiRequest('/universities', { method: 'POST', body: payload })
}

export function updateUniversity(
  universityId: string,
  payload: UniversityUpdatePayload,
): Promise<University> {
  return apiRequest(`/universities/${encodeURIComponent(universityId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteUniversity(universityId: string): Promise<void> {
  return apiRequest(`/universities/${encodeURIComponent(universityId)}`, { method: 'DELETE' })
}

// ---- programs ----------------------------------------------------------------
export function listPrograms(universityId: string, signal?: AbortSignal): Promise<Program[]> {
  return apiRequest(`/universities/${encodeURIComponent(universityId)}/programs`, { signal })
}

export function createProgram(
  universityId: string,
  payload: ProgramCreatePayload,
): Promise<Program> {
  return apiRequest(`/universities/${encodeURIComponent(universityId)}/programs`, {
    method: 'POST',
    body: payload,
  })
}

export function updateProgram(
  programId: string,
  payload: ProgramUpdatePayload,
): Promise<Program> {
  return apiRequest(`/programs/${encodeURIComponent(programId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteProgram(programId: string): Promise<void> {
  return apiRequest(`/programs/${encodeURIComponent(programId)}`, { method: 'DELETE' })
}

// ---- branches ----------------------------------------------------------------
export function listBranches(programId: string, signal?: AbortSignal): Promise<Branch[]> {
  return apiRequest(`/programs/${encodeURIComponent(programId)}/branches`, { signal })
}

export function createBranch(
  programId: string,
  payload: BranchCreatePayload,
): Promise<Branch> {
  return apiRequest(`/programs/${encodeURIComponent(programId)}/branches`, {
    method: 'POST',
    body: payload,
  })
}

export function updateBranch(branchId: string, payload: BranchUpdatePayload): Promise<Branch> {
  return apiRequest(`/branches/${encodeURIComponent(branchId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteBranch(branchId: string): Promise<void> {
  return apiRequest(`/branches/${encodeURIComponent(branchId)}`, { method: 'DELETE' })
}

// ---- semesters ---------------------------------------------------------------
export function listSemesters(branchId: string, signal?: AbortSignal): Promise<Semester[]> {
  return apiRequest(`/branches/${encodeURIComponent(branchId)}/semesters`, { signal })
}

export function createSemester(
  branchId: string,
  payload: SemesterCreatePayload,
): Promise<Semester> {
  return apiRequest(`/branches/${encodeURIComponent(branchId)}/semesters`, {
    method: 'POST',
    body: payload,
  })
}

export function updateSemester(
  semesterId: string,
  payload: SemesterUpdatePayload,
): Promise<Semester> {
  return apiRequest(`/semesters/${encodeURIComponent(semesterId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteSemester(semesterId: string): Promise<void> {
  return apiRequest(`/semesters/${encodeURIComponent(semesterId)}`, { method: 'DELETE' })
}
