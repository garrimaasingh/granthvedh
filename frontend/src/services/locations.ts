import type {
  Floor,
  FloorCreatePayload,
  FloorUpdatePayload,
  Library,
  LibraryCreatePayload,
  LibraryUpdatePayload,
  Rack,
  RackCreatePayload,
  RackUpdatePayload,
  Section,
  SectionCreatePayload,
  SectionUpdatePayload,
  Shelf,
  ShelfCreatePayload,
  ShelfUpdatePayload,
} from '../types/api'
import { apiRequest } from './api'

// ---- libraries -------------------------------------------------------------
export function listLibraries(signal?: AbortSignal): Promise<Library[]> {
  return apiRequest('/libraries', { signal })
}

export function createLibrary(payload: LibraryCreatePayload): Promise<Library> {
  return apiRequest('/libraries', { method: 'POST', body: payload })
}

export function updateLibrary(
  libraryId: string,
  payload: LibraryUpdatePayload,
): Promise<Library> {
  return apiRequest(`/libraries/${encodeURIComponent(libraryId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteLibrary(libraryId: string): Promise<void> {
  return apiRequest(`/libraries/${encodeURIComponent(libraryId)}`, { method: 'DELETE' })
}

// ---- floors ----------------------------------------------------------------
export function listFloors(libraryId: string, signal?: AbortSignal): Promise<Floor[]> {
  return apiRequest(`/libraries/${encodeURIComponent(libraryId)}/floors`, { signal })
}

export function createFloor(libraryId: string, payload: FloorCreatePayload): Promise<Floor> {
  return apiRequest(`/libraries/${encodeURIComponent(libraryId)}/floors`, {
    method: 'POST',
    body: payload,
  })
}

export function updateFloor(floorId: string, payload: FloorUpdatePayload): Promise<Floor> {
  return apiRequest(`/floors/${encodeURIComponent(floorId)}`, { method: 'PATCH', body: payload })
}

export function deleteFloor(floorId: string): Promise<void> {
  return apiRequest(`/floors/${encodeURIComponent(floorId)}`, { method: 'DELETE' })
}

// ---- sections --------------------------------------------------------------
export function listSections(floorId: string, signal?: AbortSignal): Promise<Section[]> {
  return apiRequest(`/floors/${encodeURIComponent(floorId)}/sections`, { signal })
}

export function createSection(
  floorId: string,
  payload: SectionCreatePayload,
): Promise<Section> {
  return apiRequest(`/floors/${encodeURIComponent(floorId)}/sections`, {
    method: 'POST',
    body: payload,
  })
}

export function updateSection(
  sectionId: string,
  payload: SectionUpdatePayload,
): Promise<Section> {
  return apiRequest(`/sections/${encodeURIComponent(sectionId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteSection(sectionId: string): Promise<void> {
  return apiRequest(`/sections/${encodeURIComponent(sectionId)}`, { method: 'DELETE' })
}

// ---- racks -----------------------------------------------------------------
export function listRacks(sectionId: string, signal?: AbortSignal): Promise<Rack[]> {
  return apiRequest(`/sections/${encodeURIComponent(sectionId)}/racks`, { signal })
}

export function createRack(sectionId: string, payload: RackCreatePayload): Promise<Rack> {
  return apiRequest(`/sections/${encodeURIComponent(sectionId)}/racks`, {
    method: 'POST',
    body: payload,
  })
}

export function updateRack(rackId: string, payload: RackUpdatePayload): Promise<Rack> {
  return apiRequest(`/racks/${encodeURIComponent(rackId)}`, { method: 'PATCH', body: payload })
}

export function deleteRack(rackId: string): Promise<void> {
  return apiRequest(`/racks/${encodeURIComponent(rackId)}`, { method: 'DELETE' })
}

// ---- shelves ---------------------------------------------------------------
export function listShelves(rackId: string, signal?: AbortSignal): Promise<Shelf[]> {
  return apiRequest(`/racks/${encodeURIComponent(rackId)}/shelves`, { signal })
}

export function createShelf(rackId: string, payload: ShelfCreatePayload): Promise<Shelf> {
  return apiRequest(`/racks/${encodeURIComponent(rackId)}/shelves`, {
    method: 'POST',
    body: payload,
  })
}

export function updateShelf(shelfId: string, payload: ShelfUpdatePayload): Promise<Shelf> {
  return apiRequest(`/shelves/${encodeURIComponent(shelfId)}`, {
    method: 'PATCH',
    body: payload,
  })
}

export function deleteShelf(shelfId: string): Promise<void> {
  return apiRequest(`/shelves/${encodeURIComponent(shelfId)}`, { method: 'DELETE' })
}
