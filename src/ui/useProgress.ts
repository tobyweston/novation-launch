import { useCallback, useState } from 'react'
import type { Progress } from '../progress/progress.ts'
import { loadProgress, saveProgress } from '../progress/storage.ts'

/** Progress held in React state and saved to the browser on every change. */
export function useProgress(): [Progress, (update: (p: Progress) => Progress) => void] {
  const [progress, setProgress] = useState(loadProgress)
  const update = useCallback((change: (p: Progress) => Progress) => {
    setProgress((current) => {
      const next = change(current)
      saveProgress(next)
      return next
    })
  }, [])
  return [progress, update]
}
