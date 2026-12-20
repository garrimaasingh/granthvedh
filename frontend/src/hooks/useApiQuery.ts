import { useCallback, useEffect, useState } from 'react'

import { toApiError, type ApiError } from '../services/api'

interface UseApiQueryResult<T> {
  data: T | null
  loading: boolean
  error: ApiError | null
  reload: () => void
}

/**
 * Fetch data from the API and expose loading / error / reload state.
 *
 * `key` must capture everything `load` depends on: the effect only re-runs when
 * the key or a reload changes, which keeps request cancellation predictable.
 */
export function useApiQuery<T>(
  key: string,
  load: (signal: AbortSignal) => Promise<T>,
): UseApiQueryResult<T> {
  const [data, setData] = useState<T | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    load(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setData(result)
        setLoading(false)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        setError(toApiError(caught))
        setLoading(false)
      })

    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, reloadKey])

  const reload = useCallback(() => setReloadKey((value) => value + 1), [])

  return { data, loading, error, reload }
}
