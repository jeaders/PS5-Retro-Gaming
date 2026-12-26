import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const COLS = 21
const ROWS = 21
const CELL = 20
const W = COLS * CELL
const H = ROWS * CELL
const BEST_KEY = 'ps5-snake-best'

interface Pt {
  x: number
  y: number
}

/** Neon Serpent: lo storico "serpente" in versione neon, con record persistente. */
export function NeonSerpent({ paused, onTrophy }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const snakeRef = useRef<Pt[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ])
  const dirRef = useRef<Pt>({ x: 1, y: 0 })
  const queueRef = useRef<Pt[]>([])
  const foodRef = useRef<Pt>({ x: 15, y: 5 })
  const accRef = useRef(0)
  const overRef = useRef(false)
  const scoreRef = useRef(0)
  const trophyRef = useRef(false)

  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) ?? 0))
  const [over, setOver] = useState(false)

  const spawnFood = useCallback(() => {
    const snake = snakeRef.current
    let p: Pt = { x: 0, y: 0 }
    let guard = 0
    do {
      p = { x: Math.floor(Math.random() * COLS), y: Math.floor(Math.random() * ROWS) }
      guard++
    } while (guard < 500 && snake.some((s) => s.x === p.x && s.y === p.y))
    foodRef.current = p
  }, [])

  const reset = useCallback(() => {
    snakeRef.current = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ]
    dirRef.current = { x: 1, y: 0 }
    queueRef.current = []
    accRef.current = 0
    overRef.current = false
    trophyRef.current = false
    scoreRef.current = 0
    setScore(0)
    setOver(false)
    spawnFood()
  }, [spawnFood])

  useEffect(() => {
    spawnFood()
  }, [spawnFood])

  useEffect(() => {
    setBest((b) => {
      if (score > b) {
        localStorage.setItem(BEST_KEY, String(score))
        return score
      }
      return b
    })
  }, [score])

  const pushDir = (d: Pt) => {
    const q = queueRef.current
    const last = q.length ? q[q.length - 1] : dirRef.current
    if (last.x === -d.x && last.y === -d.y) return
    if (last.x === d.x && last.y === d.y) return
    if (q.length < 3) q.push(d)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || overRef.current) return
      const map: Record<string, Pt> = {
        ArrowUp: { x: 0, y: -1 },
        ArrowDown: { x: 0, y: 1 },
        ArrowLeft: { x: -1, y: 0 },
        ArrowRight: { x: 1, y: 0 },
        w: { x: 0, y: -1 },
        s: { x: 0, y: 1 },
        a: { x: -1, y: 0 },
        d: { x: 1, y: 0 },
        W: { x: 0, y: -1 },
        S: { x: 0, y: 1 },
        A: { x: -1, y: 0 },
        D: { x: 1, y: 0 },
      }
      const d = map[e.key]
      if (d) {
        e.preventDefault()
        pushDir(d)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let last = performance.now()

    const step = () => {
      const q = queueRef.current
      if (q.length) {
        const nd = q.shift() as Pt
        if (!(nd.x === -dirRef.current.x && nd.y === -dirRef.current.y)) dirRef.current = nd
      }
      const snake = snakeRef.current
      const head = { x: snake[0].x + dirRef.current.x, y: snake[0].y + dirRef.current.y }
      const hitWall = head.x < 0 || head.y < 0 || head.x >= COLS || head.y >= ROWS
      const hitSelf = snake.some((s, i) => i < snake.length - 1 && s.x === head.x && s.y === head.y)
      if (hitWall || hitSelf) {
        overRef.current = true
        setOver(true)
        return
      }
      snake.unshift(head)
      if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
        scoreRef.current += 1
        setScore(scoreRef.current)
        if (!trophyRef.current && scoreRef.current >= 15) {
          trophyRef.current = true
          onTrophy()
        }
        spawnFood()
      } else {
        snake.pop()
      }
    }

    const draw = () => {
      ctx.fillStyle = '#060a10'
      ctx.fillRect(0, 0, W, H)

      // griglia
      ctx.strokeStyle = 'rgba(55,230,160,0.06)'
      ctx.lineWidth = 1
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath()
        ctx.moveTo(x * CELL, 0)
        ctx.lineTo(x * CELL, H)
        ctx.stroke()
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath()
        ctx.moveTo(0, y * CELL)
        ctx.lineTo(W, y * CELL)
        ctx.stroke()
      }

      // cibo
      const f = foodRef.current
      ctx.save()
      ctx.shadowColor = '#ff5d7a'
      ctx.shadowBlur = 18
      ctx.fillStyle = '#ff5d7a'
      ctx.beginPath()
      ctx.arc(f.x * CELL + CELL / 2, f.y * CELL + CELL / 2, CELL * 0.32, 0, Math.PI * 2)
      ctx.fill()
      ctx.restore()

      // serpente
      const snake = snakeRef.current
      snake.forEach((s, i) => {
        const t = i / Math.max(1, snake.length - 1)
        const g = Math.round(230 - t * 60)
        ctx.save()
        if (i === 0) {
          ctx.shadowColor = '#37e6a0'
          ctx.shadowBlur = 22
        }
        ctx.fillStyle = i === 0 ? '#eafff5' : `rgb(${Math.round(55 + t * 20)},${g},${Math.round(160 - t * 60)})`
        const pad = i === 0 ? 1 : 2
        ctx.beginPath()
        ctx.roundRect(s.x * CELL + pad, s.y * CELL + pad, CELL - pad * 2, CELL - pad * 2, 5)
        ctx.fill()
        ctx.restore()
      })
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      if (!pausedRef.current && !overRef.current) {
        const interval = Math.max(0.065, 0.14 - scoreRef.current * 0.004)
        accRef.current += dt
        while (accRef.current >= interval) {
          accRef.current -= interval
          step()
          if (overRef.current) break
        }
      }
      draw()
      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [onTrophy, spawnFood])

  return (
    <div className="gwrap snake">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#37e6a0' }}>
            Neon Serpent
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Punteggio</span>
              <strong>{score}</strong>
            </div>
            <div className="gwrap__score">
              <span>Record</span>
              <strong>{best}</strong>
            </div>
          </div>
        </div>

        <div className="canvas-frame" style={{ ['--glow' as string]: '#37e6a0' }}>
          <canvas ref={canvasRef} width={W} height={H} />
        </div>

        <div className="gwrap__hint">Frecce o WASD per guidare il serpente</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Game over</h2>
            <p>
              Punteggio finale: <strong>{score}</strong>
              {score >= best ? ' — nuovo record!' : ''}
            </p>
            <div className="game-overlay__actions">
              <Focusable id="snake-restart" className="btn btn--primary" onActivate={reset}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
