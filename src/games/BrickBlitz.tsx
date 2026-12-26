import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const W = 760
const H = 470
const PADDLE_W = 118
const PADDLE_H = 14
const PADDLE_Y = H - 44
const BALL_R = 8
const COLS = 10
const ROWS = 5
const FIELD_X = 38
const BRICK_W = (W - FIELD_X * 2) / COLS
const BRICK_H = 22
const BRICK_GAP = 6

const ROW_COLORS = ['#ff5d7a', '#ffb020', '#37e6a0', '#58c7ff', '#b95bff']

interface Brick {
  x: number
  y: number
  row: number
  alive: boolean
}

function buildBricks(): Brick[] {
  const bricks: Brick[] = []
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      bricks.push({
        x: FIELD_X + c * BRICK_W,
        y: 58 + r * (BRICK_H + BRICK_GAP),
        row: r,
        alive: true,
      })
    }
  }
  return bricks
}

/** Brick Blitz: rompi tutte le mattonelle con racchetta e palla. */
export function BrickBlitz({ paused, onTrophy }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const paddleRef = useRef((W - PADDLE_W) / 2)
  const keysRef = useRef<Record<string, boolean>>({})
  const ballRef = useRef({ x: W / 2, y: PADDLE_Y - BALL_R, vx: 0, vy: 0 })
  const attachedRef = useRef(true)
  const launchAtRef = useRef(0)
  const bricksRef = useRef<Brick[]>(buildBricks())
  const livesRef = useRef(3)
  const levelRef = useRef(1)
  const overRef = useRef(false)
  const trophyRef = useRef(false)
  const scoreRef = useRef(0)

  const [score, setScore] = useState(0)
  const [lives, setLives] = useState(3)
  const [level, setLevel] = useState(1)
  const [over, setOver] = useState(false)

  const ballSpeed = useCallback(() => 340 + (levelRef.current - 1) * 45, [])

  const attachBall = useCallback(() => {
    attachedRef.current = true
    launchAtRef.current = performance.now() + 1100
    ballRef.current.vx = 0
    ballRef.current.vy = 0
  }, [])

  const reset = useCallback(() => {
    paddleRef.current = (W - PADDLE_W) / 2
    bricksRef.current = buildBricks()
    livesRef.current = 3
    levelRef.current = 1
    overRef.current = false
    trophyRef.current = false
    scoreRef.current = 0
    setScore(0)
    setLives(3)
    setLevel(1)
    setOver(false)
    attachBall()
  }, [attachBall])

  const launch = useCallback(() => {
    if (!attachedRef.current || overRef.current || pausedRef.current) return
    attachedRef.current = false
    const sp = ballSpeed()
    const angle = (Math.random() * 0.5 + 0.5) * (Math.PI / 3)
    ballRef.current.vx = Math.sin(angle) * sp * (Math.random() < 0.5 ? -1 : 1)
    ballRef.current.vy = -Math.cos(angle) * sp
  }, [ballSpeed])

  // Preparazione iniziale (palla agganciata alla racchetta).
  useEffect(() => {
    reset()
  }, [reset])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (pausedRef.current) return
      if (['ArrowLeft', 'ArrowRight', 'a', 'd', 'A', 'D'].includes(e.key)) {
        keysRef.current[e.key] = true
        e.preventDefault()
      }
      if (e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowUp') {
        e.preventDefault()
        launch()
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
  }, [launch])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const scale = rect.width / W
      const x = (e.clientX - rect.left) / scale
      paddleRef.current = Math.max(0, Math.min(W - PADDLE_W, x - PADDLE_W / 2))
      if (attachedRef.current) launch()
    }
    canvas.addEventListener('pointermove', onPointer)
    canvas.addEventListener('pointerdown', onPointer)

    let raf = 0
    let last = performance.now()

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      const b = ballRef.current

      if (!pausedRef.current && !overRef.current) {
        // racchetta da tastiera
        const speed = 620 * dt
        if (keysRef.current['ArrowLeft'] || keysRef.current['a'] || keysRef.current['A']) {
          paddleRef.current = Math.max(0, paddleRef.current - speed)
        }
        if (keysRef.current['ArrowRight'] || keysRef.current['d'] || keysRef.current['D']) {
          paddleRef.current = Math.min(W - PADDLE_W, paddleRef.current + speed)
        }

        if (attachedRef.current) {
          b.x = paddleRef.current + PADDLE_W / 2
          b.y = PADDLE_Y - BALL_R
          if (now >= launchAtRef.current) launch()
        } else {
          b.x += b.vx * dt
          b.y += b.vy * dt

          if (b.x - BALL_R < 0) {
            b.x = BALL_R
            b.vx = Math.abs(b.vx)
          } else if (b.x + BALL_R > W) {
            b.x = W - BALL_R
            b.vx = -Math.abs(b.vx)
          }
          if (b.y - BALL_R < 0) {
            b.y = BALL_R
            b.vy = Math.abs(b.vy)
          }

          // racchetta
          if (
            b.vy > 0 &&
            b.y + BALL_R >= PADDLE_Y &&
            b.y + BALL_R <= PADDLE_Y + PADDLE_H + 8 &&
            b.x >= paddleRef.current - BALL_R &&
            b.x <= paddleRef.current + PADDLE_W + BALL_R
          ) {
            const rel = (b.x - (paddleRef.current + PADDLE_W / 2)) / (PADDLE_W / 2)
            const sp = Math.hypot(b.vx, b.vy)
            const ang = rel * (Math.PI / 3)
            b.vx = Math.sin(ang) * sp
            b.vy = -Math.abs(Math.cos(ang) * sp)
            b.y = PADDLE_Y - BALL_R
          }

          // mattonelle
          for (const brick of bricksRef.current) {
            if (!brick.alive) continue
            if (
              b.x + BALL_R > brick.x &&
              b.x - BALL_R < brick.x + BRICK_W - BRICK_GAP &&
              b.y + BALL_R > brick.y &&
              b.y - BALL_R < brick.y + BRICK_H
            ) {
              brick.alive = false
              scoreRef.current += 1
              setScore(scoreRef.current)
              const cx = brick.x + (BRICK_W - BRICK_GAP) / 2
              b.vy = b.y < brick.y + BRICK_H / 2 ? -Math.abs(b.vy) : Math.abs(b.vy)
              b.vx += (b.x - cx) * 6
              break
            }
          }

          // tutti distrutti → livello successivo
          if (!bricksRef.current.some((br) => br.alive)) {
            if (!trophyRef.current) {
              trophyRef.current = true
              onTrophy()
            }
            levelRef.current += 1
            setLevel(levelRef.current)
            bricksRef.current = buildBricks()
            attachBall()
          }

          // palla persa
          if (b.y - BALL_R > H) {
            livesRef.current -= 1
            setLives(livesRef.current)
            if (livesRef.current <= 0) {
              overRef.current = true
              setOver(true)
            } else {
              attachBall()
            }
          }
        }
      }

      // ---- disegno ----
      const grad = ctx.createLinearGradient(0, 0, 0, H)
      grad.addColorStop(0, '#0a0d18')
      grad.addColorStop(1, '#05070d')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)

      for (const brick of bricksRef.current) {
        if (!brick.alive) continue
        ctx.fillStyle = ROW_COLORS[brick.row % ROW_COLORS.length]
        ctx.shadowColor = ROW_COLORS[brick.row % ROW_COLORS.length]
        ctx.shadowBlur = 12
        ctx.beginPath()
        ctx.roundRect(brick.x, brick.y, BRICK_W - BRICK_GAP, BRICK_H, 5)
        ctx.fill()
      }
      ctx.shadowBlur = 0

      // racchetta
      ctx.save()
      ctx.shadowColor = '#ffb020'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#ffd27a'
      ctx.beginPath()
      ctx.roundRect(paddleRef.current, PADDLE_Y, PADDLE_W, PADDLE_H, 7)
      ctx.fill()
      ctx.restore()

      // palla
      ctx.save()
      ctx.shadowColor = '#58c7ff'
      ctx.shadowBlur = 22
      ctx.fillStyle = '#eaf6ff'
      ctx.beginPath()
      ctx.arc(b.x, b.y, BALL_R, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('pointermove', onPointer)
      canvas.removeEventListener('pointerdown', onPointer)
    }
  }, [attachBall, launch, onTrophy])

  return (
    <div className="gwrap breakout">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#ffb020' }}>
            Brick Blitz
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Punteggio</span>
              <strong>{score}</strong>
            </div>
            <div className="gwrap__score">
              <span>Livello</span>
              <strong>{level}</strong>
            </div>
            <div className="gwrap__score">
              <span>Vite</span>
              <strong>{'●'.repeat(Math.max(0, lives)) || '—'}</strong>
            </div>
          </div>
        </div>

        <div className="canvas-frame" style={{ ['--glow' as string]: '#ffb020' }}>
          <canvas ref={canvasRef} width={W} height={H} />
        </div>

        <div className="gwrap__hint">Muovi il mouse o usa ← → · Spazio per lanciare</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Game over</h2>
            <p>
              Mattonelle distrutte: <strong>{score}</strong> · livello {level}
            </p>
            <div className="game-overlay__actions">
              <Focusable id="brick-restart" className="btn btn--primary" onActivate={reset}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
