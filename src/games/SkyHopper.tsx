import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const W = 760
const H = 470
const BIRD_X = 176
const BIRD_R = 15
const GRAVITY = 1550
const FLAP_V = -470
const PIPE_W = 78
const GAP = 172
const PIPE_SPEED = 218
const SPACING = 305

interface Pipe {
  x: number
  gapY: number
  scored: boolean
}

/** Sky Hopper: arcade a un tasto. Attraversa i varchi, evita i tubi di neon. */
export function SkyHopper({ paused, onTrophy }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const birdYRef = useRef(H / 2)
  const vyRef = useRef(0)
  const pipesRef = useRef<Pipe[]>([])
  const distRef = useRef(0)
  const scoreRef = useRef(0)
  const overRef = useRef(false)
  const startedRef = useRef(false)
  const trophyRef = useRef(false)
  const bestRef = useRef(Number(localStorage.getItem('ps5-hopper-best') || 0))

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(bestRef.current)
  const [over, setOver] = useState(false)
  const [started, setStarted] = useState(false)

  const flap = useCallback(() => {
    if (overRef.current) return
    if (!startedRef.current) {
      startedRef.current = true
      setStarted(true)
    }
    vyRef.current = FLAP_V
  }, [])

  const reset = useCallback(() => {
    birdYRef.current = H / 2
    vyRef.current = 0
    pipesRef.current = []
    distRef.current = 0
    scoreRef.current = 0
    overRef.current = false
    startedRef.current = false
    trophyRef.current = false
    setScore(0)
    setOver(false)
    setStarted(false)
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current) return
      if ([' ', 'ArrowUp', 'w', 'W', 'Enter'].includes(e.key)) {
        e.preventDefault()
        flap()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [flap])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const onPointer = () => flap()
    canvas.addEventListener('pointerdown', onPointer)

    let raf = 0
    let last = performance.now()

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now

      if (!pausedRef.current && !overRef.current) {
        if (startedRef.current) {
          vyRef.current += GRAVITY * dt
          birdYRef.current += vyRef.current * dt

          distRef.current += PIPE_SPEED * dt
          if (distRef.current >= SPACING) {
            distRef.current -= SPACING
            const gapY = 66 + Math.random() * (H - GAP - 150)
            pipesRef.current.push({ x: W + PIPE_W, gapY, scored: false })
          }

          for (const p of pipesRef.current) {
            p.x -= PIPE_SPEED * dt
            if (!p.scored && p.x + PIPE_W < BIRD_X - BIRD_R) {
              p.scored = true
              scoreRef.current += 1
              setScore(scoreRef.current)
              if (!trophyRef.current && scoreRef.current >= 10) {
                trophyRef.current = true
                onTrophy()
              }
            }
            const inX = BIRD_X + BIRD_R > p.x && BIRD_X - BIRD_R < p.x + PIPE_W
            if (inX && (birdYRef.current - BIRD_R < p.gapY || birdYRef.current + BIRD_R > p.gapY + GAP)) {
              overRef.current = true
              setOver(true)
            }
          }
          pipesRef.current = pipesRef.current.filter((p) => p.x + PIPE_W > -24)

          if (birdYRef.current - BIRD_R < 0 || birdYRef.current + BIRD_R > H - 16) {
            overRef.current = true
            setOver(true)
          }

          if (overRef.current && scoreRef.current > bestRef.current) {
            bestRef.current = scoreRef.current
            setBest(scoreRef.current)
            localStorage.setItem('ps5-hopper-best', String(scoreRef.current))
          }
        }
      }

      // ---- disegno ----
      const sky = ctx.createLinearGradient(0, 0, 0, H)
      sky.addColorStop(0, '#0b1c33')
      sky.addColorStop(0.55, '#0a1526')
      sky.addColorStop(1, '#050a12')
      ctx.fillStyle = sky
      ctx.fillRect(0, 0, W, H)

      const halo = ctx.createRadialGradient(W * 0.72, H * 0.32, 20, W * 0.72, H * 0.32, 340)
      halo.addColorStop(0, 'rgba(90,150,255,0.16)')
      halo.addColorStop(1, 'rgba(90,150,255,0)')
      ctx.fillStyle = halo
      ctx.fillRect(0, 0, W, H)

      const gapGrad = ctx.createLinearGradient(0, 0, 0, H)
      gapGrad.addColorStop(0, '#37e6a0')
      gapGrad.addColorStop(1, '#1f8f6a')

      for (const p of pipesRef.current) {
        ctx.save()
        ctx.shadowColor = 'rgba(55,230,160,0.55)'
        ctx.shadowBlur = 18
        ctx.fillStyle = gapGrad
        ctx.beginPath()
        ctx.roundRect(p.x, -10, PIPE_W, p.gapY + 10, 10)
        ctx.fill()
        ctx.beginPath()
        ctx.roundRect(p.x, p.gapY + GAP, PIPE_W, H - (p.gapY + GAP) + 10, 10)
        ctx.fill()
        ctx.restore()
      }

      // uccello
      ctx.save()
      ctx.translate(BIRD_X, birdYRef.current)
      ctx.rotate(Math.max(-0.5, Math.min(0.9, vyRef.current / 700)))
      ctx.shadowColor = '#ffd76a'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#ffd76a'
      ctx.beginPath()
      ctx.arc(0, 0, BIRD_R, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#0b1c33'
      ctx.beginPath()
      ctx.arc(5, -3, 4.4, 0, Math.PI * 2)
      ctx.fill()
      ctx.fillStyle = '#ff9f43'
      ctx.beginPath()
      ctx.moveTo(BIRD_R - 2, 1)
      ctx.lineTo(BIRD_R + 8, 4)
      ctx.lineTo(BIRD_R - 2, 7)
      ctx.closePath()
      ctx.fill()
      ctx.restore()

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointerdown', onPointer)
    }
  }, [flap, onTrophy])

  return (
    <div className="gwrap hopper">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#ffd76a' }}>
            Sky Hopper
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Punti</span>
              <strong>{score}</strong>
            </div>
            <div className="gwrap__score">
              <span>Record</span>
              <strong>{best}</strong>
            </div>
          </div>
        </div>

        <div className="canvas-frame" style={{ ['--glow' as string]: '#ffd76a' }}>
          <canvas ref={canvasRef} width={W} height={H} />
          {!started && !over && (
            <div className="hopper__prompt">
              <span className="key">Spazio</span> o clicca per volare
            </div>
          )}
        </div>

        <div className="gwrap__hint">Spazio / ↑ / clic per battere le ali · trofeo a 10 punti</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Game Over</h2>
            <p>
              Punti: <strong>{score}</strong> · Record: {best}
            </p>
            <div className="game-overlay__actions">
              <Focusable id="hopper-restart" className="btn btn--primary" onActivate={reset}>
                Riprova
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
