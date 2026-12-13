import { useRef } from 'react'
import type { RecommendedPack } from '../lessons/recommendedPacks.ts'

const loading = {
  pack: [
    'Connect your Circuit Tracks and open the Pack in Components, using Chrome.',
    'Press Send to Circuit Tracks.',
    'Choose a slot.',
  ],
  samples: [
    'Download and unzip, and use the WAV files. The .circuitrhythmpack file is for the Circuit Rhythm.',
    'In Components, press Get Pack from Circuit Tracks, open Samples and drag WAVs onto slots. A Pack holds 64 samples, 196 seconds in all.',
    'Press Send to Circuit Tracks, send only the Samples to keep your Projects and Patches, then choose a slot.',
  ],
}

/**
 * A "Getting the sound" button that pops up sample packs suiting the Lesson, with how to load each one.
 * A pop-up, so that it takes no room from the Step until it is wanted.
 */
export function RecommendedPacks({
  packs,
  backupHref,
}: {
  packs: RecommendedPack[]
  /** The Lesson that shows how to back up, if there is one. */
  backupHref?: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  return (
    <>
      <p className="packs-open">
        <button
          type="button"
          className="button quiet"
          aria-haspopup="dialog"
          onClick={() => dialog.current?.showModal()}
        >
          Getting the sound
        </button>
        <span className="muted">{packs.length} sample packs that suit this style</span>
      </p>
      <dialog
        ref={dialog}
        className="packs"
        aria-labelledby="packs-title"
        // A click that lands on the dialog itself, not its contents, is on the backdrop.
        onClick={(event) => {
          if (event.target === dialog.current) dialog.current.close()
        }}
      >
        <div className="packs-body">
          <header>
            <h3 id="packs-title">Getting the sound</h3>
            <button type="button" className="button quiet" onClick={() => dialog.current?.close()}>
              Close
            </button>
          </header>
          <p className="packs-intro">
            The lessons use the factory sounds. These sample packs lean towards this style.
          </p>
          <p>
            <strong className="packs-warning">Back up first.</strong> Slot 1 is the Circuit Tracks’
            own memory: sending a Pack there replaces what’s in it, your Projects included. Other
            slots need a microSD card.
            {backupHref && (
              <>
                {' '}
                <a href={backupHref}>How to back up</a>.
              </>
            )}
          </p>
          <ul>
            {packs.map((pack) => (
              <li key={pack.url}>
                <h4>
                  <a href={pack.url} target="_blank" rel="noreferrer">
                    {pack.name} <span aria-hidden="true">↗</span>
                    <span className="visually-hidden"> (opens in a new tab)</span>
                  </a>
                  {pack.paid && (
                    <span className="packs-paid" role="img" aria-label="Paid" title="Paid">
                      $
                    </span>
                  )}
                </h4>
                <p className="packs-by">
                  {pack.by}. {pack.cost}.
                </p>
                <p>{pack.about}</p>
                <details>
                  <summary>How to load it</summary>
                  <ol aria-label={`How to load ${pack.name}`}>
                    {loading[pack.format].map((step) => (
                      <li key={step}>{step}</li>
                    ))}
                  </ol>
                </details>
              </li>
            ))}
          </ul>
          <p className="packs-switch">
            To switch Packs with a microSD card in: hold <strong>Shift</strong> and press{' '}
            <strong>Projects</strong>, press the Pack’s pad, then <strong>Play</strong>. The factory
            sounds are in Components as Circuit Tracks Factory Pack.
          </p>
        </div>
      </dialog>
    </>
  )
}
