import { afterEach, describe, expect, it, vi } from 'vitest'

import {
  ApiError,
  apiRequest,
  getApiBaseUrl,
  resetApiBaseUrl,
  setApiBaseUrl,
} from './api'

function fakeResponse(body: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('apiRequest', () => {
  it('returns parsed JSON on success', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fakeResponse({ status: 'ok' })))

    await expect(apiRequest('/health')).resolves.toEqual({ status: 'ok' })
  })

  it('throws a typed ApiError for domain errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        fakeResponse(
          { error: { code: 'BOOK_NOT_FOUND', message: 'Book was not found' } },
          404,
        ),
      ),
    )

    const error: unknown = await apiRequest('/books/missing').catch((caught) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 404,
      code: 'BOOK_NOT_FOUND',
      message: 'Book was not found',
    })
  })

  it('summarizes FastAPI request-validation errors', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        fakeResponse(
          {
            detail: [
              { loc: ['query', 'page'], msg: 'Input should be a valid integer', type: 'int_parsing' },
            ],
          },
          422,
        ),
      ),
    )

    const error: unknown = await apiRequest('/books').catch((caught) => caught)

    expect(error).toMatchObject({
      status: 422,
      code: 'VALIDATION_ERROR',
      message: 'Input should be a valid integer',
    })
  })

  it('reports network failures as a typed error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error: unknown = await apiRequest('/books').catch((caught) => caught)

    expect(error).toMatchObject({ status: 0, code: 'NETWORK_ERROR' })
    expect((error as ApiError).message).toMatch(/unable to reach/i)
  })

  it('serializes JSON bodies and sets the content type', async () => {
    const fetchMock = vi.fn().mockResolvedValue(fakeResponse({ id: 'book-1' }, 201))
    vi.stubGlobal('fetch', fetchMock)

    await apiRequest('/books', { method: 'POST', body: { title: 'Database Concepts' } })

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(init.method).toBe('POST')
    expect(init.body).toBe(JSON.stringify({ title: 'Database Concepts' }))
    expect((init.headers as Headers).get('Content-Type')).toBe('application/json')
  })
})

describe('server configuration', () => {
  afterEach(() => {
    resetApiBaseUrl()
  })

  it('falls back to the build-time default address', () => {
    resetApiBaseUrl()

    expect(getApiBaseUrl()).toMatch(/^https?:\/\//)
  })

  it('prefers and normalizes a saved runtime address', () => {
    setApiBaseUrl('https://api.example.edu/api/v1/')

    expect(getApiBaseUrl()).toBe('https://api.example.edu/api/v1')
  })
})
