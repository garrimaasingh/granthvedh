import { BrowserRouter, Route, Routes } from 'react-router-dom'

import { AppLayout } from './layouts/AppLayout'
import { BookDetailPage } from './pages/BookDetailPage'
import { CataloguePage } from './pages/CataloguePage'
import { LibraryMapPage } from './pages/LibraryMapPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ServerSettingsPage } from './pages/ServerSettingsPage'
import { SyllabusPage } from './pages/SyllabusPage'
import { AdminHomePage } from './pages/admin/AdminHomePage'
import { AcademicStructurePage } from './pages/admin/AcademicStructurePage'
import { AuthorsAdminPage } from './pages/admin/AuthorsAdminPage'
import { BookCopiesPage } from './pages/admin/BookCopiesPage'
import { BookFormPage } from './pages/admin/BookFormPage'
import { BookImportPage } from './pages/admin/BookImportPage'
import { BooksAdminPage } from './pages/admin/BooksAdminPage'
import { LocationsAdminPage } from './pages/admin/LocationsAdminPage'
import { SubjectsAdminPage } from './pages/admin/SubjectsAdminPage'
import { SyllabusAdminPage } from './pages/admin/SyllabusAdminPage'
import { SyllabusReviewPage } from './pages/admin/SyllabusReviewPage'

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route index element={<CataloguePage />} />
          <Route path="syllabus" element={<SyllabusPage />} />
          <Route path="map" element={<LibraryMapPage />} />
          <Route path="settings" element={<ServerSettingsPage />} />
          <Route path="books/:bookId" element={<BookDetailPage />} />
          <Route path="admin">
            <Route index element={<AdminHomePage />} />
            <Route path="books">
              <Route index element={<BooksAdminPage />} />
              <Route path="new" element={<BookFormPage />} />
              <Route path="import" element={<BookImportPage />} />
              <Route path=":bookId/edit" element={<BookFormPage />} />
              <Route path=":bookId/copies" element={<BookCopiesPage />} />
            </Route>
            <Route path="authors" element={<AuthorsAdminPage />} />
            <Route path="subjects" element={<SubjectsAdminPage />} />
            <Route path="locations" element={<LocationsAdminPage />} />
            <Route path="academic" element={<AcademicStructurePage />} />
            <Route path="syllabus">
              <Route index element={<SyllabusAdminPage />} />
              <Route path=":documentId/review" element={<SyllabusReviewPage />} />
            </Route>
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
