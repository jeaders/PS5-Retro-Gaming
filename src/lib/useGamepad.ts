import { useEffect } from 'react'
import { useSystem } from '../state/useSystem'
import { audio } from '../lib/audio'

/**
 * Supporto controller reale tramite la Gamepad API.
 *
 * Legge i gamepad fisici collegati (DualSense / DualShock / qualsiasi pad) e
 * li traduce in eventi tastiera sintetici, così tutta l'interfaccia risponde
 * allo stesso modo a tastiera e controller. Include rumble/haptic reale.
 */

// Mappatura standard "Standard Gamepad"
const BTN = {
  cross: 0,
  circle: 1,
  square: 2,
  triangle: 3,
  l1: 4,
  r1: 5,
  l2: 6,
  r2: 7,
  options: 9,
  l3: 10,
  r3: 11,
  up: 12,
  down: 13,
  left: 14,
  right: 15,
  ps: 16,
}

interface Edge {
  [index: number]: boolean
}

function emitKey(key: string, code: string): void {
  window.dispatchEvent(new KeyboardEvent('keydown', { key, code, bubbles: true }))
  window.setTimeout(() => window.dispatchEvent(new KeyboardEvent('keyup', { key, code, bubbles: true })), 60)
}

/** Vibrazione reale sui controller che la supportano. */
export function rumble(strength = 0.4, duration = 180): void {
  const pads = navigator.getGamepads?.() ?? []
  for (const pad of pads) {
    if (!pad) continue
    const actuator = (pad as Gamepad & {
      vibrationActuator?: { playEffect: (t: string, o: Record<string, number>) => Promise<unknown> }
    }).vibrationActuator
    if (actuator?.playEffect) {
      void actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration,
          weakMagnitude: strength,
          strongMagnitude: strength,
        })
        .catch(() => undefined)
    }
  }
}

export interface GamepadState {
  connected: boolean
  id: string | null
}

export function useGamepad(): GamepadState {
  const connected = useSystem((s) => s.gamepadConnected)
  const id = useSystem((s) => s.gamepadName)
  const toggleControlCenter = useSystem((s) => s.toggleControlCenter)

  useEffect(() => {
    let raf = 0
    const prev: Edge = {}
    let lastRepeat = 0
    const REPEAT_MS = 180

    const pressed = (pad: Gamepad, i: number) => pad.buttons[i]?.pressed ?? false

    const loop = () => {
      const pads = navigator.getGamepads?.() ?? []
      const pad = Array.from(pads).find((p): p is Gamepad => !!p && p.connected)
      const now = performance.now()

      // Lo stato del controller è condiviso nel system store (nome reale del pad).
      useSystem.getState().setGamepad(!!pad, pad?.id ?? null)

      if (pad) {
        const dirs: Array<[number, string, string]> = [
          [BTN.up, 'ArrowUp', 'ArrowUp'],
          [BTN.down, 'ArrowDown', 'ArrowDown'],
          [BTN.left, 'ArrowLeft', 'ArrowLeft'],
          [BTN.right, 'ArrowRight', 'ArrowRight'],
        ]

        // Stick analogico come d-pad con zona morta
        const ax = pad.axes[0] ?? 0
        const ay = pad.axes[1] ?? 0
        const dead = 0.5
        const stick: [number, string, string] | null =
          Math.abs(ax) > Math.abs(ay)
            ? ax < -dead
              ? [BTN.left, 'ArrowLeft', 'ArrowLeft']
              : ax > dead
                ? [BTN.right, 'ArrowRight', 'ArrowRight']
                : null
            : ay < -dead
              ? [BTN.up, 'ArrowUp', 'ArrowUp']
              : ay > dead
                ? [BTN.down, 'ArrowDown', 'ArrowDown']
                : null

        const active = (idx: number) => pressed(pad, idx) || (stick?.[0] === idx && !!stick)

        for (const [idx, key, code] of dirs) {
          const on = active(idx)
          if (on && (!prev[idx] || now - lastRepeat > REPEAT_MS)) {
            emitKey(key, code)
            lastRepeat = now
          }
          prev[idx] = on
        }

        const face: Array<[number, string, string]> = [
          [BTN.cross, 'Enter', 'Enter'],
          [BTN.circle, 'Escape', 'Escape'],
          [BTN.options, 'F2', 'F2'],
          [BTN.triangle, 'F3', 'F3'],
        ]
        for (const [idx, key, code] of face) {
          const on = pressed(pad, idx)
          if (on && !prev[idx]) emitKey(key, code)
          prev[idx] = on
        }

        // Pulsante PS → Centro di controllo
        const ps = pressed(pad, BTN.ps)
        if (ps && !prev[BTN.ps]) {
          toggleControlCenter()
          audio.play('open')
        }
        prev[BTN.ps] = ps
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [toggleControlCenter])

  return { connected, id }
}
