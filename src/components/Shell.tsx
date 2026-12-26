import { useEffect, useState, type ReactNode } from 'react'

import { Icon, PsButton, PsDpad, PsLogo } from './Icons'
import { Focusable } from './Focusable'
import { NotificationsPanel } from './NotificationsPanel'
import { useSystem } from '../state/useSystem'
import { useDevice } from '../lib/useDevice'
import { formatClock, formatRelative } from '../lib/format'
import { audio } from '../lib/audio'
import type { GamepadState } from '../lib/useGamepad'
import type { IconName } from './Icons'
import type { ViewId } from '../types'

/** Voci della navigazione principale della console. */
const NAV: { id: ViewId; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Giochi', icon: 'home' },
  { id: 'library', label: 'Libreria', icon: 'library' },
  { id: 'store', label: 'Store', icon: 'store' },
  { id: 'profile', label: 'Profilo', icon: 'user' },
]

function useClock(): string {
  const [now, setNow] = useState(() => formatClock())
  useEffect(() => {
    const id = window.setInterval(() => setNow(formatClock()), 15_000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

/** Barra superiore e inferiore della shell di sistema. */
export function Shell({ children, gamepad }: { children: ReactNode; gamepad: GamepadState }) {
  const notifOpen = useSystem((s) => s.notificationsOpen)
  const setNotifOpen = useSystem((s) => s.setNotificationsOpen)
  const device = useDevice()
  const clock = useClock()

  const profile = useSystem((s) => s.profile)
  const notifications = useSystem((s) => s.notifications)
  const unread = notifications.filter((n) => !n.read).length
  const setView = useSystem((s) => s.setView)
  const setControlCenter = useSystem((s) => s.setControlCenter)
  const view = useSystem((s) => s.view)

  const batteryPct = device.batteryLevel === null ? null : Math.round(device.batteryLevel * 100)

  return (
    <div className="shell">
      <header className="topbar">
        <div className="topbar__status">
          <span className={`status-chip${device.online ? '' : ' is-offline'}`}>
            <span className="dot" />
            {device.online ? 'Connesso' : 'Offline'}
          </span>
          <span className="status-chip">
            <Icon name="gamepad" size={15} />
            {gamepad.connected ? 'Controller' : 'Tastiera'}
          </span>
          {device.online && device.downlink > 0 && (
            <span className="status-chip">
              <Icon name="wifi" size={15} />
              {device.downlink.toFixed(1)} Mbps
            </span>
          )}
          {batteryPct !== null && (
            <span className="status-chip">
              <Icon name="battery" size={15} />
              {batteryPct}%{device.charging ? ' ⚡' : ''}
            </span>
          )}
        </div>

        <div className="topbar__right">
          <span className="topbar__status" style={{ marginRight: 4 }}>
            <Icon name="clock" size={15} />
            {clock}
          </span>
          <Focusable
            id="top-notifications"
            className="icon-btn"
            ariaLabel="Notifiche"
            onActivate={() => {
              setNotifOpen(!notifOpen)
              audio.play('toggle')
            }}
          >
            <span style={{ position: 'relative' }}>
              <Icon name="bell" size={21} />
              {unread > 0 && (
                <span
                  style={{
                    position: 'absolute',
                    top: -6,
                    right: -7,
                    minWidth: 15,
                    height: 15,
                    padding: '0 4px',
                    borderRadius: 99,
                    background: '#2b8ff0',
                    fontSize: 10,
                    fontWeight: 700,
                    display: 'grid',
                    placeItems: 'center',
                    color: '#fff',
                  }}
                >
                  {unread}
                </span>
              )}
            </span>
          </Focusable>
          <Focusable
            id="top-settings"
            className="icon-btn"
            ariaLabel="Impostazioni"
            onActivate={() => {
              setView('settings')
              audio.play('open')
            }}
          >
            <Icon name="gear" size={21} />
          </Focusable>
          <Focusable
            id="top-avatar"
            className="avatar"
            style={{ background: profile.avatarColor }}
            ariaLabel="Profilo e centro di controllo"
            onActivate={() => {
              setControlCenter(true)
              audio.play('open')
            }}
          >
            {profile.name.slice(0, 1).toUpperCase()}
          </Focusable>
        </div>
      </header>

      <nav className="navbar" aria-label="Navigazione principale">
        {NAV.map((item) => (
          <Focusable
            key={item.id}
            id={`nav-${item.id}`}
            className={`nav-item${view === item.id ? ' is-active' : ''}`}
            ariaLabel={item.label}
            onActivate={() => {
              setView(item.id)
              audio.play('select')
            }}
          >
            <Icon name={item.icon} size={18} />
            <span>{item.label}</span>
          </Focusable>
        ))}
      </nav>

      {children}

      <footer className="bottombar">
        <span className="hint">
          <PsButton kind="cross" size={23} /> Seleziona
        </span>
        <span className="hint">
          <PsButton kind="circle" size={23} /> Indietro
        </span>
        <span className="hint">
          <PsDpad size={25} /> Naviga
        </span>
        <span className="hint">
          <PsLogo /> Centro di controllo
        </span>
        <span className="hint bottombar__spacer">
          {notifications.length > 0
            ? `Ultima notifica · ${formatRelative(notifications[0].time)}`
            : 'Nessuna notifica'}
        </span>
      </footer>

      {notifOpen && <NotificationsPanel onClose={() => setNotifOpen(false)} />}
    </div>
  )
}
