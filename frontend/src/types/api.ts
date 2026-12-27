export interface Subject {
  id: string
  name: string
  code: string | null
  description: string | null
}

export interface Author {
  id: string
  name: string
  bio: string | null
}

export type BookCopyStatus =
  | 'available'
  | 'issued'
  | 'reserved'
  | 'processing'
  | 'damaged'
  | 'lost'
  | 'withdrawn'

export interface LocationPath {
  library_id: string
  library: string
  floor_id: string
  floor: string
  section_id: string
  section: string
  rack_id: string
  rack: string
  shelf_id: string
  shelf: string
}

export interface BookCopy {
  id: string
  book_id: string
  accession_number: string
  status: BookCopyStatus
  condition: string | null
  notes: string | null
  shelf_id: string | null
  location: LocationPath | null
}

export interface BookListItem {
  id: string
  title: string
  subtitle: string | null
  isbn: string | null
  publisher: string | null
  edition: string | null
  publication_year: number | null
  language: string
  cover_image_url: string | null
  subject: Subject | null
  authors: Author[]
  total_copies: number
  available_copies: number
}

export interface BookDetail extends BookListItem {
  description: string | null
  keywords: string[]
  copies: BookCopy[]
}

export interface Page<T> {
  items: T[]
  total: number
  page: number
  page_size: number
}

export type BookSort =
  | 'title'
  | '-title'
  | 'publication_year'
  | '-publication_year'
  | 'created_at'
  | '-created_at'

export interface BookSearchParams {
  q?: string
  subject_id?: string
  author_id?: string
  available_only?: boolean
  page?: number
  page_size?: number
  sort?: BookSort
}

export interface Library {
  id: string
  name: string
  code: string | null
  address: string | null
}

export interface University {
  id: string
  name: string
  code: string
}

export interface Program {
  id: string
  university_id: string
  name: string
  code: string
}

export interface Branch {
  id: string
  program_id: string
  name: string
  code: string
}

export interface Semester {
  id: string
  branch_id: string
  number: number
  name: string | null
}

export type SyllabusDocumentStatus =
  | 'uploaded'
  | 'processing'
  | 'ready_for_review'
  | 'verified'
  | 'failed'

export interface SyllabusDocument {
  id: string
  semester_id: string
  title: string
  original_filename: string
  file_size: number
  page_count: number | null
  status: SyllabusDocumentStatus
  extraction_method: string | null
  error_message: string | null
  processed_at: string | null
}

export interface SyllabusTopic {
  id: string
  name: string
  description: string | null
}

export interface SyllabusUnit {
  id: string
  section_id: string
  number: number
  title: string
  description: string | null
  topics: SyllabusTopic[]
}

export type SyllabusSectionStatus = 'draft' | 'verified'

export interface BookImportRowError {
  row: number
  message: string
}

export interface BookImportResult {
  created: number
  total_rows: number
  failed: BookImportRowError[]
}

export interface SyllabusSection {
  id: string
  document_id: string
  subject_id: string | null
  title: string
  status: SyllabusSectionStatus
  verified_at: string | null
  units: SyllabusUnit[]
}

export interface Floor {
  id: string
  library_id: string
  name: string
  level: number
}

export interface Section {
  id: string
  floor_id: string
  name: string
  code: string | null
}

export interface Rack {
  id: string
  section_id: string
  code: string
  description: string | null
}

export interface Shelf {
  id: string
  rack_id: string
  code: string
  capacity: number | null
}

/* Request payloads - mirrors of the backend Pydantic schemas. */

export interface BookCreatePayload {
  title: string
  subtitle?: string | null
  isbn?: string | null
  publisher?: string | null
  edition?: string | null
  publication_year?: number | null
  description?: string | null
  language?: string
  cover_image_url?: string | null
  keywords?: string[]
  subject_id?: string | null
  author_ids?: string[]
}

export type BookUpdatePayload = Partial<BookCreatePayload>

export interface BookCopyCreatePayload {
  accession_number: string
  shelf_id?: string | null
  status?: BookCopyStatus
  condition?: string | null
  notes?: string | null
}

export type BookCopyUpdatePayload = Partial<BookCopyCreatePayload>

export interface AuthorCreatePayload {
  name: string
  bio?: string | null
}

export type AuthorUpdatePayload = Partial<AuthorCreatePayload>

export interface SubjectCreatePayload {
  name: string
  code?: string | null
  description?: string | null
}

export type SubjectUpdatePayload = Partial<SubjectCreatePayload>

export interface LibraryCreatePayload {
  name: string
  code?: string | null
  address?: string | null
}

export type LibraryUpdatePayload = Partial<LibraryCreatePayload>

export interface FloorCreatePayload {
  name: string
  level: number
}

export type FloorUpdatePayload = Partial<FloorCreatePayload>

export interface SectionCreatePayload {
  name: string
  code?: string | null
}

export type SectionUpdatePayload = Partial<SectionCreatePayload>

export interface RackCreatePayload {
  code: string
  description?: string | null
}

export type RackUpdatePayload = Partial<RackCreatePayload>

export interface ShelfCreatePayload {
  code: string
  capacity?: number | null
}

export type ShelfUpdatePayload = Partial<ShelfCreatePayload>

export interface UniversityCreatePayload {
  name: string
  code: string
}

export type UniversityUpdatePayload = Partial<UniversityCreatePayload>

export interface ProgramCreatePayload {
  name: string
  code: string
}

export type ProgramUpdatePayload = Partial<ProgramCreatePayload>

export interface BranchCreatePayload {
  name: string
  code: string
}

export type BranchUpdatePayload = Partial<BranchCreatePayload>

export interface SemesterCreatePayload {
  number: number
  name?: string | null
}

export type SemesterUpdatePayload = Partial<SemesterCreatePayload>
