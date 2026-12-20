import { useEffect, useState } from 'react'

import { listSubjects } from '../services/subjects'
import type { Subject } from '../types/api'

export function useSubjects(): Subject[] {
  const [subjects, setSubjects] = useState<Subject[]>([])

  useEffect(() => {
    const controller = new AbortController()
    listSubjects(controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setSubjects(items)
      })
      .catch(() => {
        // The subject filter is an enhancement; the catalogue still works
        // without it, so failures are intentionally silent here.
      })
    return () => controller.abort()
  }, [])

  return subjects
}
