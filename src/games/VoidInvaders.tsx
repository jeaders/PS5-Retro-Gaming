import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const W = 760
const H = 470
const SHIP_W = 48
const SHIP_H = 20
const SHIP_Y = H - 46
const PLAYER_SPEED = 540
const BULLET_SPEED = 640
const ENEMY_BULLET_SPEED = 260
const COOLDOWN = 0.26

const COLS = 9
const ROWS = 4
const INV_W = 34
const INV_H = 22
const SPACING_X = 54
const SPACING_Y = 42
const START_X = 96
const START_Y = 74

interface Invader {
  x: number
  y: number
  alive: boolean
}
interface Shot {
  x: number
  y: number
}
interface Star {
  x: number
  y: number
  r: number
  a: number
}

/** Void Invaders: shooter spaziale arcade. Difendi la base e respingi le ondate. */
export function VoidInvaders({ paused, onTrophy }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const shipXRef = useRef(W / 2)
  const bulletsRef = useRef<Shot[]>([])
  const foeShotsRef = useRef<Shot[]>([])
  const invadersRef = useRef<Invader[]>([])
  const dirRef = useRef(1)
  const speedRef = useRef(72)
  const stepDownRef = useRef(false)
  const coolRef = useRef(0)
  const fireTimerRef = useRef(0.6)
  const waveRef = useRef(1)
  const scoreRef = useRef(0)
  const overRef = useRef(false)
  const trophyRef = useRef(false)
  const bestRef = useRef(Number(localStorage.getItem('ps5-invaders-best') || 0))
  const keysRef = useRef<Record<string, boolean>>({})
  const starsRef = useRef<Star[]>([])

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(bestRef.current)
  const [wave, setWave] = useState(1)
  const [over, setOver] = useState(false)

  if (starsRef.current.length === 0) {
    starsRef.current = Array.from({ length: 90 }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.6 + 0.3,
      a: Math.random() * 0.6 + 0.15,
    }))
  }

  const buildWave = useCallback((n: number) => {
    const list: Invader[] = []
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        list.push({ x: START_X + c * SPACING_X, y: START_Y + r * SPACING_Y, alive: true })
      }
    }
    invadersRef.current = list
    dirRef.current = 1
    speedRef.current = 72 + (n - 1) * 16
    foeShotsRef.current = []
    bulletsRef.current = []
    fireTimerRef.current = 0.7
  }, [])

  const reset = useCallback(() => {
    shipXRef.current = W / 2
    scoreRef.current = 0
    overRef.current = false
    trophyRef.current = false
    waveRef.current = 1
    setScore(0)
    setWave(1)
    setOver(false)
    buildWave(1)
  }, [buildWave])

  useEffect(() => {
    reset()
  }, [reset])

  const shoot = useCallback(() => {
    if (overRef.current || pausedRef.current || coolRef.current > 0) return
    bulletsRef.current.push({ x: shipXRef.current, y: SHIP_Y - 6 })
    coolRef.current = COOLDOWN
  }, [])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (pausedRef.current) return
      if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) {
        keysRef.current[e.key] = true
        e.preventDefault()
      }
      if (e.key === ' ') {
        e.preventDefault()
        shoot()
      }
    }
    const up = (e: KeyboardEvent) => {
      keysRef.current[e.key] = false
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [shoot])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const x = ((e.clientX - rect.left) / rect.width) * W
      shipXRef.current = Math.max(SHIP_W / 2, Math.min(W - SHIP_W / 2, x))
    }
    canvas.addEventListener('pointermove', onPointer)

    let raf = 0
    let last = performance.now()

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now

      if (!pausedRef.current && !overRef.current) {
        coolRef.current = Math.max(0, coolRef.current - dt)

        const sp = PLAYER_SPEED * dt
        if (keysRef.current['ArrowLeft'] || keysRef.current['a'] || keysRef.current['A']) {
          shipXRef.current = Math.max(SHIP_W / 2, shipXRef.current - sp)
        }
        if (keysRef.current['ArrowRight'] || keysRef.current['d'] || keysRef.current['D']) {
          shipXRef.current = Math.min(W - SHIP_W / 2, shipXRef.current + sp)
        }

        // proiettili giocatore
        for (const b of bulletsRef.current) b.y -= BULLET_SPEED * dt
        bulletsRef.current = bulletsRef.current.filter((b) => b.y > -12)

        // ondata: movimento
        const alive = invadersRef.current.filter((i) => i.alive)
        const step = speedRef.current * dt * dirRef.current
        for (const inv of invadersRef.current) inv.x += step

        let hitEdge = false
        for (const inv of alive) {
          if (inv.x < 22 || inv.x + INV_W > W - 22) {
            hitEdge = true
            break
          }
        }
        if (hitEdge) {
          dirRef.current *= -1
          for (const inv of invadersRef.current) inv.y += 18
        }

        if (alive.some((inv) => inv.y + INV_H > SHIP_Y - 6)) {
          overRef.current = true
          setOver(true)
        }

        // collisioni giocatore -> invasori
        for (const b of bulletsRef.current) {
          for (const inv of invadersRef.current) {
            if (
              inv.alive &&
              b.x > inv.x - 4 &&
              b.x < inv.x + INV_W + 4 &&
              b.y > inv.y &&
              b.y < inv.y + INV_H
            ) {
              inv.alive = false
              b.y = -999
              scoreRef.current += 10 * (ROWS - Math.round((inv.y - START_Y) / SPACING_Y))
              setScore(scoreRef.current)
              const remaining = invadersRef.current.filter((i) => i.alive).length
              speedRef.current += 5
              if (remaining === 0) {
                waveRef.current += 1
                setWave(waveRef.current)
                if (!trophyRef.current) {
                  trophyRef.current = true
                  onTrophy()
                }
                buildWave(waveRef.current)
              }
            }
          }
        }
        bulletsRef.current = bulletsRef.current.filter((b) => b.y > -12)

        // fuoco nemico
        fireTimerRef.current -= dt
        if (fireTimerRef.current <= 0 && alive.length > 0) {
          fireTimerRef.current = Math.max(0.28, 0.95 - (waveRef.current - 1) * 0.1) * (0.6 + Math.random())
          const shooter = alive[Math.floor(Math.random() * alive.length)]
          foeShotsRef.current.push({ x: shooter.x + INV_W / 2, y: shooter.y + INV_H })
        }

        for (const s of foeShotsRef.current) s.y += ENEMY_BULLET_SPEED * dt
        foeShotsRef.current = foeShotsRef.current.filter((s) => s.y < H + 12)

        // collisione nemico -> nave
        for (const s of foeShotsRef.current) {
          if (
            s.x > shipXRef.current - SHIP_W / 2 &&
            s.x < shipXRef.current + SHIP_W / 2 &&
            s.y > SHIP_Y &&
            s.y < SHIP_Y + SHIP_H + 6
          ) {
            s.y = H + 999
            overRef.current = true
            setOver(true)
          }
        }
        foeShotsRef.current = foeShotsRef.current.filter((s) => s.y < H + 12)

        if (overRef.current && scoreRef.current > bestRef.current) {
          bestRef.current = scoreRef.current
          setBest(scoreRef.current)
          localStorage.setItem('ps5-invaders-best', String(scoreRef.current))
        }
      }

      // ---- disegno ----
      const bg = ctx.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#0a0a1c')
      bg.addColorStop(1, '#050510')
      ctx.fillStyle = bg
      ctx.fillRect(0, 0, W, H)

      for (const st of starsRef.current) {
        ctx.globalAlpha = st.a
        ctx.fillStyle = '#cfe2ff'
        ctx.beginPath()
        ctx.arc(st.x, st.y, st.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1

      // invasori
      for (const inv of invadersRef.current) {
        if (!inv.alive) continue
        ctx.save()
        ctx.shadowColor = '#ff6b9d'
        ctx.shadowBlur = 14
        ctx.fillStyle = '#ff6b9d'
        ctx.beginPath()
        ctx.roundRect(inv.x, inv.y, INV_W, INV_H, 6)
        ctx.fill()
        ctx.shadowBlur = 0
        ctx.fillStyle = '#160018'
        ctx.beginPath()
        ctx.arc(inv.x + 11, inv.y + 9, 3.4, 0, Math.PI * 2)
        ctx.arc(inv.x + 23, inv.y + 9, 3.4, 0, Math.PI * 2)
        ctx.fill()
        ctx.restore()
      }

      // proiettili
      ctx.save()
      ctx.shadowColor = '#7fe8ff'
      ctx.shadowBlur = 12
      ctx.fillStyle = '#d6f7ff'
      for (const b of bulletsRef.current) ctx.fillRect(b.x - 2, b.y - 9, 4, 14)
      ctx.fillStyle = '#ff9db4'
      ctx.shadowColor = '#ff4f7d'
      for (const s of foeShotsRef.current) ctx.fillRect(s.x - 2.5, s.y - 8, 5, 13)
      ctx.restore()

      // nave
      ctx.save()
      ctx.translate(shipXRef.current, SHIP_Y)
      ctx.shadowColor = '#5cffe0'
      ctx.shadowBlur = 18
      ctx.fillStyle = '#8ffff0'
      ctx.beginPath()
      ctx.moveTo(0, 0)
      ctx.lineTo(-SHIP_W / 2, SHIP_H)
      ctx.lineTo(SHIP_W / 2, SHIP_H)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onPointer)
    }
  }, [buildWave, onTrophy, shoot])

  return (
    <div className="gwrap invaders">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#ff6b9d' }}>
            Void Invaders
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Punti</span>
              <strong>{score}</strong>
            </div>
            <div className="gwrap__score">
              <span>Ondata</span>
              <strong>{wave}</strong>
            </div>
            <div className="gwrap__score">
              <span>Record</span>
              <strong>{best}</strong>
            </div>
          </div>
        </div>

        <div className="canvas-frame" style={{ ['--glow' as string]: '#ff6b9d' }}>
          <canvas ref={canvasRef} width={W} height={H} />
        </div>

        <div className="gwrap__hint">← → o A/D per muoverti · Spazio per sparare · il mouse funziona ovunque</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Base abbattuta</h2>
            <p>
              Punti: <strong>{score}</strong> · Ondata {wave}
            </p>
            <div className="game-overlay__actions">
              <Focusable id="invaders-restart" className="btn btn--primary" onActivate={reset}>
                Riprova
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
