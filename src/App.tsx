import { useEffect } from 'react'
import { useSystem } from './state/useSystem'
import { useSpatialNav } from './lib/useSpatialNav'
import { useGamepad } from './lib/useGamepad'
import { audio } from './lib/audio'

import { AmbientBackground } from './components/AmbientBackground'
import { BootSequence } from './components/BootSequence'
import { Shell } from './components/Shell'
import { Home } from './components/Home'
import { LibraryView } from './components/LibraryView'
import { StoreView } from './components/StoreView'
import { SettingsView } from './components/SettingsView'
import { ProfileView } from './components/ProfileView'
import { ControlCenter } from './components/ControlCenter'
import { GameHost } from './components/GameHost'
import { PLAYABLE_GAMES } from './games/registry'

export default function App() {
  const booted = useSystem((s) => s.booted)
  const view = useSystem((s) => s.view)
  const controlCenterOpen = useSystem((s) => s.controlCenterOpen)
  const focusedId = useSystem((s) => s.focusedId)
  const notificationsOpen = useSystem((s) => s.notificationsOpen)
  const activeGame = useSystem((s) => s.activeGame)
  const gamepad = useGamepad()

  // La Retro Station mostra una UI da navigare (giochi, ROM): la navigazione
  // spaziale resta attiva anche in partita, gli altri giochi la disattivano.
  const uiGame = activeGame === 'retro-station'

  // Navigazione spaziale attiva ovunque tranne durante i giochi o con overlay aperti.
  useSpatialNav(
    booted && !controlCenterOpen && !notificationsOpen && (view !== 'game' || uiGame),
  )

  // Applica le preferenze audio persistite all'avvio.
  useEffect(() => {
    const { prefs } = useSystem.getState()
    audio.setVolume(prefs.masterVolume)
    audio.setSfxEnabled(prefs.uiSounds)
  }, [])

  // Input globale: Invio conferma, Esc indietro, Tab centro di controllo.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing =
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (typing) return

      const state = useSystem.getState()

      if (e.key === 'Tab') {
        e.preventDefault()
        state.setControlCenter(!state.controlCenterOpen)
        audio.play(state.controlCenterOpen ? 'close' : 'open')
        return
      }

      if (e.key === 'Enter') {
        if (state.controlCenterOpen) return
        // Durante i giochi l'Invio è del gioco; la Retro Station è un'eccezione
        // perché ha una UI (selezione sistema/ROM) da confermare.
        if (state.view === 'game' && state.activeGame !== 'retro-station') return
        const el = document.querySelector<HTMLElement>(`[data-focus-id="${state.focusedId}"]`)
        el?.click()
        return
      }

      if (e.key === 'Escape' || e.key === 'Backspace') {
        if (state.view === 'game') return
        if (state.controlCenterOpen) {
          state.setControlCenter(false)
          audio.play('close')
          return
        }
        if (state.notificationsOpen) {
          state.setNotificationsOpen(false)
          audio.play('close')
          return
        }
        if (state.view !== 'home') {
          state.setView('home')
          audio.play('back')
        }
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    if (!booted) audio.stopAmbient()
  }, [booted])

  // La musica ambient non deve suonare sopra i giochi, né rubare risorse audio
  // all'emulatore: va in pausa quando un gioco è aperto e riparte dopo.
  useEffect(() => {
    if (!booted) return
    if (view === 'game') audio.stopAmbient()
    else if (useSystem.getState().prefs.ambientMusic) audio.startAmbient()
  }, [booted, view])

  if (!booted) return <BootSequence />

  const focusedGame = PLAYABLE_GAMES.find((g) => focusedId === `game-${g.id}`)
  const accent = focusedGame?.accent ?? '#2b8ff0'

  // Lo sfondo 3D va in pausa quando un gioco lo copre, per non rubare
  // potenza grafica al contenuto in primo piano.
  const backgroundPaused = view === 'game' || controlCenterOpen

  return (
    <>
      <AmbientBackground accent={accent} paused={backgroundPaused} />
      <div className="background-veil" />

      {view === 'game' ? (
        <GameHost />
      ) : (
        <Shell gamepad={gamepad}>
          <div className="view-slot" key={view}>
            {view === 'home' && <Home />}
            {view === 'library' && <LibraryView />}
            {view === 'store' && <StoreView />}
            {view === 'settings' && <SettingsView />}
            {view === 'profile' && <ProfileView />}
          </div>
        </Shell>
      )}

      {controlCenterOpen && <ControlCenter gamepadName={gamepad.id} />}
    </>
  )
}
