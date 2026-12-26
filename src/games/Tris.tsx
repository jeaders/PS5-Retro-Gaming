import { useCallback, useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Focusable } from '../components/Focusable'
import { audio } from '../lib/audio'
import type { GameProps } from './types'

type Player = 'X' | 'O'
type Cell = Player | null
type Board = Cell[]

/** Le 8 linee vincenti del tris. */
const LINES: number[][] = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

/** Restituisce la linea vincente (3 indici) e il giocatore, oppure null. */
function winnerOf(b: Board): { player: Player; line: number[] } | null {
  for (const line of LINES) {
    const v = b[line[0]]
    if (v !== null && v === b[line[1]] && v === b[line[2]]) {
      return { player: v, line }
    }
  }
  return null
}

function isFull(b: Board): boolean {
  return b.every((c) => c !== null)
}

/**
 * Minimax completo: valuta la posizione dal punto di vista del computer ('O').
 * Punteggio: +10 se vince O, -10 se vince X, 0 per pareggio.
 */
function minimax(b: Board, turn: Player): number {
  const win = winnerOf(b)
  if (win) return win.player === 'O' ? 10 : -10
  if (isFull(b)) return 0

  let best = turn === 'O' ? -Infinity : Infinity
  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue
    const next = b.slice()
    next[i] = turn
    const score = minimax(next, turn === 'O' ? 'X' : 'O')
    if (turn === 'O') best = Math.max(best, score)
    else best = Math.min(best, score)
  }
  return best
}

/** Sceglie la mossa ottimale per 'O' (imbattibile). Ritorna -1 se non ci sono mosse. */
function bestMove(b: Board): number {
  let bestScore = -Infinity
  let best = -1
  for (let i = 0; i < 9; i++) {
    if (b[i] !== null) continue
    const next = b.slice()
    next[i] = 'O'
    const score = minimax(next, 'X')
    if (score > bestScore) {
      bestScore = score
      best = i
    }
  }
  return best
}

function cellStyle(value: Cell, isWin: boolean): CSSProperties {
  const size = 'clamp(72px, 12vw, 104px)'
  const color = value === 'X' ? '#5c7cff' : value === 'O' ? '#ff6b9d' : 'transparent'
  const style: CSSProperties = {
    width: size,
    height: size,
    borderRadius: 14,
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.12)',
    fontSize: 44,
    fontWeight: 800,
    lineHeight: 1,
    display: 'grid',
    placeItems: 'center',
    color,
    transition: 'background 0.2s ease, box-shadow 0.2s ease',
  }
  if (isWin && value) {
    const rgb = value === 'X' ? '92,124,255' : '255,107,157'
    style.background = `rgba(${rgb},0.35)`
    style.boxShadow = `0 0 24px rgba(${rgb},0.75)`
  }
  return style
}

/** Tris: tris classico contro un computer imbattibile (minimax). */
export function Tris({ paused, onTrophy }: GameProps) {
  const [board, setBoard] = useState<Board>(() => new Array(9).fill(null))
  const [thinking, setThinking] = useState(false)
  const [result, setResult] = useState<'win' | 'lose' | 'draw' | null>(null)
  const [winLine, setWinLine] = useState<number[] | null>(null)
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

  const applyResult = useCallback(
    (b: Board): boolean => {
      const win = winnerOf(b)
      if (win) {
        const playerWon = win.player === 'X'
        setWinLine(win.line)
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
      if (isFull(b)) {
        setResult('draw')
        setScores((s) => ({ ...s, draws: s.draws + 1 }))
        return true
      }
      return false
    },
    [onTrophy],
  )

  const runCpu = useCallback(
    (b: Board) => {
      if (pausedRef.current) {
        timers.current.push(window.setTimeout(() => runCpu(b), 200))
        return
      }
      const move = bestMove(b)
      if (move < 0) {
        setThinking(false)
        return
      }
      audio.play('move')
      const next = b.slice()
      next[move] = 'O'
      setBoard(next)
      setThinking(false)
      applyResult(next)
    },
    [applyResult],
  )

  const play = useCallback(
    (index: number) => {
      if (pausedRef.current || thinking || result) return
      if (board[index] !== null) return
      audio.play('select')
      const next = board.slice()
      next[index] = 'X'
      setBoard(next)
      if (applyResult(next)) return
      setThinking(true)
      timers.current.push(window.setTimeout(() => runCpu(next), 350))
    },
    [board, thinking, result, applyResult, runCpu],
  )

  const restart = useCallback(() => {
    clearTimers()
    trophyRef.current = false
    setBoard(new Array(9).fill(null))
    setThinking(false)
    setResult(null)
    setWinLine(null)
  }, [clearTimers])

  const status =
    result === 'win'
      ? 'Hai vinto!'
      : result === 'lose'
        ? 'Ha vinto il computer'
        : result === 'draw'
          ? 'Pareggio'
          : thinking
            ? 'Pensa il computer…'
            : 'Tocca a te'

  return (
    <div className="gwrap">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#5c7cff' }}>
            Tris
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

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, auto)',
            gap: 10,
          }}
        >
          {board.map((value, i) => (
            <Focusable
              key={i}
              id={`tris-${i}`}
              className="tris-cell"
              ariaLabel={
                value ? `Casella ${i + 1}: ${value}` : `Casella ${i + 1} vuota`
              }
              style={cellStyle(value, winLine?.includes(i) ?? false)}
              onActivate={() => play(i)}
            >
              {value ?? ''}
            </Focusable>
          ))}
        </div>

        <div className="gwrap__hint" style={{ fontSize: 15, fontWeight: 600, color: '#cfd6ff' }}>
          {status}
        </div>

        <Focusable id="tris-restart" className="btn" onActivate={restart}>
          Rigioca
        </Focusable>

        <div className="gwrap__hint">
          Tu sei la X, il computer la O · clicca una casella vuota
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
              <Focusable id="tris-replay" className="btn btn--primary" onActivate={restart}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
