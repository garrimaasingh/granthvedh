import type { Author, BookCopy, BookDetail, BookListItem, Page, Shelf, Subject } from '../types/api'

export const subjectFixture: Subject = {
  id: 'subject-1',
  name: 'Database Management',
  code: 'DBMS',
  description: null,
}

export const authorFixture: Author = {
  id: 'author-1',
  name: 'Abraham Silberschatz',
  bio: null,
}

export const bookListItemFixture: BookListItem = {
  id: 'book-1',
  title: 'Database System Concepts',
  subtitle: 'A comprehensive introduction',
  isbn: '978-0073523323',
  publisher: 'McGraw-Hill',
  edition: '6th',
  publication_year: 2010,
  language: 'English',
  cover_image_url: null,
  subject: subjectFixture,
  authors: [authorFixture],
  total_copies: 3,
  available_copies: 2,
}

export const bookCopyFixture: BookCopy = {
  id: 'copy-1',
  book_id: 'book-1',
  accession_number: 'ACC-1001',
  status: 'available',
  condition: null,
  notes: null,
  shelf_id: 'shelf-1',
  location: {
    library_id: 'library-1',
    library: 'Central Library',
    floor_id: 'floor-1',
    floor: 'First Floor',
    section_id: 'section-1',
    section: 'Computer Science',
    rack_id: 'rack-1',
    rack: 'B4',
    shelf_id: 'shelf-1',
    shelf: '3',
  },
}

export const bookDetailFixture: BookDetail = {
  ...bookListItemFixture,
  description: 'The fundamental concepts of database management.',
  keywords: ['database', 'relational'],
  copies: [
    bookCopyFixture,
    {
      ...bookCopyFixture,
      id: 'copy-2',
      accession_number: 'ACC-1002',
      status: 'processing',
      shelf_id: null,
      location: null,
    },
  ],
}

export const bookPageFixture: Page<BookListItem> = {
  items: [bookListItemFixture],
  total: 1,
  page: 1,
  page_size: 9,
}

export const shelfFixture: Shelf = {
  id: 'shelf-1',
  rack_id: 'rack-1',
  code: '3',
  capacity: 40,
}

export const emptyBookPageFixture: Page<BookListItem> = {
  items: [],
  total: 0,
  page: 1,
  page_size: 9,
}
