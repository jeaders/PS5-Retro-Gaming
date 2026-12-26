import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const W = 760
const H = 420
const TRACK_X0 = 90
const TRACK_X1 = W - 90
const TRACK_Y = 300

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

interface PulseState {
  pos: number
  dir: number
  speed: number
  from: number
  to: number
  particles: Particle[]
}

/**
 * Neon Pulse: gioco di riflessi. Ferma il cursore nella zona bersaglio
 * premendo Spazio/Invio. La velocità aumenta ad ogni centro.
 */
export function NeonPulse({ paused, onTrophy }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stateRef = useRef<PulseState>({
    pos: 0,
    dir: 1,
    speed: 0.55,
    from: 0.4,
    to: 0.6,
    particles: [],
  })
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const runningRef = useRef(true)
  const trophyRef = useRef(false)
  const scoreRef = useRef(0)

  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [running, setRunning] = useState(true)

  const newTarget = (difficulty: number) => {
    const width = Math.max(0.09, 0.2 - difficulty * 0.006)
    const from = Math.random() * (1 - width)
    stateRef.current.from = from
    stateRef.current.to = from + width
  }

  const reset = useCallback(() => {
    stateRef.current = { pos: 0, dir: 1, speed: 0.55, from: 0.4, to: 0.6, particles: [] }
    scoreRef.current = 0
    trophyRef.current = false
    runningRef.current = true
    setScore(0)
    setLives(3)
    setRunning(true)
  }, [])

  const attempt = useCallback(() => {
    const s = stateRef.current
    if (!runningRef.current || pausedRef.current) return
    const hit = s.pos >= s.from && s.pos <= s.to

    if (hit) {
      scoreRef.current += 1
      setScore(scoreRef.current)
      s.speed = Math.min(2.6, s.speed * 1.07)
      newTarget(scoreRef.current)
      const px = TRACK_X0 + s.pos * (TRACK_X1 - TRACK_X0)
      for (let i = 0; i < 18; i++) {
        s.particles.push({
          x: px,
          y: TRACK_Y,
          vx: (Math.random() - 0.5) * 420,
          vy: (Math.random() - 0.5) * 420,
          life: 1,
        })
      }
      if (!trophyRef.current && scoreRef.current >= 20) {
        trophyRef.current = true
        onTrophy()
      }
    } else {
      setLives((l) => {
        const next = l - 1
        if (next <= 0) {
          runningRef.current = false
          setRunning(false)
        }
        return Math.max(0, next)
      })
      s.speed = Math.max(0.5, s.speed * 0.85)
      newTarget(scoreRef.current)
    }
  }, [onTrophy])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') {
        e.preventDefault()
        attempt()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [attempt])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let last = performance.now()

    const draw = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const s = stateRef.current

      if (runningRef.current && !pausedRef.current) {
        s.pos += s.dir * s.speed * dt
        if (s.pos > 1) {
          s.pos = 1
          s.dir = -1
        } else if (s.pos < 0) {
          s.pos = 0
          s.dir = 1
        }
        s.particles.forEach((p) => {
          p.x += p.vx * dt
          p.y += p.vy * dt
          p.vy += 300 * dt
          p.life -= dt * 1.8
        })
        s.particles = s.particles.filter((p) => p.life > 0)
      }

      // sfondo
      ctx.fillStyle = '#08060f'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(255,255,255,0.04)'
      ctx.lineWidth = 1
      for (let x = 0; x <= W; x += 40) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, H)
        ctx.stroke()
      }
      for (let y = 0; y <= H; y += 40) {
        ctx.beginPath()
        ctx.moveTo(0, y)
        ctx.lineTo(W, y)
        ctx.stroke()
      }

      // barra
      ctx.fillStyle = 'rgba(255,255,255,0.1)'
      ctx.fillRect(TRACK_X0, TRACK_Y - 5, TRACK_X1 - TRACK_X0, 10)

      // zona bersaglio
      const zx = TRACK_X0 + s.from * (TRACK_X1 - TRACK_X0)
      const zw = (s.to - s.from) * (TRACK_X1 - TRACK_X0)
      ctx.save()
      ctx.shadowColor = '#ff4fd8'
      ctx.shadowBlur = 26
      const grad = ctx.createLinearGradient(zx, 0, zx + zw, 0)
      grad.addColorStop(0, '#ff4fd8')
      grad.addColorStop(1, '#b95bff')
      ctx.fillStyle = grad
      ctx.fillRect(zx, TRACK_Y - 26, zw, 52)
      ctx.restore()

      // cursore
      const px = TRACK_X0 + s.pos * (TRACK_X1 - TRACK_X0)
      ctx.save()
      ctx.shadowColor = '#58c7ff'
      ctx.shadowBlur = 22
      ctx.strokeStyle = '#58c7ff'
      ctx.lineWidth = 3
      ctx.beginPath()
      ctx.moveTo(px, TRACK_Y - 46)
      ctx.lineTo(px, TRACK_Y + 46)
      ctx.stroke()
      ctx.restore()

      // particelle
      s.particles.forEach((p) => {
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = '#ff9bea'
        ctx.beginPath()
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2)
        ctx.fill()
      })
      ctx.globalAlpha = 1

      raf = requestAnimationFrame(draw)
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <div className="neon-pulse">
      <canvas ref={canvasRef} width={W} height={H} style={{ maxWidth: '100%', maxHeight: '100%' }} />

      <div className="hud">
        <div>
          <div className="hud__label">Punteggio</div>
          <div className="hud__score">{score}</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <span className="hud__chip">Vite · {'♥'.repeat(lives) || '—'}</span>
          <span className="hud__chip">Spazio per colpire</span>
        </div>
      </div>

      {!running && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Game over</h2>
            <p>
              Punteggio finale: <strong>{score}</strong>
            </p>
            <div className="game-overlay__actions">
              <Focusable id="neon-restart" className="btn btn--primary" onActivate={reset}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
