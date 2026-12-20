import { useEffect, useState } from 'react'

import { toApiError, type ApiError } from '../services/api'
import {
  listBranches,
  listPrograms,
  listSemesters,
  listUniversities,
} from '../services/academic'
import type { Semester } from '../types/api'

export interface SemesterOption {
  semester: Semester
  path: string
}

interface UseSemesterOptionsResult {
  options: SemesterOption[]
  loading: boolean
  error: ApiError | null
}

/** Flattens the academic hierarchy into labelled semester options. */
export function useSemesterOptions(): UseSemesterOptionsResult {
  const [options, setOptions] = useState<SemesterOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<ApiError | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError(null)

    async function load(signal: AbortSignal): Promise<SemesterOption[]> {
      const universities = await listUniversities(signal)
      const collected: SemesterOption[] = []
      for (const university of universities) {
        const programs = await listPrograms(university.id, signal)
        for (const program of programs) {
          const branches = await listBranches(program.id, signal)
          for (const branch of branches) {
            const semesters = await listSemesters(branch.id, signal)
            for (const semester of semesters) {
              collected.push({
                semester,
                path: `${university.code} › ${program.code} › ${branch.code} › Semester ${semester.number}`,
              })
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
  }, [])

  return { options, loading, error }
}
