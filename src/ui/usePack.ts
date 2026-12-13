import { useCallback, useEffect, useState } from 'react'
import type { DeviceAdapter } from '../device/adapter.ts'
import { readPack, type PackInfo } from '../device/pack.ts'
import { useDeviceStatus } from './device.tsx'

/** One read per Device, shared between lessons until it is unplugged or read again. */
const reads = new WeakMap<DeviceAdapter, Promise<PackInfo | undefined>>()

/** The Pack loaded on the connected Device, when `wanted` and the Device answers. */
export function usePack(device: DeviceAdapter, wanted: boolean) {
  const status = useDeviceStatus(device)
  const [result, setResult] = useState<{ device: DeviceAdapter; pack?: PackInfo }>()
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (status !== 'connected') {
      reads.delete(device)
      return
    }
    if (!wanted) return
    let current = true
    const read = reads.get(device) ?? readPack(device)
    reads.set(device, read)
    void read.then((pack) => {
      if (current) setResult({ device, pack })
    })
    return () => {
      current = false
    }
  }, [device, status, wanted, attempt])

  const readAgain = useCallback(() => {
    reads.delete(device)
    setResult(undefined)
    setAttempt((n) => n + 1)
  }, [device])

  const pack = status === 'connected' && result?.device === device ? result.pack : undefined
  return { pack, readAgain }
}
