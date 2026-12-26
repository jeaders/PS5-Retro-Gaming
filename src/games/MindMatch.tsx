import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import { audio } from '../lib/audio'
import type { GameProps } from './types'

const SYMBOLS = ['△', '○', '✕', '□', '◆', '●', '▲', '■']
const PAIRS = SYMBOLS.length

interface Card {
  uid: number
  sym: string
  matched: boolean
}

function makeDeck(): Card[] {
  const deck: Card[] = [...SYMBOLS, ...SYMBOLS].map((sym, uid) => ({ uid, sym, matched: false }))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return deck
}

/** Mind Match: trova tutte le coppie di simboli. */
export function MindMatch({ paused, onTrophy }: GameProps) {
  const [cards, setCards] = useState<Card[]>(() => makeDeck())
  const [revealed, setRevealed] = useState<number[]>([])
  const [moves, setMoves] = useState(0)
  const [locked, setLocked] = useState(false)
  const [over, setOver] = useState(false)

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const trophyRef = useRef(false)
  const timers = useRef<number[]>([])

  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }

  const reset = useCallback(() => {
    clearTimers()
    trophyRef.current = false
    setCards(makeDeck())
    setRevealed([])
    setMoves(0)
    setLocked(false)
    setOver(false)
  }, [])

  useEffect(() => () => clearTimers(), [])

  const matchedCount = cards.filter((c) => c.matched).length

  useEffect(() => {
    if (!over && cards.length > 0 && cards.every((c) => c.matched)) {
      setOver(true)
      if (!trophyRef.current) {
        trophyRef.current = true
        onTrophy()
      }
    }
  }, [cards, over, onTrophy])

  const flip = useCallback(
    (index: number) => {
      if (pausedRef.current || locked || over) return
      if (revealed.includes(index) || cards[index].matched) return
      audio.play('move')

      const next = [...revealed, index]
      if (next.length < 2) {
        setRevealed(next)
        return
      }

      setRevealed(next)
      setMoves((m) => m + 1)
      setLocked(true)
      const [a, b] = next
      const isMatch = cards[a].sym === cards[b].sym

      const t = window.setTimeout(
        () => {
          if (isMatch) {
            audio.play('select')
            setCards((cs) => cs.map((c, i) => (i === a || i === b ? { ...c, matched: true } : c)))
          } else {
            audio.play('back')
          }
          setRevealed([])
          setLocked(false)
        },
        isMatch ? 320 : 780,
      )
      timers.current.push(t)
    },
    [cards, locked, over, revealed],
  )

  return (
    <div className="gwrap memory">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#ff6b9d' }}>
            Mind Match
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Coppie</span>
              <strong>
                {matchedCount / 2}/{PAIRS}
              </strong>
            </div>
            <div className="gwrap__score">
              <span>Mosse</span>
              <strong>{moves}</strong>
            </div>
          </div>
        </div>

        <div className="memory__board">
          {cards.map((card, i) => {
            const faceUp = revealed.includes(i) || card.matched
            return (
              <Focusable
                key={card.uid}
                id={`mm-${i}`}
                className={`memory__card${faceUp ? ' is-up' : ''}${card.matched ? ' is-matched' : ''}`}
                onActivate={() => flip(i)}
                ariaLabel={faceUp ? `Simbolo ${card.sym}` : 'Carta coperta'}
              >
                <span className="memory__face memory__face--back" aria-hidden="true" />
                <span className="memory__face memory__face--front">{card.sym}</span>
              </Focusable>
            )
          })}
        </div>

        <div className="gwrap__hint">Trova tutte le coppie · Invio per girare la carta selezionata</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>Completato!</h2>
            <p>
              Hai trovato tutte le coppie in <strong>{moves}</strong> mosse.
            </p>
            <div className="game-overlay__actions">
              <Focusable id="mm-restart" className="btn btn--primary" onActivate={reset}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
