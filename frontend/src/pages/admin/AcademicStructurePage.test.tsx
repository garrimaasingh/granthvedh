import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { AcademicStructurePage } from './AcademicStructurePage'

vi.mock('../../services/academic', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../services/academic')>()
  return { ...actual, listUniversities: vi.fn(), createUniversity: vi.fn() }
})

import { createUniversity, listUniversities } from '../../services/academic'

const listUniversitiesMock = vi.mocked(listUniversities)
const createUniversityMock = vi.mocked(createUniversity)

function renderPage() {
  return render(
    <MemoryRouter>
      <AcademicStructurePage />
    </MemoryRouter>,
  )
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe('AcademicStructurePage', () => {
  it('lists universities loaded from the API', async () => {
    listUniversitiesMock.mockResolvedValue([{ id: 'u1', name: 'RGPV', code: 'RGPV' }])

    renderPage()

    expect(await screen.findByRole('button', { name: 'RGPV' })).toBeInTheDocument()
  })

  it('creates a university through the API', async () => {
    listUniversitiesMock.mockResolvedValue([])
    createUniversityMock.mockResolvedValue({ id: 'u1', name: 'RGPV', code: 'RGPV' })
    const user = userEvent.setup()

    renderPage()

    await user.type(await screen.findByLabelText(/university name/i), 'RGPV')
    await user.type(screen.getByLabelText(/^code/i), 'RGPV')
    await user.click(screen.getByRole('button', { name: /add university/i }))

    expect(createUniversityMock).toHaveBeenCalledWith({ name: 'RGPV', code: 'RGPV' })
    expect(await screen.findByRole('status')).toHaveTextContent(/created/i)
  })
})
