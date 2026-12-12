import { createContext, useContext, useEffect, useSyncExternalStore } from 'react'
import type { Emulator } from '../emulator/emulator.ts'
import type { Target } from '../lessons/schema.ts'
import { toSong } from '../lessons/target.ts'

/** A separate Emulator used only to play Lesson targets, so it never acts as the Device. */
export const PreviewContext = createContext<Emulator | null>(null)

export function HearTarget({ target }: { target: Target }) {
  const preview = useContext(PreviewContext)
  const playing = useSyncExternalStore(
    preview?.subscribeState ?? (() => () => {}),
    () => preview?.state().playing ?? false,
  )

  // Stop when the learner leaves the lesson.
  useEffect(() => () => preview?.stop(), [preview])

  if (!preview) return null

  return playing ? (
    <button type="button" className="button" onClick={() => preview.stop()}>
      Stop
    </button>
  ) : (
    <button
      type="button"
      className="button"
      onClick={() => {
        preview.loadSong(toSong(target))
        preview.play()
      }}
    >
      Hear the finished part
    </button>
  )
}
