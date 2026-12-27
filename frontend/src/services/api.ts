const API_BASE_URL_STORAGE_KEY = 'granthvedh.apiBaseUrl'
const DEFAULT_API_BASE_URL: string =
  import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000/api/v1'

export function normalizeApiBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '')
}

/** Runtime server address: saved setting first, build-time default otherwise. */
export function getApiBaseUrl(): string {
  try {
    const stored = window.localStorage.getItem(API_BASE_URL_STORAGE_KEY)
    if (stored?.trim()) return normalizeApiBaseUrl(stored)
  } catch {
    // Storage can be unavailable; fall back to the default.
  }
  return normalizeApiBaseUrl(DEFAULT_API_BASE_URL)
}

export function setApiBaseUrl(url: string): void {
  window.localStorage.setItem(API_BASE_URL_STORAGE_KEY, normalizeApiBaseUrl(url))
}

export function resetApiBaseUrl(): void {
  window.localStorage.removeItem(API_BASE_URL_STORAGE_KEY)
}

export function isInsecureApiUrl(url: string = getApiBaseUrl()): boolean {
  return url.startsWith('http://')
}

/** Round-trips the health endpoint of a candidate server before saving it. */
export async function testApiServer(url: string): Promise<void> {
  const target = normalizeApiBaseUrl(url)
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 5000)
  try {
    const response = await fetch(`${target}/health`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
    if (!response.ok) {
      throw new ApiError(
        response.status,
        'SERVER_UNREACHABLE',
        `The server answered with HTTP ${response.status}.`,
      )
    }
  } catch (caught) {
    if (caught instanceof ApiError) throw caught
    throw new ApiError(
      0,
      'SERVER_UNREACHABLE',
      'Could not reach that server. Check the address and that the backend is running.',
    )
  } finally {
    clearTimeout(timer)
  }
}

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details?: unknown

  constructor(status: number, code: string, message: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

interface ErrorInfo {
  code: string
  message: string
  details?: unknown
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/**
 * The backend uses two error shapes:
 * - domain errors:  { "error": { "code", "message", "details"? } }
 * - validation:     { "detail": [{ "loc", "msg", "type" }] }  (FastAPI 422)
 */
export function parseErrorPayload(status: number, body: unknown): ErrorInfo {
  if (isRecord(body) && isRecord(body.error) && typeof body.error.message === 'string') {
    return {
      code: typeof body.error.code === 'string' ? body.error.code : 'API_ERROR',
      message: body.error.message,
      details: body.error.details,
    }
  }

  if (isRecord(body) && Array.isArray(body.detail)) {
    const messages = body.detail.map((item) =>
      isRecord(item) && typeof item.msg === 'string' ? item.msg : 'Invalid value',
    )
    return {
      code: 'VALIDATION_ERROR',
      message: messages.join('; ') || 'The request was invalid.',
      details: body.detail,
    }
  }

  if (isRecord(body) && typeof body.detail === 'string') {
    return { code: 'API_ERROR', message: body.detail }
  }

  return {
    code: 'API_ERROR',
    message: `The API returned an unexpected response (HTTP ${status}).`,
  }
}

export interface ApiRequestOptions extends Omit<RequestInit, 'body'> {
  /** JSON request body; serialized automatically. */
  body?: unknown
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body: requestBody, ...init } = options
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  const isFormData = requestBody instanceof FormData
  if (requestBody !== undefined && !isFormData) {
    // Let the browser set the multipart boundary for FormData bodies.
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${getApiBaseUrl()}${path}`, {
      ...init,
      headers,
      body:
        requestBody === undefined
          ? undefined
          : isFormData
            ? requestBody
            : JSON.stringify(requestBody),
    })
  } catch {
    throw new ApiError(
      0,
      'NETWORK_ERROR',
      'Unable to reach the Granthवेध API. Check that the backend is running.',
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  const body: unknown = await response.json().catch(() => undefined)

  if (!response.ok) {
    const { code, message, details } = parseErrorPayload(response.status, body)
    throw new ApiError(response.status, code, message, details)
  }

  return body as T
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  return new ApiError(
    0,
    'UNKNOWN_ERROR',
    error instanceof Error ? error.message : 'Something went wrong.',
  )
}
