import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { syllabusDocumentFixture } from '../../test/fixtures'
import { SyllabusAdminPage } from './SyllabusAdminPage'

vi.mock('../../hooks/useSemesterOptions', () => ({
  useSemesterOptions: () => ({
    options: [
      {
        semester: { id: 'semester-1', branch_id: 'branch-1', number: 5, name: 'V Semester' },
        path: 'RGPV › BTECH › IT › Semester 5',
      },
    ],
    loading: false,
    error: null,
  }),
}))

vi.mock('../../services/syllabus', () => ({
  listSyllabusDocuments: vi.fn(),
  uploadSyllabusDocument: vi.fn(),
  processSyllabusDocument: vi.fn(),
  deleteSyllabusDocument: vi.fn(),
  syllabusDocumentFileUrl: vi.fn(() => 'http://api/file.pdf'),
}))

import {
  listSyllabusDocuments,
  processSyllabusDocument,
  uploadSyllabusDocument,
} from '../../services/syllabus'

const listMock = vi.mocked(listSyllabusDocuments)
const processMock = vi.mocked(processSyllabusDocument)
const uploadMock = vi.mocked(uploadSyllabusDocument)

function renderPage() {
  return render(
    <MemoryRouter>
      <SyllabusAdminPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('SyllabusAdminPage', () => {
  it('lists uploaded syllabus documents', async () => {
    listMock.mockResolvedValue([syllabusDocumentFixture])

    renderPage()

    expect(await screen.findByText('RGPV IT Sem 5')).toBeInTheDocument()
    expect(screen.getByText('Ready for review')).toBeInTheDocument()
    expect(screen.getByText(/17 pages/)).toBeInTheDocument()
  })

  it('queues text extraction for a document', async () => {
    listMock.mockResolvedValue([syllabusDocumentFixture])
    processMock.mockResolvedValue({ document_id: 'doc-1', queued: true })
    const user = userEvent.setup()

    renderPage()

    await user.click(await screen.findByRole('button', { name: /extract text/i }))

    expect(processMock).toHaveBeenCalledWith('doc-1')
    expect(await screen.findByRole('status')).toHaveTextContent(/queued/i)
  })

  it('uploads a syllabus PDF through the API', async () => {
    listMock.mockResolvedValue([])
    uploadMock.mockResolvedValue(syllabusDocumentFixture)
    const user = userEvent.setup()

    renderPage()

    await user.type(await screen.findByLabelText(/^title/i), 'RGPV IT Sem 5')
    await user.selectOptions(screen.getByLabelText(/^semester/i), 'semester-1')
    const file = new File(['%PDF-1.4'], 'syllabus.pdf', { type: 'application/pdf' })
    await user.upload(screen.getByLabelText(/syllabus pdf/i), file)
    await user.click(screen.getByRole('button', { name: /upload syllabus/i }))

    expect(uploadMock).toHaveBeenCalledWith({
      file,
      semesterId: 'semester-1',
      title: 'RGPV IT Sem 5',
    })
  })
})
