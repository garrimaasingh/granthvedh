import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { subjectFixture, syllabusSectionFixture } from '../../test/fixtures'
import { SyllabusReviewPage } from './SyllabusReviewPage'

vi.mock('../../services/syllabus', () => ({
  listSyllabusSections: vi.fn(),
  updateSyllabusSection: vi.fn(),
  verifySyllabusSection: vi.fn(),
  deleteSyllabusSection: vi.fn(),
  createSyllabusUnit: vi.fn(),
  deleteSyllabusUnit: vi.fn(),
  createSyllabusTopic: vi.fn(),
  deleteSyllabusTopic: vi.fn(),
}))

vi.mock('../../services/subjects', () => ({
  listSubjects: vi.fn(),
}))

import { listSyllabusSections, updateSyllabusSection } from '../../services/syllabus'
import { listSubjects } from '../../services/subjects'

const listSectionsMock = vi.mocked(listSyllabusSections)
const updateSectionMock = vi.mocked(updateSyllabusSection)
const listSubjectsMock = vi.mocked(listSubjects)

function renderPage() {
  return render(
    <MemoryRouter initialEntries={['/admin/syllabus/doc-1/review']}>
      <Routes>
        <Route path="/admin/syllabus/:documentId/review" element={<SyllabusReviewPage />} />
      </Routes>
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
  listSubjectsMock.mockResolvedValue([subjectFixture])
})

describe('SyllabusReviewPage', () => {
  it('renders parsed sections with units and topics', async () => {
    listSectionsMock.mockResolvedValue([syllabusSectionFixture])

    renderPage()

    expect(await screen.findByText('IT-501 · Operating System')).toBeInTheDocument()
    expect(screen.getByText('Unit 1 · Introduction')).toBeInTheDocument()
    expect(screen.getByText('Introduction to Operating Systems')).toBeInTheDocument()
  })

  it('assigns a subject to a section through the API', async () => {
    listSectionsMock.mockResolvedValue([syllabusSectionFixture])
    updateSectionMock.mockResolvedValue({
      ...syllabusSectionFixture,
      subject_id: subjectFixture.id,
    })
    const user = userEvent.setup()

    renderPage()

    await user.selectOptions(await screen.findByLabelText(/subject/i), subjectFixture.id)

    expect(updateSectionMock).toHaveBeenCalledWith('section-1', {
      subject_id: subjectFixture.id,
    })
    expect(await screen.findByRole('status')).toHaveTextContent(/subject updated/i)
  })
})
