import { useEffect, useState } from 'react'

import { toApiError, type ApiError } from '../services/api'
import {
  listFloors,
  listLibraries,
  listRacks,
  listSections,
  listShelves,
} from '../services/locations'
import type { Shelf } from '../types/api'

export interface ShelfOption {
  shelf: Shelf
  path: string
}

interface UseShelfOptionsResult {
  options: ShelfOption[]
  loading: boolean
  error: ApiError | null
  reload: () => void
}

/**
 * Flattens the whole location hierarchy into shelf options with a readable
 * path. The single floor is intentionally omitted from the label.
 */
export function useShelfOptions(): UseShelfOptionsResult {
  const [options, setOptions] = useState<ShelfOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    async function load(signal: AbortSignal): Promise<ShelfOption[]> {
      const libraries = await listLibraries(signal)
      const collected: ShelfOption[] = []
      for (const library of libraries) {
        const floors = await listFloors(library.id, signal)
        for (const floor of floors) {
          const sections = await listSections(floor.id, signal)
          for (const section of sections) {
            const racks = await listRacks(section.id, signal)
            for (const rack of racks) {
              const shelves = await listShelves(rack.id, signal)
              for (const shelf of shelves) {
                collected.push({
                  shelf,
                  path: `${library.name} › ${section.name} › Rack ${rack.code} › Shelf ${shelf.code}`,
                })
              }
            }
          }
        }
      }
      return collected
    }

    load(controller.signal)
      .then((loaded) => {
        if (controller.signal.aborted) return
        setOptions(loaded)
        setLoading(false)
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return
        setError(toApiError(caught))
        setLoading(false)
      })

    return () => controller.abort()
  }, [reloadKey])

  return { options, loading, error, reload: () => setReloadKey((key) => key + 1) }
}
