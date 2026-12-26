// Tipi condivisi dell'esperienza PlayStation 5.

export type ViewId = 'home' | 'library' | 'store' | 'settings' | 'profile' | 'game'

export type SettingsTab = 'account' | 'display' | 'sound' | 'network' | 'system'

export type Resolution = '1080p' | '1440p' | '2160p'

export interface UserProfile {
  name: string
  /** Colore dell'avatar (i profili PSN non espongono l'immagine). */
  avatarColor: string
  /** Livello/PSN id derivati dal profilo locale. */
  psnId: string
}

export interface Preferences {
  masterVolume: number
  ambientMusic: boolean
  uiSounds: boolean
  reduceMotion: boolean
  hdr: boolean
  resolution: Resolution
  /** Suggerimenti di sistema (overlay aiuti a schermo). */
  hints: boolean
}

export interface SystemNotification {
  id: string
  title: string
  body: string
  /** Secondi epoch di creazione. */
  time: number
  kind: 'info' | 'download' | 'trophy' | 'friend'
  read: boolean
}

/** Un gioco realmente giocabile incluso nell'app. */
export interface PlayableGame {
  id: string
  title: string
  publisher: string
  genre: string
  /** Immagine di copertina (art originale generata). */
  cover: string
  /** Colore dominante per glow/ambient. */
  accent: string
  /** Numero minimo di giocatori / info. */
  players: string
  year: number
}

/** Voce di catalogo reale proveniente dalle API pubbliche. */
export interface CatalogGame {
  id: string
  title: string
  thumb: string
  price: number
  normalPrice: number
  savings: number
  metacritic: number
  releaseDate: number | null
  store: string
  url: string
  source: 'cheapshark' | 'freetogame'
  genre?: string
  description?: string
}
