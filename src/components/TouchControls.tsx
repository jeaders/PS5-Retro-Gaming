import { useEffect, useRef } from 'react'
import { Icon } from './Icons'
import { audio } from '../lib/audio'

interface DpadKey {
  key: string
  label: string
  rotate: number
  className: string
}

const DPAD: DpadKey[] = [
  { key: 'ArrowUp', label: 'Su', rotate: -90, className: 'touch-btn--up' },
  { key: 'ArrowLeft', label: 'Sinistra', rotate: 180, className: 'touch-btn--left' },
  { key: 'ArrowRight', label: 'Destra', rotate: 0, className: 'touch-btn--right' },
  { key: 'ArrowDown', label: 'Giù', rotate: 90, className: 'touch-btn--down' },
]

/**
 * Comandi virtuali per smartphone e tablet: inoltrano eventi di tastiera
 * sintetici alle stesse gesture già supportate da tastiera e controller.
 * Visibili solo sui dispositivi con puntatore "coarse" (touch).
 */
export function TouchControls({ onMenu }: { onMenu: () => void }) {
  const held = useRef<Set<string>>(new Set())

  const releaseAll = () => {
    held.current.forEach((key) => window.dispatchEvent(new KeyboardEvent('keyup', { key })))
    held.current.clear()
  }

  // Rilascia i tasti premuti se il componente viene smontato durante il gioco.
  useEffect(() => releaseAll, [])

  const down = (key: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    e.currentTarget.setPointerCapture?.(e.pointerId)
    if (!held.current.has(key)) {
      held.current.add(key)
      window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
    }
  }

  const up = (key: string) => (e: React.PointerEvent<HTMLButtonElement>) => {
    e.preventDefault()
    if (held.current.delete(key)) {
      window.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true }))
    }
  }

  return (
    <div className="touch-controls" aria-hidden="true">
      <div className="touch-controls__pad">
        {DPAD.map((d) => (
          <button
            key={d.key}
            type="button"
            className={`touch-btn ${d.className}`}
            aria-label={d.label}
            onPointerDown={down(d.key)}
            onPointerUp={up(d.key)}
            onPointerCancel={up(d.key)}
            onPointerLeave={up(d.key)}
            onContextMenu={(e) => e.preventDefault()}
          >
            <span className="touch-btn__glyph" style={{ transform: `rotate(${d.rotate}deg)` }}>
              <Icon name="chevronRight" size={22} />
            </span>
          </button>
        ))}
      </div>

      <div className="touch-controls__side">
        <button
          type="button"
          className="touch-btn touch-btn--menu"
          aria-label="Menu di gioco"
          onPointerDown={(e) => {
            e.preventDefault()
            audio.play('toggle')
            onMenu()
          }}
        >
          <Icon name="power" size={18} />
        </button>
        <button
          type="button"
          className="touch-btn touch-btn--action"
          aria-label="Azione"
          onPointerDown={down(' ')}
          onPointerUp={up(' ')}
          onPointerCancel={up(' ')}
          onPointerLeave={up(' ')}
          onContextMenu={(e) => e.preventDefault()}
        >
          A
        </button>
      </div>
    </div>
  )
}
