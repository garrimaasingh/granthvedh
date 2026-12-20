import { useCallback, useEffect, useState } from 'react'

import { toApiError, type ApiError } from '../services/api'
import { getBook } from '../services/books'
import type { BookDetail } from '../types/api'

interface UseBookResult {
  data: BookDetail | null
  loading: boolean
  error: ApiError | null
  reload: () => void
}

export function useBook(bookId: string | undefined): UseBookResult {
  const [data, setData] = useState<BookDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!bookId) {
      setLoading(false)
      return
    }
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    getBook(bookId, controller.signal)
      .then((book) => {
        if (controller.signal.aborted) return
        setData(book)
        setLoading(false)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        setError(toApiError(caught))
        setLoading(false)
      })

    return () => controller.abort()
  }, [bookId, reloadKey])

  const reload = useCallback(() => setReloadKey((key) => key + 1), [])

  return { data, loading, error, reload }
}
