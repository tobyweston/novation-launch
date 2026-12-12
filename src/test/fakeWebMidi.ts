/** A fake of the Web MIDI API, for testing the Web MIDI backend without hardware. */

type Listener = ((event: { data: Uint8Array }) => void) | null

export class FakeInput {
  onmidimessage: Listener = null
  id: string
  name: string
  state: 'connected' | 'disconnected' = 'connected'
  constructor(id: string, name: string) {
    this.id = id
    this.name = name
  }
  readonly type = 'input'
  receive(bytes: number[]) {
    this.onmidimessage?.({ data: new Uint8Array(bytes) })
  }
}

export class FakeOutput {
  sent: number[][] = []
  id: string
  name: string
  state: 'connected' | 'disconnected' = 'connected'
  constructor(id: string, name: string) {
    this.id = id
    this.name = name
  }
  readonly type = 'output'
  send(bytes: number[]) {
    this.sent.push([...bytes])
  }
}

export class FakeMidiAccess {
  inputs = new Map<string, FakeInput>()
  outputs = new Map<string, FakeOutput>()
  onstatechange: ((event: { port: FakeInput | FakeOutput }) => void) | null = null
  sysexEnabled = true

  plugIn(name = 'Circuit Tracks') {
    const input = new FakeInput(`in-${name}`, name)
    const output = new FakeOutput(`out-${name}`, name)
    this.inputs.set(input.id, input)
    this.outputs.set(output.id, output)
    this.onstatechange?.({ port: input })
    this.onstatechange?.({ port: output })
    return { input, output }
  }

  unplug(name = 'Circuit Tracks') {
    for (const map of [this.inputs, this.outputs] as Map<string, FakeInput | FakeOutput>[]) {
      for (const [id, port] of map) {
        if (port.name === name) {
          port.state = 'disconnected'
          map.delete(id)
          this.onstatechange?.({ port })
        }
      }
    }
  }
}

/** A navigator-like object whose requestMIDIAccess resolves to the fake (or rejects). */
export function fakeNavigator(access: FakeMidiAccess | Error) {
  return {
    requestMIDIAccess: (options?: { sysex?: boolean }) => {
      void options
      return access instanceof FakeMidiAccess ? Promise.resolve(access) : Promise.reject(access)
    },
  }
}
