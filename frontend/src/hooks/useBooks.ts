import { useCallback, useEffect, useState } from 'react'

import { toApiError, type ApiError } from '../services/api'
import { searchBooks } from '../services/books'
import type { BookListItem, BookSearchParams, Page } from '../types/api'

interface UseBooksResult {
  data: Page<BookListItem> | null
  loading: boolean
  error: ApiError | null
  reload: () => void
}

export function useBooks(params: BookSearchParams): UseBooksResult {
  const [data, setData] = useState<Page<BookListItem> | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const paramsKey = JSON.stringify(params)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    searchBooks(params, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return
        setData(page)
        setLoading(false)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        setError(toApiError(caught))
        setLoading(false)
      })

    return () => controller.abort()
    // paramsKey represents params so the effect does not re-run on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [paramsKey, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  return { data, loading, error, reload }
}
