import { useEffect, useRef, useState } from 'react'
import { Focusable } from './Focusable'
import { Icon } from './Icons'
import { TouchControls } from './TouchControls'
import { useSystem } from '../state/useSystem'
import { getPlayableGame } from '../games/registry'
import { audio } from '../lib/audio'
import { rumble } from '../lib/useGamepad'
import { AstroDrift } from '../games/AstroDrift'
import { NeonPulse } from '../games/NeonPulse'
import { Game2048 } from '../games/Game2048'
import { NeonSerpent } from '../games/NeonSerpent'
import { BrickBlitz } from '../games/BrickBlitz'
import { BlockCascade } from '../games/BlockCascade'
import { MindMatch } from '../games/MindMatch'
import { PongArena } from '../games/PongArena'
import { SkyHopper } from '../games/SkyHopper'
import { VoidInvaders } from '../games/VoidInvaders'
import { Tris } from '../games/Tris'
import { ConnectFour } from '../games/ConnectFour'
import { Minesweeper } from '../games/Minesweeper'
import { Simon } from '../games/Simon'
import { RetroStation } from '../games/RetroStation'
import type { GameComponent } from '../games/types'

const GAMES: Record<string, GameComponent> = {
  'retro-station': RetroStation,
  'astro-drift': AstroDrift,
  'neon-pulse': NeonPulse,
  '2048': Game2048,
  'neon-serpent': NeonSerpent,
  'brick-blitz': BrickBlitz,
  'block-cascade': BlockCascade,
  'mind-match': MindMatch,
  'pong-arena': PongArena,
  'sky-hopper': SkyHopper,
  'void-invaders': VoidInvaders,
  tris: Tris,
  'connect-four': ConnectFour,
  minesweeper: Minesweeper,
  simon: Simon,
}

/**
 * Contenitore di un gioco: gestisce tempo di gioco reale, trofei, pausa e uscita.
 */
export function GameHost() {
  const activeGame = useSystem((s) => s.activeGame)
  const exitGame = useSystem((s) => s.exitGame)
  const addPlaytime = useSystem((s) => s.addPlaytime)
  const unlockTrophy = useSystem((s) => s.unlockTrophy)
  const pushNotification = useSystem((s) => s.pushNotification)

  const [confirmExit, setConfirmExit] = useState(false)
  const [barVisible, setBarVisible] = useState(false)
  const startRef = useRef(0)
  const barTimer = useRef(0)

  const game = getPlayableGame(activeGame)

  // Registra il tempo di gioco effettivo (aggiornato durante la sessione).
  useEffect(() => {
    if (!activeGame) return
    startRef.current = Date.now()
    const flush = () => {
      const elapsed = Math.floor((Date.now() - startRef.current) / 1000)
      if (elapsed > 0) {
        addPlaytime(activeGame, elapsed)
        startRef.current = Date.now()
      }
    }
    const id = window.setInterval(flush, 15_000)
    return () => {
      window.clearInterval(id)
      flush()
    }
  }, [activeGame, addPlaytime])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        setConfirmExit((v) => !v)
        audio.play('toggle')
      }
      setBarVisible(true)
      window.clearTimeout(barTimer.current)
      barTimer.current = window.setTimeout(() => setBarVisible(false), 2600)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  if (!game) return null

  const handleTrophy = () => {
    unlockTrophy(game.id)
    pushNotification({
      title: 'Trofeo sbloccato',
      body: `${game.title} · obiettivo raggiunto`,
      kind: 'trophy',
    })
    audio.play('trophy')
    rumble(0.6, 320)
  }

  const GameComponent = GAMES[game.id]

  return (
    <div className="game-host">
      {/* La Retro Station mostra già i suoi comandi: la barra coprirebbe il
          menu dell'emulatore in alto, quindi la omettiamo solo per quel gioco. */}
      {game.id !== 'retro-station' && (
        <div className={`game-host__bar${barVisible || confirmExit ? ' is-visible' : ''}`}>
          <div>
            <div className="game-host__title">{game.title}</div>
            <div className="game-host__sub">{game.genre}</div>
          </div>
          <div className="game-host__spacer" />
          <span className="hint">
            <span className="key">Esc</span> Menu / Esci
          </span>
        </div>
      )}

      <div className="game-surface" onMouseMove={() => setBarVisible(true)}>
        <GameComponent
          paused={confirmExit}
          onTrophy={handleTrophy}
          onExit={() => {
            audio.play('close')
            exitGame()
          }}
        />

        {confirmExit && (
          <div className="game-overlay">
            <div className="game-overlay__card">
              <h2>Esci dal gioco?</h2>
              <p>La partita in corso non verrà salvata.</p>
              <div className="game-overlay__actions">
                <Focusable
                  id="game-continue"
                  className="btn"
                  onActivate={() => {
                    setConfirmExit(false)
                    audio.play('back')
                  }}
                >
                  Continua
                </Focusable>
                <Focusable
                  id="game-exit"
                  className="btn btn--primary"
                  onActivate={() => {
                    audio.play('close')
                    exitGame()
                  }}
                >
                  Esci
                </Focusable>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* La Retro Station ha già i comandi virtuali del suo emulatore. */}
      {game.id !== 'retro-station' && (
        <TouchControls
          onMenu={() => {
            setConfirmExit((v) => !v)
          }}
        />
      )}
    </div>
  )
}
