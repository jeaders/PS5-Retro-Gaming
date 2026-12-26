import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const COLS = 10
const ROWS = 20
const CELL = 22
const W = COLS * CELL
const H = ROWS * CELL
const BEST_KEY = 'ps5-tetris-best'

type Grid = string[][]

interface Piece {
  key: string
  cells: number[][]
  x: number
  y: number
}

const SHAPES: Record<string, number[][]> = {
  I: [[1, 1, 1, 1]],
  O: [
    [1, 1],
    [1, 1],
  ],
  T: [
    [0, 1, 0],
    [1, 1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
  ],
}
const COLORS: Record<string, string> = {
  I: '#58c7ff',
  O: '#ffd23c',
  T: '#b95bff',
  S: '#37e6a0',
  Z: '#ff5d7a',
  J: '#5c7cff',
  L: '#ffa02e',
}
const KEYS = Object.keys(SHAPES)

function emptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => new Array<string>(COLS).fill(''))
}

function rotate(m: number[][]): number[][] {
  const rows = m.length
  const cols = m[0].length
  const out: number[][] = Array.from({ length: cols }, () => new Array<number>(rows).fill(0))
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) out[c][rows - 1 - r] = m[r][c]
  }
  return out
}

function collide(board: Grid, cells: number[][], x: number, y: number): boolean {
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      if (!cells[r][c]) continue
      const nx = x + c
      const ny = y + r
      if (nx < 0 || nx >= COLS || ny >= ROWS) return true
      if (ny >= 0 && board[ny][nx] !== '') return true
    }
  }
  return false
}

/** Block Cascade: Tetris classico con caduta progressiva, livelli e record. */
export function BlockCascade({ paused, onTrophy }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const boardRef = useRef<Grid>(emptyGrid())
  const pieceRef = useRef<Piece | null>(null)
  const bagRef = useRef<string[]>([])
  const accRef = useRef(0)
  const overRef = useRef(false)
  const trophyRef = useRef(false)
  const scoreRef = useRef(0)
  const linesRef = useRef(0)
  const levelRef = useRef(1)

  const [score, setScore] = useState(0)
  const [lines, setLines] = useState(0)
  const [level, setLevel] = useState(1)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) ?? 0))
  const [over, setOver] = useState(false)

  const takeKey = useCallback(() => {
    if (bagRef.current.length === 0) {
      const bag = KEYS.slice()
      for (let i = bag.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1))
        ;[bag[i], bag[j]] = [bag[j], bag[i]]
      }
      bagRef.current = bag
    }
    return bagRef.current.pop() as string
  }, [])

  const spawn = useCallback(() => {
    const key = takeKey()
    const cells = SHAPES[key].map((r) => r.slice())
    const x = Math.floor((COLS - cells[0].length) / 2)
    pieceRef.current = { key, cells, x, y: 0 }
    if (collide(boardRef.current, cells, x, 0)) {
      overRef.current = true
      setOver(true)
    }
  }, [takeKey])

  const lock = useCallback(() => {
    const p = pieceRef.current
    if (!p) return
    const board = boardRef.current
    p.cells.forEach((row, r) =>
      row.forEach((v, c) => {
        if (v) board[p.y + r][p.x + c] = p.key
      }),
    )

    let cleared = 0
    for (let r = ROWS - 1; r >= 0; r--) {
      if (board[r].every((c) => c !== '')) {
        board.splice(r, 1)
        board.unshift(new Array<string>(COLS).fill(''))
        cleared++
        r++
      }
    }

    if (cleared > 0) {
      const pts = [0, 100, 300, 500, 800][cleared] * levelRef.current
      scoreRef.current += pts
      linesRef.current += cleared
      levelRef.current = 1 + Math.floor(linesRef.current / 10)
      setScore(scoreRef.current)
      setLines(linesRef.current)
      setLevel(levelRef.current)
      if (!trophyRef.current && linesRef.current >= 10) {
        trophyRef.current = true
        onTrophy()
      }
    }
    spawn()
  }, [onTrophy, spawn])

  const reset = useCallback(() => {
    boardRef.current = emptyGrid()
    bagRef.current = []
    accRef.current = 0
    overRef.current = false
    trophyRef.current = false
    scoreRef.current = 0
    linesRef.current = 0
    levelRef.current = 1
    setScore(0)
    setLines(0)
    setLevel(1)
    setOver(false)
    spawn()
  }, [spawn])

  useEffect(() => {
    reset()
  }, [reset])

  useEffect(() => {
    setBest((b) => {
      if (score > b) {
        localStorage.setItem(BEST_KEY, String(score))
        return score
      }
      return b
    })
  }, [score])

  const softDrop = useCallback(() => {
    const p = pieceRef.current
    if (!p) return
    if (!collide(boardRef.current, p.cells, p.x, p.y + 1)) {
      p.y += 1
      accRef.current = 0
    } else {
      lock()
    }
  }, [lock])

  const move = useCallback((dx: number) => {
    const p = pieceRef.current
    if (!p) return
    if (!collide(boardRef.current, p.cells, p.x + dx, p.y)) p.x += dx
  }, [])

  const rotatePiece = useCallback(() => {
    const p = pieceRef.current
    if (!p) return
    const rotated = rotate(p.cells)
    for (const kick of [0, -1, 1, -2, 2]) {
      if (!collide(boardRef.current, rotated, p.x + kick, p.y)) {
        p.cells = rotated
        p.x += kick
        return
      }
    }
  }, [])

  const hardDrop = useCallback(() => {
    const p = pieceRef.current
    if (!p) return
    while (!collide(boardRef.current, p.cells, p.x, p.y + 1)) p.y += 1
    lock()
  }, [lock])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || overRef.current) return
      switch (e.key) {
        case 'ArrowLeft':
        case 'a':
        case 'A':
          e.preventDefault()
          move(-1)
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          e.preventDefault()
          move(1)
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault()
          softDrop()
          break
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault()
          rotatePiece()
          break
        case ' ':
          e.preventDefault()
          hardDrop()
          break
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [hardDrop, move, rotatePiece, softDrop])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let raf = 0
    let last = performance.now()

    const drawCell = (x: number, y: number, color: string) => {
      ctx.fillStyle = color
      ctx.shadowColor = color
      ctx.shadowBlur = 10
      ctx.beginPath()
      ctx.roundRect(x * CELL + 1, y * CELL + 1, CELL - 2, CELL - 2, 4)
      ctx.fill()
      ctx.shadowBlur = 0
    }

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      if (!pausedRef.current && !overRef.current && pieceRef.current) {
        const interval = Math.max(0.11, 0.8 - (levelRef.current - 1) * 0.07)
        accRef.current += dt
        while (accRef.current >= interval) {
          accRef.current -= interval
          const p = pieceRef.current
          if (!p) break
          if (!collide(boardRef.current, p.cells, p.x, p.y + 1)) p.y += 1
          else lock()
        }
      }

      // sfondo
      ctx.fillStyle = '#070a12'
      ctx.fillRect(0, 0, W, H)
      ctx.strokeStyle = 'rgba(255,255,255,0.045)'
      ctx.lineWidth = 1
      for (let c = 0; c <= COLS; c++) {
        ctx.beginPath()
        ctx.moveTo(c * CELL, 0)
        ctx.lineTo(c * CELL, H)
        ctx.stroke()
      }
      for (let r = 0; r <= ROWS; r++) {
        ctx.beginPath()
        ctx.moveTo(0, r * CELL)
        ctx.lineTo(W, r * CELL)
        ctx.stroke()
      }

      // pezzi fissati
      const board = boardRef.current
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const key = board[r][c]
          if (key) drawCell(c, r, COLORS[key])
        }
      }

      // pezzo attivo
      const p = pieceRef.current
      if (p) {
        p.cells.forEach((row, r) =>
          row.forEach((v, c) => {
            if (v) drawCell(p.x + c, p.y + r, COLORS[p.key])
          }),
        )
      }

      raf = requestAnimationFrame(loop)
    }

    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [lock])

  return (
    <div className="gwrap tetris">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#5c7cff' }}>
            Block Cascade
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Punti</span>
              <strong>{score}</strong>
            </div>
            <div className="gwrap__score">
              <span>Linee</span>
              <strong>{lines}</strong>
            </div>
            <div className="gwrap__score">
              <span>Livello</span>
              <strong>{level}</strong>
            </div>
            <div className="gwrap__score">
              <span>Record</span>
              <strong>{best}</strong>
            </div>
          </div>
        </div>

        <div className="canvas-frame" style={{ ['--glow' as string]: '#5c7cff' }}>
          <canvas ref={canvasRef} width={W} height={H} />
        </div>

        <div className="gwrap__hint">← → muovi · ↑ ruota · ↓ accelera · Spazio caduta rapida</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Game over</h2>
            <p>
              Punteggio finale: <strong>{score}</strong> · {lines} linee
            </p>
            <div className="game-overlay__actions">
              <Focusable id="tetris-restart" className="btn btn--primary" onActivate={reset}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
