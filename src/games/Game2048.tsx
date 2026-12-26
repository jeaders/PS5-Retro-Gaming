import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const SIZE = 4
type Board = number[]
type Dir = 'left' | 'right' | 'up' | 'down'

const BEST_KEY = 'ps5-2048-best'

function emptyBoard(): Board {
  return new Array(SIZE * SIZE).fill(0)
}

function addRandom(board: Board): Board {
  const empties: number[] = []
  board.forEach((v, i) => {
    if (v === 0) empties.push(i)
  })
  if (empties.length === 0) return board
  const idx = empties[Math.floor(Math.random() * empties.length)]
  const next = board.slice()
  next[idx] = Math.random() < 0.9 ? 2 : 4
  return next
}

function slide(values: number[]): { row: number[]; gained: number } {
  const v = values.filter((x) => x !== 0)
  const out: number[] = []
  let gained = 0
  for (let i = 0; i < v.length; i++) {
    if (i + 1 < v.length && v[i] === v[i + 1]) {
      const merged = v[i] * 2
      out.push(merged)
      gained += merged
      i++
    } else {
      out.push(v[i])
    }
  }
  while (out.length < SIZE) out.push(0)
  return { row: out, gained }
}

function move(board: Board, dir: Dir): { board: Board; gained: number; moved: boolean } {
  const next = emptyBoard()
  let gained = 0

  for (let line = 0; line < SIZE; line++) {
    const cells: number[] = []
    for (let i = 0; i < SIZE; i++) {
      if (dir === 'left' || dir === 'right') cells.push(board[line * SIZE + i])
      else cells.push(board[i * SIZE + line])
    }

    const oriented = dir === 'right' || dir === 'down' ? [...cells].reverse() : cells
    const { row, gained: g } = slide(oriented)
    gained += g
    const result = dir === 'right' || dir === 'down' ? row.reverse() : row

    for (let i = 0; i < SIZE; i++) {
      if (dir === 'left' || dir === 'right') next[line * SIZE + i] = result[i]
      else next[i * SIZE + line] = result[i]
    }
  }

  const moved = next.some((v, i) => v !== board[i])
  return { board: next, gained, moved }
}

function canMove(board: Board): boolean {
  if (board.some((v) => v === 0)) return true
  const dirs: Dir[] = ['left', 'right', 'up', 'down']
  return dirs.some((d) => move(board, d).moved)
}

const COLORS: Record<number, string> = {
  2: '#eee4da',
  4: '#ede0c8',
  8: '#f2b179',
  16: '#f59563',
  32: '#f67c5f',
  64: '#f65e3b',
  128: '#edcf72',
  256: '#edcc61',
  512: '#edc850',
  1024: '#edc53f',
  2048: '#edc22e',
}

function tileStyle(value: number): { background: string; color: string; fontSize: number } {
  if (value === 0) return { background: 'rgba(255,255,255,0.04)', color: 'transparent', fontSize: 30 }
  const background = COLORS[value] ?? '#3c3a32'
  const color = value <= 4 ? '#3a3226' : '#0b1220'
  const digits = String(value).length
  const fontSize = digits >= 4 ? 24 : digits === 3 ? 28 : 32
  return { background, color, fontSize }
}

/** 2048 classico, con record persistente e trofeo al raggiungimento di 2048. */
export function Game2048({ paused, onTrophy }: GameProps) {
  const [board, setBoard] = useState<Board>(() => addRandom(addRandom(emptyBoard())))
  const [score, setScore] = useState(0)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) ?? 0))
  const [over, setOver] = useState(false)
  const trophyRef = useRef(false)
  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const overRef = useRef(over)
  overRef.current = over

  const doMove = useCallback(
    (dir: Dir) => {
      setBoard((prev) => {
        const { board: next, gained, moved } = move(prev, dir)
        if (!moved) return prev

        const withTile = addRandom(next)
        if (gained > 0) setScore((s) => s + gained)

        if (!trophyRef.current && withTile.some((v) => v >= 2048)) {
          trophyRef.current = true
          onTrophy()
        }
        if (!canMove(withTile)) setOver(true)
        return withTile
      })
    },
    [onTrophy],
  )

  useEffect(() => {
    setBest((b) => {
      if (score > b) {
        localStorage.setItem(BEST_KEY, String(score))
        return score
      }
      return b
    })
  }, [score])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (pausedRef.current || overRef.current) return
      const map: Record<string, Dir> = {
        ArrowLeft: 'left',
        ArrowRight: 'right',
        ArrowUp: 'up',
        ArrowDown: 'down',
        a: 'left',
        d: 'right',
        w: 'up',
        s: 'down',
        A: 'left',
        D: 'right',
        W: 'up',
        S: 'down',
      }
      const dir = map[e.key]
      if (dir) {
        e.preventDefault()
        doMove(dir)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [doMove])

  const restart = () => {
    setBoard(addRandom(addRandom(emptyBoard())))
    setScore(0)
    setOver(false)
    trophyRef.current = false
  }

  return (
    <div className="p2048">
      <div className="p2048__wrap">
        <div className="p2048__top">
          <div className="p2048__title">2048</div>
          <div className="p2048__scores">
            <div className="p2048__score">
              <span>Punteggio</span>
              <strong>{score}</strong>
            </div>
            <div className="p2048__score">
              <span>Record</span>
              <strong>{best}</strong>
            </div>
          </div>
        </div>

        <div className="p2048__board">
          {board.map((value, i) => {
            const st = tileStyle(value)
            return (
              <div
                key={i}
                className="p2048__cell"
                style={{ background: st.background, color: st.color, fontSize: st.fontSize }}
              >
                {value > 0 ? value : ''}
              </div>
            )
          })}
        </div>

        <div className="p2048__hint">Usa le frecce (o WASD) per unire le tessere</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Partita terminata</h2>
            <p>
              Punteggio finale: <strong>{score}</strong>
              {score >= best ? ' — nuovo record!' : ''}
            </p>
            <div className="game-overlay__actions">
              <Focusable id="p2048-restart" className="btn btn--primary" onActivate={restart}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
