import type { Catalog } from '../lessons/load.ts'
import { orderedPaths } from './learning.ts'
import { useDevice, useDeviceChoice, useDeviceStatus } from './device.tsx'
import { lessonHref } from './useHashRoute.ts'

const help: Record<string, string> = {
  unsupported:
    'This browser can’t talk to MIDI devices. Open this page in Chrome or Edge to connect, or start without connecting.',
  denied:
    'MIDI access was blocked. Allow it in your browser’s site settings (the icon left of the address), then try again.',
  disconnected: 'No Circuit Tracks found. Check the USB cable is in and the device is switched on.',
}

/** First run: connect the Device, or carry on without it. */
export function ConnectPage({ catalog }: { catalog: Catalog }) {
  const device = useDevice()
  const status = useDeviceStatus(device)
  const switcher = useDeviceChoice()
  const firstLesson = orderedPaths(catalog)[0]?.lessons[0]
  const startHref = firstLesson ? lessonHref(firstLesson) : '#/learn'
  const usingEmulator = switcher?.choice === 'emulator'
  const connected = status === 'connected'

  return (
    <section className="connect" aria-labelledby="connect-title">
      <div className="connect-pads" aria-hidden="true">
        {Array.from({ length: 16 }, (_, i) => (
          <span key={i} className={connected || [0, 4, 10, 13].includes(i) ? 'lit' : ''} />
        ))}
      </div>
      <h1 id="connect-title" className="display">
        {connected
          ? usingEmulator
            ? 'Emulator ready'
            : 'Your Circuit Tracks is connected'
          : 'Connect your Circuit Tracks'}
      </h1>

      {connected ? (
        <>
          <p className="lead">
            {usingEmulator
              ? 'You can try the lessons with the emulator, which has simple sounds. You can switch to your Circuit Tracks at any time.'
              : 'Follow along on your device and the app will listen as you play to track your progress.'}
          </p>
          <a className="button primary large" href={startHref}>
            Start the first lesson
          </a>
        </>
      ) : (
        <>
          <p className="lead">
            Plug it into this computer with the USB cable from the box and switch it on. Once it’s
            connected, the app can programme it for you and listen as you play to track your
            progress.
          </p>
          {status !== 'unsupported' && (
            <button
              type="button"
              className="button primary large"
              disabled={status === 'connecting'}
              onClick={() => void device.connect()}
            >
              {status === 'connecting' ? 'Connecting…' : 'Connect Circuit Tracks'}
            </button>
          )}
          <p role="status" className={help[status] ? 'connect-help warn' : 'connect-help'}>
            {help[status] ??
              'Your browser will ask to allow access to MIDI devices. Choose Allow. Works in Chrome and Edge.'}
          </p>
        </>
      )}

      <div className="connect-alternatives">
        {!connected && <a href={startHref}>Not unboxed yet? Start without connecting</a>}
        {switcher &&
          (usingEmulator ? (
            <button type="button" className="link" onClick={() => switcher.choose('circuit')}>
              Use your Circuit Tracks instead
            </button>
          ) : (
            <button type="button" className="link" onClick={() => switcher.choose('emulator')}>
              Don’t have your Circuit Tracks with you? Try the emulator
            </button>
          ))}
      </div>
    </section>
  )
}
