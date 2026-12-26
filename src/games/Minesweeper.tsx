import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import { audio } from '../lib/audio'
import type { GameProps } from './types'

const SIZE = 9
const MINES = 10
const TOTAL = SIZE * SIZE
const SAFE = TOTAL - MINES

interface Cell {
  mine: boolean
  revealed: boolean
  flagged: boolean
  count: number
}

const NUM_COLORS: Record<number, string> = {
  1: '#3aa0ff',
  2: '#37e6a0',
  3: '#ff5470',
  4: '#2a4bd7',
  5: '#8b5a2b',
  6: '#14b8a6',
  7: '#000000',
  8: '#9aa4b2',
}

function neighbors(i: number): number[] {
  const r = Math.floor(i / SIZE)
  const c = i % SIZE
  const out: number[] = []
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (dr === 0 && dc === 0) continue
      const nr = r + dr
      const nc = c + dc
      if (nr >= 0 && nr < SIZE && nc >= 0 && nc < SIZE) out.push(nr * SIZE + nc)
    }
  }
  return out
}

function emptyBoard(): Cell[] {
  return Array.from({ length: TOTAL }, () => ({ mine: false, revealed: false, flagged: false, count: 0 }))
}

/** Piazza le mine evitando la prima cella scoperta e i suoi vicini. */
function withMines(base: Cell[], safe: number): Cell[] {
  const forbidden = new Set<number>([safe, ...neighbors(safe)])
  const pool: number[] = []
  for (let i = 0; i < TOTAL; i++) if (!forbidden.has(i)) pool.push(i)

  const next = base.map((c) => ({ ...c }))
  for (let m = 0; m < MINES && pool.length > 0; m++) {
    const pick = Math.floor(Math.random() * pool.length)
    next[pool[pick]].mine = true
    pool.splice(pick, 1)
  }
  for (let i = 0; i < TOTAL; i++) {
    if (!next[i].mine) next[i].count = neighbors(i).filter((n) => next[n].mine).length
  }
  return next
}

/** Scopre la cella e, se vuota, propaga ai vicini (flood fill). */
function floodReveal(base: Cell[], start: number): Cell[] {
  const next = base.map((c) => ({ ...c }))
  const stack = [start]
  const seen = new Set<number>()
  while (stack.length) {
    const i = stack.pop() as number
    if (seen.has(i)) continue
    seen.add(i)
    const cell = next[i]
    if (cell.flagged || cell.revealed) continue
    cell.revealed = true
    if (cell.count === 0) {
      for (const n of neighbors(i)) {
        if (!next[n].revealed && !next[n].flagged) stack.push(n)
      }
    }
  }
  return next
}

function cellStyle(cell: Cell, showMine: boolean) {
  const size = 'clamp(30px, 4.2vw, 44px)'
  if (!cell.revealed) {
    return {
      width: size,
      height: size,
      padding: 0,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 8,
      background: 'rgba(255,255,255,0.07)',
      border: '1px solid rgba(255,255,255,0.12)',
      fontWeight: 700,
      fontSize: 'clamp(14px, 2vw, 20px)',
      cursor: 'pointer',
    }
  }
  return {
    width: size,
    height: size,
    padding: 0,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    background: showMine ? 'rgba(255,84,112,0.28)' : 'rgba(255,255,255,0.02)',
    border: '1px solid rgba(255,255,255,0.05)',
    fontWeight: 700,
    fontSize: 'clamp(14px, 2vw, 20px)',
    cursor: 'default',
  }
}

/** Campo Minato: 9x9 con 10 mine, prima mossa sempre sicura. */
export function Minesweeper({ paused, onTrophy }: GameProps) {
  const [board, setBoard] = useState<Cell[]>(() => emptyBoard())
  const [mode, setMode] = useState<'dig' | 'flag'>('dig')
  const [started, setStarted] = useState(false)
  const [seconds, setSeconds] = useState(0)
  const [lost, setLost] = useState(false)
  const [won, setWon] = useState(false)

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const startedRef = useRef(false)
  const lostRef = useRef(false)
  const wonRef = useRef(false)
  const trophyRef = useRef(false)

  useEffect(() => {
    if (!started || lost || won) return
    const id = window.setInterval(() => {
      if (pausedRef.current) return
      setSeconds((s) => s + 1)
    }, 1000)
    return () => window.clearInterval(id)
  }, [started, lost, won])

  const restart = useCallback(() => {
    setBoard(emptyBoard())
    setMode('dig')
    setStarted(false)
    setSeconds(0)
    setLost(false)
    setWon(false)
    startedRef.current = false
    lostRef.current = false
    wonRef.current = false
    trophyRef.current = false
  }, [])

  const toggleMode = useCallback(() => {
    if (pausedRef.current) return
    audio.play('toggle')
    setMode((m) => (m === 'dig' ? 'flag' : 'dig'))
  }, [])

  const activate = useCallback(
    (index: number) => {
      if (pausedRef.current || lostRef.current || wonRef.current) return
      const current = board[index]
      if (current.revealed) return

      if (mode === 'flag') {
        audio.play('toggle')
        setBoard((prev) => prev.map((c, i) => (i === index ? { ...c, flagged: !c.flagged } : c)))
        return
      }

      if (current.flagged) return

      let next = board
      if (!startedRef.current) {
        next = withMines(board, index)
        startedRef.current = true
        setStarted(true)
      }

      if (next[index].mine) {
        setBoard(next.map((c) => (c.mine ? { ...c, revealed: true } : c)))
        lostRef.current = true
        setLost(true)
        audio.play('error')
        return
      }

      audio.play('move')
      next = floodReveal(next, index)
      setBoard(next)

      const revealedSafe = next.filter((c) => c.revealed && !c.mine).length
      if (revealedSafe === SAFE) {
        wonRef.current = true
        setWon(true)
        if (!trophyRef.current) {
          trophyRef.current = true
          onTrophy()
        }
      }
    },
    [board, mode, onTrophy],
  )

  const flags = board.filter((c) => c.flagged).length
  const mineRemaining = MINES - flags
  const revealedCount = board.filter((c) => c.revealed).length
  const time = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`

  return (
    <div className="gwrap">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#fff' }}>
            Campo Minato
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Mine</span>
              <strong>{mineRemaining}</strong>
            </div>
            <div className="gwrap__score">
              <span>Tempo</span>
              <strong>{time}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 8 }}>
          <Focusable id="ms-mode" className="btn" onActivate={toggleMode} ariaLabel="Cambia modalità">
            {mode === 'dig' ? 'Scava' : 'Bandiera'}
          </Focusable>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(9, clamp(30px, 4.2vw, 44px))',
            gap: 6,
            justifyContent: 'center',
          }}
        >
          {board.map((cell, i) => {
            const showMine = cell.revealed && cell.mine
            let color = '#fff'
            if (!cell.revealed && cell.flagged) color = '#ffcf5c'
            else if (showMine) color = '#ff5470'
            else if (cell.revealed && cell.count > 0) color = NUM_COLORS[cell.count] ?? '#fff'
            return (
              <Focusable
                key={i}
                id={`ms-${i}`}
                style={{ ...cellStyle(cell, showMine), color }}
                onActivate={() => activate(i)}
                ariaLabel={`Cella ${i + 1}${cell.flagged ? ', bandierata' : ''}`}
              >
                {!cell.revealed && cell.flagged
                  ? '⚑'
                  : showMine
                    ? '✱'
                    : cell.revealed && cell.count > 0
                      ? cell.count
                      : ''}
              </Focusable>
            )
          })}
        </div>

        <div className="gwrap__hint">
          Scava per scoprire · cambia modalità per mettere le bandiere · prima mossa sempre sicura
        </div>
      </div>

      {lost && (
        <div className="game-overlay" id="ms-replay">
          <div className="game-overlay__card">
            <h2>Boom!</h2>
            <p>
              Hai calpestato una mina. Celle scoperte: <strong>{revealedCount}</strong>
            </p>
            <div className="game-overlay__actions">
              <Focusable id="ms-restart" className="btn btn--primary" onActivate={restart}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}

      {won && (
        <div className="game-overlay" id="ms-win">
          <div className="game-overlay__card">
            <h2>Campo bonificato!</h2>
            <p>
              Hai scoperto tutte le celle sicure in <strong>{time}</strong>.
            </p>
            <div className="game-overlay__actions">
              <Focusable id="ms-restart-win" className="btn btn--primary" onActivate={restart}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
