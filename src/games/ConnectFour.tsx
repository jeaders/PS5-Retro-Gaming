import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Focusable } from '../components/Focusable'
import { audio } from '../lib/audio'
import type { GameProps } from './types'

const ROWS = 6
const COLS = 7
const EMPTY = 0
const PLAYER = 1
const CPU = 2
const DEPTH = 4

/** Ordine di esplorazione delle colonne: preferenza per il centro. */
const COL_ORDER = [3, 2, 4, 1, 5, 0, 6]
const DIRS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
]

function at(r: number, c: number): number {
  return r * COLS + c
}

/** Riga più bassa libera della colonna, oppure -1 se piena/fuori range. */
function dropRow(b: number[], c: number): number {
  if (c < 0 || c >= COLS) return -1
  for (let r = ROWS - 1; r >= 0; r--) {
    if (b[at(r, c)] === EMPTY) return r
  }
  return -1
}

/** Cerca 4 dischi in fila (orizzontale, verticale, diagonali). */
function findWin(b: number[]): { player: number; cells: number[] } | null {
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = b[at(r, c)]
      if (p === EMPTY) continue
      for (const [dr, dc] of DIRS) {
        const cells = [at(r, c)]
        for (let k = 1; k < 4; k++) {
          const rr = r + dr * k
          const cc = c + dc * k
          if (rr < 0 || rr >= ROWS || cc < 0 || cc >= COLS) break
          if (b[at(rr, cc)] !== p) break
          cells.push(at(rr, cc))
        }
        if (cells.length >= 4) return { player: p, cells: cells.slice(0, 4) }
      }
    }
  }
  return null
}

/** Valutazione euristica della posizione (dal punto di vista della CPU). */
function evaluate(b: number[]): number {
  let score = 0
  const seg = (cells: number[]) => {
    let cpu = 0
    let pl = 0
    for (const i of cells) {
      const v = b[i]
      if (v === CPU) cpu++
      else if (v === PLAYER) pl++
    }
    if (cpu > 0 && pl === 0) score += cpu === 3 ? 100 : cpu === 2 ? 12 : 1
    else if (pl > 0 && cpu === 0) score -= pl === 3 ? 100 : pl === 2 ? 12 : 1
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c <= COLS - 4; c++) seg([at(r, c), at(r, c + 1), at(r, c + 2), at(r, c + 3)])
  }
  for (let c = 0; c < COLS; c++) {
    for (let r = 0; r <= ROWS - 4; r++) seg([at(r, c), at(r + 1, c), at(r + 2, c), at(r + 3, c)])
  }
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 0; c <= COLS - 4; c++) {
      seg([at(r, c), at(r + 1, c + 1), at(r + 2, c + 2), at(r + 3, c + 3)])
    }
  }
  for (let r = 0; r <= ROWS - 4; r++) {
    for (let c = 3; c < COLS; c++) {
      seg([at(r, c), at(r + 1, c - 1), at(r + 2, c - 2), at(r + 3, c - 3)])
    }
  }
  for (let r = 0; r < ROWS; r++) {
    const v = b[at(r, 3)]
    if (v === CPU) score += 3
    else if (v === PLAYER) score -= 3
  }
  return score
}

function minimax(b: number[], depth: number, alpha: number, beta: number, isMax: boolean): number {
  const win = findWin(b)
  if (win) return win.player === CPU ? 100000 + depth : -100000 - depth
  if (b.every((v) => v !== EMPTY)) return 0
  if (depth === 0) return evaluate(b)

  if (isMax) {
    let best = -Infinity
    for (const c of COL_ORDER) {
      const r = dropRow(b, c)
      if (r < 0) continue
      const next = b.slice()
      next[at(r, c)] = CPU
      best = Math.max(best, minimax(next, depth - 1, alpha, beta, false))
      alpha = Math.max(alpha, best)
      if (alpha >= beta) break
    }
    return best
  }
  let best = Infinity
  for (const c of COL_ORDER) {
    const r = dropRow(b, c)
    if (r < 0) continue
    const next = b.slice()
    next[at(r, c)] = PLAYER
    best = Math.min(best, minimax(next, depth - 1, alpha, beta, true))
    beta = Math.min(beta, best)
    if (alpha >= beta) break
  }
  return best
}

/**
 * Mossa della CPU: prima la vittoria immediata, poi blocca l'avversario,
 * infine minimax (profondità 4) con preferenza per il centro. Mai lancia eccezioni.
 */
function cpuMove(b: number[]): number {
  for (const c of COL_ORDER) {
    const r = dropRow(b, c)
    if (r < 0) continue
    const next = b.slice()
    next[at(r, c)] = CPU
    if (findWin(next)) return c
  }
  for (const c of COL_ORDER) {
    const r = dropRow(b, c)
    if (r < 0) continue
    const next = b.slice()
    next[at(r, c)] = PLAYER
    if (findWin(next)) return c
  }

  let best = -Infinity
  let bestCol = -1
  for (const c of COL_ORDER) {
    const r = dropRow(b, c)
    if (r < 0) continue
    const next = b.slice()
    next[at(r, c)] = CPU
    const score = minimax(next, DEPTH - 1, -Infinity, Infinity, false)
    if (score > best) {
      best = score
      bestCol = c
    }
  }
  if (bestCol < 0) {
    for (const c of COL_ORDER) {
      if (dropRow(b, c) >= 0) return c
    }
  }
  return bestCol
}

const CELL = 'clamp(34px, 8vw, 56px)'

function discStyle(v: number, win: boolean): CSSProperties {
  const filled = v !== EMPTY
  const background = v === PLAYER ? '#ff5470' : v === CPU ? '#f0c000' : '#0b1020'
  const style: CSSProperties = {
    width: CELL,
    height: CELL,
    borderRadius: '50%',
    background,
    border: filled ? 'none' : '1px solid rgba(255,255,255,0.10)',
    boxShadow: filled ? 'inset 0 -3px 6px rgba(0,0,0,0.28)' : 'inset 0 2px 6px rgba(0,0,0,0.55)',
  }
  if (win && filled) {
    style.boxShadow = `0 0 0 3px #ffffff, 0 0 18px ${v === PLAYER ? '#ff5470' : '#f0c000'}`
  }
  return style
}

/** Forza 4: quattro in fila contro una CPU che usa minimax (profondità 4). */
export function ConnectFour({ paused, onTrophy }: GameProps) {
  const [board, setBoard] = useState<number[]>(() => new Array(ROWS * COLS).fill(EMPTY))
  const [thinking, setThinking] = useState(false)
  const [result, setResult] = useState<'win' | 'lose' | 'draw' | null>(null)
  const [winCells, setWinCells] = useState<number[] | null>(null)
  const [scores, setScores] = useState({ wins: 0, losses: 0, draws: 0 })

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const trophyRef = useRef(false)
  const timers = useRef<number[]>([])

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }, [])

  useEffect(() => () => clearTimers(), [clearTimers])

  const finishCheck = useCallback(
    (b: number[]): boolean => {
      const win = findWin(b)
      if (win) {
        setWinCells(win.cells)
        const playerWon = win.player === PLAYER
        setResult(playerWon ? 'win' : 'lose')
        setScores((s) =>
          playerWon ? { ...s, wins: s.wins + 1 } : { ...s, losses: s.losses + 1 },
        )
        if (playerWon) {
          audio.play('trophy')
          if (!trophyRef.current) {
            trophyRef.current = true
            onTrophy()
          }
        } else {
          audio.play('error')
        }
        return true
      }
      if (b.every((v) => v !== EMPTY)) {
        setResult('draw')
        setScores((s) => ({ ...s, draws: s.draws + 1 }))
        return true
      }
      return false
    },
    [onTrophy],
  )

  const runCpu = useCallback(
    (b: number[]) => {
      if (pausedRef.current) {
        timers.current.push(window.setTimeout(() => runCpu(b), 200))
        return
      }
      const c = cpuMove(b)
      const r = c >= 0 ? dropRow(b, c) : -1
      if (r < 0) {
        setThinking(false)
        return
      }
      audio.play('move')
      const next = b.slice()
      next[at(r, c)] = CPU
      setBoard(next)
      setThinking(false)
      finishCheck(next)
    },
    [finishCheck],
  )

  const drop = useCallback(
    (c: number) => {
      if (pausedRef.current || thinking || result) return
      const r = dropRow(board, c)
      if (r < 0) {
        audio.play('error')
        return
      }
      audio.play('select')
      const next = board.slice()
      next[at(r, c)] = PLAYER
      setBoard(next)
      if (finishCheck(next)) return
      setThinking(true)
      timers.current.push(window.setTimeout(() => runCpu(next), 450))
    },
    [board, thinking, result, finishCheck, runCpu],
  )

  const restart = useCallback(() => {
    clearTimers()
    trophyRef.current = false
    setBoard(new Array(ROWS * COLS).fill(EMPTY))
    setThinking(false)
    setResult(null)
    setWinCells(null)
  }, [clearTimers])

  const status =
    result === 'win'
      ? 'Hai vinto!'
      : result === 'lose'
        ? 'Ha vinto il computer'
        : result === 'draw'
          ? 'Pareggio (board full)'
          : thinking
            ? 'Pensa il computer…'
            : 'Tocca a te'

  const columns = Array.from({ length: COLS }, (_, c) => c)

  return (
    <div className="gwrap">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#f0c000' }}>
            Forza 4
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Vittorie</span>
              <strong>{scores.wins}</strong>
            </div>
            <div className="gwrap__score">
              <span>Sconfitte</span>
              <strong>{scores.losses}</strong>
            </div>
            <div className="gwrap__score">
              <span>Pareggi</span>
              <strong>{scores.draws}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 8, padding: '0 10px' }}>
          {columns.map((c) => (
            <Focusable
              key={c}
              id={`cf-col-${c}`}
              className="btn"
              ariaLabel={`Colonna ${c + 1}`}
              style={{ width: CELL, padding: '6px 0' }}
              onActivate={() => drop(c)}
            >
              ▼
            </Focusable>
          ))}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${COLS}, auto)`,
            gap: 8,
            padding: 10,
            borderRadius: 16,
            background: 'rgba(40,70,200,0.22)',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          {board.map((v, i) => (
            <div key={i} style={discStyle(v, winCells?.includes(i) ?? false)} />
          ))}
        </div>

        <div className="gwrap__hint" style={{ fontSize: 15, fontWeight: 600, color: '#cfd6ff' }}>
          {status}
        </div>

        <Focusable id="cf-restart" className="btn" onActivate={restart}>
          Rigioca
        </Focusable>

        <div className="gwrap__hint">
          Tu sei il rosso, il computer il giallo · scegli una colonna per far cadere il disco
        </div>
      </div>

      {result && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>{status}</h2>
            <p>
              Vittorie <strong>{scores.wins}</strong> · Sconfitte{' '}
              <strong>{scores.losses}</strong> · Pareggi <strong>{scores.draws}</strong>
            </p>
            <div className="game-overlay__actions">
              <Focusable id="cf-replay" className="btn btn--primary" onActivate={restart}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
