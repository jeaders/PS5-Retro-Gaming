import type { ReactElement } from 'react'

/** Contratto comune a tutti i giochi giocabili. */
export interface GameProps {
  /** true quando il menu di pausa/uscita è aperto: il gioco deve sospendere l'input. */
  paused: boolean
  /** Sblocca un trofeo (chiamato una sola volta per partita). */
  onTrophy: () => void
  /** Chiude il gioco e torna alla console (usato dai giochi a schermo intero). */
  onExit?: () => void
}

export type GameComponent = (props: GameProps) => ReactElement
