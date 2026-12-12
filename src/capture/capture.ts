/**
 * MIDI Capture: record what the Device actually sends during a known list of actions, and save it
 * as a fixture file (see CONTEXT.md). The first captures answer which button presses send MIDI,
 * and become the ground truth the Emulator is tested against.
 */
import type { DeviceMessage } from '../device/adapter.ts'
import type { PanelMap } from '../panel/panelMap.ts'

export type CaptureAction = {
  id: string
  label: string
  /** What to do, when the label isn't enough. */
  instructions?: string
  /** The Control to highlight on the panel. */
  control?: string
}

export type Capture = { actionId: string; label: string; messages: DeviceMessage[] }

/** Every button and knob, then the actions that settle open questions in the PRD. */
export function buildCapturePlan(map: PanelMap): CaptureAction[] {
  const controls = map.controls.filter((c) => c.shape !== 'pad')
  const perControl = controls.flatMap((c): CaptureAction[] => {
    if (c.shape === 'knob') {
      return [
        {
          id: `turn-${c.id}`,
          label: `Turn ${c.label}`,
          instructions: 'Turn it slowly from fully left to fully right.',
          control: c.id,
        },
      ]
    }
    const actions: CaptureAction[] = [
      { id: `press-${c.id}`, label: `Press ${c.label}`, control: c.id },
    ]
    if (c.shift) {
      actions.push({
        id: `shift-${c.id}`,
        label: `Shift + ${c.label} (${c.shift})`,
        instructions: `Hold Shift and press ${c.label}.`,
        control: c.id,
      })
    }
    return actions
  })

  return [
    ...perControl,
    {
      id: 'drum-pad-in-drum-view',
      label: 'Play a drum sound',
      instructions: 'Press Drum 1, then press a pad in the bottom two rows.',
      control: 'pad-17',
    },
    {
      id: 'drum-step-in-drum-view',
      label: 'Add a drum step',
      instructions: 'With Drum 1 selected, press a pad in the top two rows to add a step.',
      control: 'pad-1',
    },
    {
      id: 'synth-pad-in-note-view',
      label: 'Play a synth note',
      instructions: 'Press Synth 1, then press a pad in the bottom two rows.',
      control: 'pad-17',
    },
    {
      id: 'switch-project',
      label: 'Switch Project',
      instructions: 'Press Projects, then press a different Project pad.',
      control: 'projects',
    },
    {
      id: 'change-patch',
      label: 'Change synth Patch',
      instructions: 'Press Synth 1, press Preset, then choose a different Patch pad.',
      control: 'preset',
    },
    {
      id: 'mute-in-mixer',
      label: 'Mute a track',
      instructions: 'Press Mixer, then press a track’s mute pad.',
      control: 'mixer',
    },
    {
      id: 'play-and-stop',
      label: 'Play, then stop',
      instructions: 'Press Play, wait a bar, then press Play again.',
      control: 'play',
    },
  ]
}

export function toFixture(
  captures: Capture[],
  { device, firmware, now = new Date() }: { device: string; firmware?: string; now?: Date },
): string {
  return JSON.stringify(
    {
      kind: 'circuit-tracks-coach/midi-captures',
      version: 1,
      device,
      ...(firmware ? { firmware } : {}),
      capturedAt: now.toISOString(),
      captures,
    },
    null,
    2,
  )
}
