import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import { audio } from '../lib/audio'
import type { GameProps } from './types'

const PAD_COLORS = ['#37e6a0', '#ff5470', '#f0c000', '#3aa0ff']
const PAD_FREQ = [329.63, 261.63, 392.0, 196.0]
const BEST_KEY = 'ps5-simon-best'

type Phase = 'idle' | 'showing' | 'input' | 'transition' | 'over'

function padStyle(color: string, active: boolean) {
  const size = 'clamp(90px, 15vw, 132px)'
  return {
    width: size,
    height: size,
    borderRadius: 18,
    background: color,
    border: 'none',
    opacity: active ? 1 : 0.42,
    boxShadow: active ? `0 0 28px ${color}, 0 0 64px ${color}` : 'none',
    cursor: 'pointer',
    transition: 'opacity 0.08s ease, box-shadow 0.08s ease',
  }
}

/** Sequenza: ripeti la serie di pad luminosi. */
export function Simon({ paused, onTrophy }: GameProps) {
  const [phase, setPhase] = useState<Phase>('idle')
  const [lit, setLit] = useState<number | null>(null)
  const [round, setRound] = useState(0)
  const [over, setOver] = useState(false)
  const [best, setBest] = useState(() => Number(localStorage.getItem(BEST_KEY) ?? 0))

  const pausedRef = useRef(paused)
  pausedRef.current = paused
  const phaseRef = useRef<Phase>('idle')
  const seqRef = useRef<number[]>([])
  const inputRef = useRef(0)
  const trophyRef = useRef(false)
  const timers = useRef<number[]>([])
  const resumeRef = useRef<(() => void) | null>(null)
  const ctxRef = useRef<AudioContext | null>(null)

  const clearTimers = useCallback(() => {
    timers.current.forEach((t) => window.clearTimeout(t))
    timers.current = []
  }, [])

  useEffect(() => () => clearTimers(), [clearTimers])

  useEffect(() => {
    setBest((b) => {
      if (round > b) {
        localStorage.setItem(BEST_KEY, String(round))
        return round
      }
      return b
    })
  }, [round])

  const tone = useCallback((freq: number) => {
    try {
      let ctx = ctxRef.current
      if (!ctx) {
        const Ctor =
          window.AudioContext ??
          (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
        if (!Ctor) return
        ctx = new Ctor()
        ctxRef.current = ctx
      }
      if (ctx.state === 'suspended') void ctx.resume()
      const now = ctx.currentTime
      const osc = ctx.createOscillator()
      osc.type = 'sine'
      osc.frequency.value = freq
      const gain = ctx.createGain()
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.2, now + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.4)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.45)
    } catch {
      /* audio non disponibile */
    }
  }, [])

  const showSequence = useCallback(
    (seq: number[]) => {
      phaseRef.current = 'showing'
      setPhase('showing')
      setLit(null)
      const step = 630
      seq.forEach((pad, i) => {
        const on = window.setTimeout(() => {
          if (pausedRef.current) return
          setLit(pad)
          tone(PAD_FREQ[pad])
          audio.play('move')
          const off = window.setTimeout(() => setLit(null), 450)
          timers.current.push(off)
        }, i * step + 500)
        timers.current.push(on)
      })
      const end = window.setTimeout(() => {
        if (pausedRef.current) return
        setLit(null)
        inputRef.current = 0
        resumeRef.current = null
        phaseRef.current = 'input'
        setPhase('input')
      }, seq.length * step + 760)
      timers.current.push(end)
    },
    [tone],
  )

  const nextRound = useCallback(() => {
    const pad = Math.floor(Math.random() * PAD_COLORS.length)
    const seq = [...seqRef.current, pad]
    seqRef.current = seq
    setRound(seq.length)
    if (!trophyRef.current && seq.length >= 8) {
      trophyRef.current = true
      onTrophy()
    }
    resumeRef.current = () => showSequence(seqRef.current)
    showSequence(seq)
  }, [onTrophy, showSequence])

  const start = useCallback(() => {
    if (pausedRef.current) return
    clearTimers()
    seqRef.current = []
    inputRef.current = 0
    resumeRef.current = null
    trophyRef.current = false
    audio.play('select')
    setOver(false)
    setRound(0)
    nextRound()
  }, [clearTimers, nextRound])

  const press = useCallback(
    (pad: number) => {
      if (pausedRef.current || phaseRef.current !== 'input') return
      tone(PAD_FREQ[pad])
      setLit(pad)
      const off = window.setTimeout(() => setLit((cur) => (cur === pad ? null : cur)), 260)
      timers.current.push(off)

      if (pad !== seqRef.current[inputRef.current]) {
        audio.play('error')
        phaseRef.current = 'over'
        setPhase('over')
        setOver(true)
        resumeRef.current = null
        return
      }

      inputRef.current += 1
      if (inputRef.current === seqRef.current.length) {
        audio.play('select')
        phaseRef.current = 'transition'
        setPhase('transition')
        resumeRef.current = () => nextRound()
        const go = window.setTimeout(() => {
          if (pausedRef.current) return
          resumeRef.current = null
          nextRound()
        }, 650)
        timers.current.push(go)
      }
    },
    [tone, nextRound],
  )

  useEffect(() => {
    if (paused) {
      clearTimers()
      setLit(null)
      return
    }
    const resume = resumeRef.current
    if (resume) {
      resumeRef.current = null
      clearTimers()
      const t = window.setTimeout(resume, 300)
      timers.current.push(t)
    }
  }, [paused, clearTimers])

  const startLabel = phase === 'idle' ? 'Avvia' : 'Ricomincia'

  return (
    <div className="gwrap">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#fff' }}>
            Sequenza
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Round</span>
              <strong>{round}</strong>
            </div>
            <div className="gwrap__score">
              <span>Record</span>
              <strong>{best}</strong>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <Focusable id="simon-start" className="btn" onActivate={start} ariaLabel="Avvia la partita">
            {startLabel}
          </Focusable>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, clamp(90px, 15vw, 132px))',
            gap: 16,
            justifyContent: 'center',
          }}
        >
          {PAD_COLORS.map((color, i) => (
            <Focusable
              key={i}
              id={`simon-${i}`}
              style={padStyle(color, lit === i)}
              onActivate={() => press(i)}
              ariaLabel={`Pad ${i + 1}`}
            >
              {null}
            </Focusable>
          ))}
        </div>

        <div className="gwrap__hint">Ripeti la sequenza toccando i pad nell'ordine giusto</div>
      </div>

      {over && (
        <div className="game-overlay" id="simon-replay">
          <div className="game-overlay__card">
            <h2>Sequenza errata</h2>
            <p>
              Hai raggiunto il round <strong>{round}</strong>.
            </p>
            <div className="game-overlay__actions">
              <Focusable id="simon-restart" className="btn btn--primary" onActivate={start}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
