import { useState } from 'react'
import { emptyProgress, type Progress } from '../progress/progress.ts'
import { exportProgress, importProgress } from '../progress/storage.ts'

/** Export and import Progress as a JSON file, so it survives a browser reset or a new machine. */
export function ProgressFile({
  progress,
  update,
}: {
  progress: Progress
  update: (change: (p: Progress) => Progress) => void
}) {
  const [error, setError] = useState<string>()

  const download = () => {
    const blob = new Blob([exportProgress(progress)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'circuit-tracks-coach-progress.json'
    a.click()
    URL.revokeObjectURL(url)
  }

  const upload = async (file: File | undefined) => {
    if (!file) return
    const result = importProgress(await file.text())
    if (result.ok) {
      setError(undefined)
      update(() => result.progress)
    } else {
      setError(result.error)
    }
  }

  return (
    <footer className="progress-file">
      <span className="muted">Your progress is saved in this browser.</span>
      <button type="button" className="link" onClick={download}>
        Export progress
      </button>
      <label className="link">
        Import progress
        <input
          type="file"
          accept="application/json,.json"
          className="visually-hidden"
          onChange={(e) => {
            void upload(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {Object.keys(progress.lessons).length > 0 && (
        <button
          type="button"
          className="link"
          onClick={() => {
            if (
              confirm('Clear all your progress? This cannot be undone unless you have exported it.')
            ) {
              update(() => emptyProgress())
            }
          }}
        >
          Clear progress
        </button>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </footer>
  )
}
