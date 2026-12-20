import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { syllabusSectionFixture } from '../test/fixtures'
import { SyllabusPage } from './SyllabusPage'

vi.mock('../hooks/useSemesterOptions', () => ({
  useSemesterOptions: () => ({ options: [], loading: false, error: null }),
}))

vi.mock('../hooks/useSubjects', () => ({
  useSubjects: () => [],
}))

vi.mock('../services/syllabus', () => ({
  listAllSyllabusSections: vi.fn(),
}))

import { listAllSyllabusSections } from '../services/syllabus'

const listMock = vi.mocked(listAllSyllabusSections)

function renderPage() {
  return render(
    <MemoryRouter>
      <SyllabusPage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('SyllabusPage', () => {
  it('shows verified sections with units and topics', async () => {
    listMock.mockResolvedValue([syllabusSectionFixture])

    renderPage()

    expect(await screen.findByText('IT-501 · Operating System')).toBeInTheDocument()
    expect(screen.getByText('Unit 1 · Introduction')).toBeInTheDocument()
    expect(screen.getByText('Introduction to Operating Systems')).toBeInTheDocument()
  })

  it('shows an empty state when no syllabus is verified', async () => {
    listMock.mockResolvedValue([])

    renderPage()

    expect(await screen.findByText('No verified syllabus yet')).toBeInTheDocument()
  })
})
