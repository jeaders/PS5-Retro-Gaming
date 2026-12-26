import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  Preferences,
  SettingsTab,
  SystemNotification,
  UserProfile,
  ViewId,
} from '../types'
import { audio } from '../lib/audio'

const DEFAULT_PREFS: Preferences = {
  masterVolume: 0.7,
  ambientMusic: true,
  uiSounds: true,
  reduceMotion: false,
  hdr: true,
  resolution: '2160p',
  hints: true,
}

const DEFAULT_PROFILE: UserProfile = {
  name: 'Giocatore',
  avatarColor: '#2b6cff',
  psnId: 'Player-001',
}

function welcomeNotification(): SystemNotification {
  return {
    id: 'welcome',
    title: 'Benvenuto su PlayStation 5',
    body: 'La tua console è pronta. Usa le frecce o un controller per navigare.',
    time: Math.floor(Date.now() / 1000),
    kind: 'info',
    read: false,
  }
}

interface SystemState {
  /* runtime */
  booted: boolean
  view: ViewId
  settingsTab: SettingsTab
  activeGame: string | null
  controlCenterOpen: boolean
  notificationsOpen: boolean
  focusedId: string | null
  /** Sistema emulato preselezionato per la Retro Station. */
  retroSystem: string | null
  /** Controller collegato (Gamepad API: USB o Bluetooth). */
  gamepadConnected: boolean
  gamepadName: string | null

  /* persistito */
  profile: UserProfile
  prefs: Preferences
  notifications: SystemNotification[]
  playtime: Record<string, number>
  trophies: Record<string, number>
  favorites: string[]

  /* azioni */
  setBooted: (v: boolean) => void
  setView: (v: ViewId) => void
  setSettingsTab: (t: SettingsTab) => void
  launchGame: (id: string) => void
  exitGame: () => void
  setControlCenter: (open: boolean) => void
  toggleControlCenter: () => void
  setNotificationsOpen: (open: boolean) => void
  setFocused: (id: string | null) => void
  setRetroSystem: (id: string | null) => void
  setGamepad: (connected: boolean, name: string | null) => void
  setPref: <K extends keyof Preferences>(key: K, value: Preferences[K]) => void
  toggleFavorite: (id: string) => void
  pushNotification: (n: Omit<SystemNotification, 'id' | 'time' | 'read'>) => void
  markAllRead: () => void
  addPlaytime: (id: string, seconds: number) => void
  unlockTrophy: (id: string) => void
  resetAll: () => void
}

export const useSystem = create<SystemState>()(
  persist(
    (set, get) => ({
      booted: false,
      view: 'home',
      settingsTab: 'account',
      activeGame: null,
      controlCenterOpen: false,
      notificationsOpen: false,
      focusedId: null,
      retroSystem: null,
      gamepadConnected: false,
      gamepadName: null,

      profile: DEFAULT_PROFILE,
      prefs: DEFAULT_PREFS,
      notifications: [welcomeNotification()],
      playtime: {},
      trophies: {},
      favorites: [],

      setBooted: (v) => set({ booted: v }),
      setView: (v) => set({ view: v, controlCenterOpen: false }),
      setSettingsTab: (t) => set({ settingsTab: t }),

      launchGame: (id) => set({ activeGame: id, view: 'game', controlCenterOpen: false }),
      exitGame: () => set({ activeGame: null, view: 'home' }),

      setControlCenter: (open) => set({ controlCenterOpen: open }),
      toggleControlCenter: () => set((s) => ({ controlCenterOpen: !s.controlCenterOpen })),
      setNotificationsOpen: (open) => set({ notificationsOpen: open }),

      setFocused: (id) => set({ focusedId: id }),
      setRetroSystem: (id) => set({ retroSystem: id }),

      setGamepad: (connected, name) =>
        set((s) =>
          s.gamepadConnected === connected && s.gamepadName === name
            ? s
            : { gamepadConnected: connected, gamepadName: name },
        ),

      setPref: (key, value) => {
        set((s) => ({ prefs: { ...s.prefs, [key]: value } }))
        const prefs = get().prefs
        audio.setVolume(prefs.masterVolume)
        audio.setSfxEnabled(prefs.uiSounds)
        audio.setMusicEnabled(prefs.ambientMusic && prefs.masterVolume > 0)
      },

      toggleFavorite: (id) =>
        set((s) => ({
          favorites: s.favorites.includes(id)
            ? s.favorites.filter((f) => f !== id)
            : [...s.favorites, id],
        })),

      pushNotification: (n) =>
        set((s) => ({
          notifications: [
            {
              ...n,
              id: Math.random().toString(36).slice(2),
              time: Math.floor(Date.now() / 1000),
              read: false,
            },
            ...s.notifications,
          ].slice(0, 40),
        })),

      markAllRead: () =>
        set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),

      addPlaytime: (id, seconds) =>
        set((s) => ({ playtime: { ...s.playtime, [id]: (s.playtime[id] ?? 0) + seconds } })),

      unlockTrophy: (id) =>
        set((s) => ({ trophies: { ...s.trophies, [id]: (s.trophies[id] ?? 0) + 1 } })),

      resetAll: () =>
        set({
          profile: DEFAULT_PROFILE,
          prefs: DEFAULT_PREFS,
          notifications: [welcomeNotification()],
          playtime: {},
          trophies: {},
          favorites: [],
        }),
    }),
    {
      name: 'ps5-system',
      partialize: (s) => ({
        profile: s.profile,
        prefs: s.prefs,
        notifications: s.notifications,
        playtime: s.playtime,
        trophies: s.trophies,
        favorites: s.favorites,
      }),
    },
  ),
)
