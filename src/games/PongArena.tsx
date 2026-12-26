import { useCallback, useEffect, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import type { GameProps } from './types'

const W = 760
const H = 460
const PADDLE_W = 14
const PADDLE_H = 92
const PLAYER_X = 26
const CPU_X = W - 26 - PADDLE_W
const BALL_R = 9
const WIN_SCORE = 7

/** Pong Arena: classico tennis elettronico 1 giocatore contro la CPU. */
export function PongArena({ paused, onTrophy }: GameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const pausedRef = useRef(paused)
  pausedRef.current = paused

  const playerYRef = useRef((H - PADDLE_H) / 2)
  const cpuYRef = useRef((H - PADDLE_H) / 2)
  const ballRef = useRef({ x: W / 2, y: H / 2, vx: 0, vy: 0, speed: 380 })
  const keysRef = useRef<Record<string, boolean>>({})
  const serveAtRef = useRef(0)
  const overRef = useRef(false)
  const trophyRef = useRef(false)
  const playerScoreRef = useRef(0)
  const cpuScoreRef = useRef(0)

  const [playerScore, setPlayerScore] = useState(0)
  const [cpuScore, setCpuScore] = useState(0)
  const [over, setOver] = useState(false)
  const [winner, setWinner] = useState<'player' | 'cpu' | null>(null)

  const serve = useCallback((dir: number) => {
    ballRef.current.x = W / 2
    ballRef.current.y = H / 2
    ballRef.current.speed = 380
    const angle = (Math.random() - 0.5) * 0.7
    ballRef.current.vx = Math.cos(angle) * ballRef.current.speed * dir
    ballRef.current.vy = Math.sin(angle) * ballRef.current.speed
  }, [])

  const reset = useCallback(() => {
    playerScoreRef.current = 0
    cpuScoreRef.current = 0
    playerYRef.current = (H - PADDLE_H) / 2
    cpuYRef.current = (H - PADDLE_H) / 2
    overRef.current = false
    trophyRef.current = false
    setPlayerScore(0)
    setCpuScore(0)
    setWinner(null)
    setOver(false)
    serveAtRef.current = performance.now() + 1000
    ballRef.current.x = W / 2
    ballRef.current.y = H / 2
    ballRef.current.vx = 0
    ballRef.current.vy = 0
  }, [])

  useEffect(() => {
    reset()
  }, [reset])

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (pausedRef.current) return
      if (['ArrowUp', 'ArrowDown', 'w', 's', 'W', 'S'].includes(e.key)) {
        keysRef.current[e.key] = true
        e.preventDefault()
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
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const onPointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      const scale = rect.height / H
      const y = (e.clientY - rect.top) / scale
      playerYRef.current = Math.max(0, Math.min(H - PADDLE_H, y - PADDLE_H / 2))
    }
    canvas.addEventListener('pointermove', onPointer)

    let raf = 0
    let last = performance.now()

    const loop = (now: number) => {
      const dt = Math.min(0.033, (now - last) / 1000)
      last = now
      const b = ballRef.current

      if (!pausedRef.current && !overRef.current) {
        // giocatore
        const sp = 560 * dt
        if (keysRef.current['ArrowUp'] || keysRef.current['w'] || keysRef.current['W']) {
          playerYRef.current = Math.max(0, playerYRef.current - sp)
        }
        if (keysRef.current['ArrowDown'] || keysRef.current['s'] || keysRef.current['S']) {
          playerYRef.current = Math.min(H - PADDLE_H, playerYRef.current + sp)
        }

        // CPU segue la palla quando si avvicina
        const cpuCenter = cpuYRef.current + PADDLE_H / 2
        const target = b.vx > 0 ? b.y : H / 2
        const diff = target - cpuCenter
        const cpuSpeed = 400 * dt
        cpuYRef.current = Math.max(0, Math.min(H - PADDLE_H, cpuYRef.current + Math.sign(diff) * Math.min(cpuSpeed, Math.abs(diff))))

        if (b.vx === 0 && b.vy === 0) {
          if (now >= serveAtRef.current) serve(Math.random() < 0.5 ? -1 : 1)
        } else {
          b.x += b.vx * dt
          b.y += b.vy * dt

          if (b.y - BALL_R < 0) {
            b.y = BALL_R
            b.vy = Math.abs(b.vy)
          } else if (b.y + BALL_R > H) {
            b.y = H - BALL_R
            b.vy = -Math.abs(b.vy)
          }

          // racchetta giocatore
          if (
            b.vx < 0 &&
            b.x - BALL_R <= PLAYER_X + PADDLE_W &&
            b.x - BALL_R >= PLAYER_X &&
            b.y >= playerYRef.current &&
            b.y <= playerYRef.current + PADDLE_H
          ) {
            b.x = PLAYER_X + PADDLE_W + BALL_R
            const rel = (b.y - (playerYRef.current + PADDLE_H / 2)) / (PADDLE_H / 2)
            b.speed = Math.min(760, b.speed + 22)
            b.vx = Math.abs(b.speed)
            b.vy = rel * b.speed * 0.9
          }

          // racchetta CPU
          if (
            b.vx > 0 &&
            b.x + BALL_R >= CPU_X &&
            b.x + BALL_R <= CPU_X + PADDLE_W &&
            b.y >= cpuYRef.current &&
            b.y <= cpuYRef.current + PADDLE_H
          ) {
            b.x = CPU_X - BALL_R
            const rel = (b.y - (cpuYRef.current + PADDLE_H / 2)) / (PADDLE_H / 2)
            b.speed = Math.min(760, b.speed + 22)
            b.vx = -Math.abs(b.speed)
            b.vy = rel * b.speed * 0.9
          }

          // punti
          if (b.x - BALL_R < 0) {
            cpuScoreRef.current += 1
            setCpuScore(cpuScoreRef.current)
            b.vx = 0
            b.vy = 0
            serveAtRef.current = now + 900
            if (cpuScoreRef.current >= WIN_SCORE) {
              overRef.current = true
              setWinner('cpu')
              setOver(true)
            }
          } else if (b.x + BALL_R > W) {
            playerScoreRef.current += 1
            setPlayerScore(playerScoreRef.current)
            b.vx = 0
            b.vy = 0
            serveAtRef.current = now + 900
            if (playerScoreRef.current >= WIN_SCORE) {
              overRef.current = true
              setWinner('player')
              setOver(true)
              if (!trophyRef.current) {
                trophyRef.current = true
                onTrophy()
              }
            }
          }
        }
      }

      // ---- disegno ----
      const grad = ctx.createLinearGradient(0, 0, 0, H)
      grad.addColorStop(0, '#060d10')
      grad.addColorStop(1, '#04070a')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, W, H)

      ctx.strokeStyle = 'rgba(37,224,192,0.22)'
      ctx.lineWidth = 3
      ctx.setLineDash([12, 16])
      ctx.beginPath()
      ctx.moveTo(W / 2, 0)
      ctx.lineTo(W / 2, H)
      ctx.stroke()
      ctx.setLineDash([])

      ctx.save()
      ctx.shadowColor = '#25e0c0'
      ctx.shadowBlur = 20
      ctx.fillStyle = '#a8fff0'
      ctx.beginPath()
      ctx.roundRect(PLAYER_X, playerYRef.current, PADDLE_W, PADDLE_H, 7)
      ctx.fill()
      ctx.fillStyle = '#7fa6ff'
      ctx.shadowColor = '#5c7cff'
      ctx.beginPath()
      ctx.roundRect(CPU_X, cpuYRef.current, PADDLE_W, PADDLE_H, 7)
      ctx.fill()
      ctx.restore()

      ctx.save()
      ctx.shadowColor = '#ffffff'
      ctx.shadowBlur = 22
      ctx.fillStyle = '#ffffff'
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
    }
  }, [onTrophy, serve])

  return (
    <div className="gwrap pong">
      <div className="gwrap__col">
        <div className="gwrap__top">
          <div className="gwrap__title" style={{ color: '#25e0c0' }}>
            Pong Arena
          </div>
          <div className="gwrap__scores">
            <div className="gwrap__score">
              <span>Tu</span>
              <strong>{playerScore}</strong>
            </div>
            <div className="gwrap__score">
              <span>CPU</span>
              <strong>{cpuScore}</strong>
            </div>
            <div className="gwrap__score">
              <span>Al meglio di</span>
              <strong>{WIN_SCORE}</strong>
            </div>
          </div>
        </div>

        <div className="canvas-frame" style={{ ['--glow' as string]: '#25e0c0' }}>
          <canvas ref={canvasRef} width={W} height={H} />
        </div>

        <div className="gwrap__hint">↑ ↓ o W/S per muovere la racchetta · il mouse funziona ovunque</div>
      </div>

      {over && (
        <div className="game-overlay">
          <div className="game-overlay__card">
            <h2>{winner === 'player' ? 'Vittoria!' : 'Sconfitta'}</h2>
            <p>
              Risultato finale: <strong>{playerScore}</strong> – {cpuScore}
            </p>
            <div className="game-overlay__actions">
              <Focusable id="pong-restart" className="btn btn--primary" onActivate={reset}>
                Rigioca
              </Focusable>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
