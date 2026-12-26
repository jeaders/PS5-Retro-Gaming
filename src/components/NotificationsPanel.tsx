import { Focusable } from './Focusable'
import { Icon } from './Icons'
import { useSystem } from '../state/useSystem'
import { formatRelative } from '../lib/format'
import { audio } from '../lib/audio'
import type { SystemNotification } from '../types'

const ICONS: Record<SystemNotification['kind'], 'info' | 'download' | 'trophy' | 'user'> = {
  info: 'info',
  download: 'download',
  trophy: 'trophy',
  friend: 'user',
}

export function NotificationsPanel({ onClose }: { onClose: () => void }) {
  const notifications = useSystem((s) => s.notifications)
  const markAllRead = useSystem((s) => s.markAllRead)
  const now = Date.now()

  return (
    <div className="notif-panel anim-rise" role="dialog" aria-label="Notifiche">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '18px 20px 14px',
          borderBottom: '1px solid var(--stroke)',
        }}
      >
        <strong style={{ fontSize: 15 }}>Notifiche</strong>
        <Focusable
          id="notif-close"
          className="icon-btn"
          style={{ width: 34, height: 34 }}
          ariaLabel="Chiudi"
          onActivate={() => {
            onClose()
            audio.play('back')
          }}
        >
          <Icon name="close" size={18} />
        </Focusable>
      </div>

      {notifications.length === 0 ? (
        <div className="state" style={{ padding: 40 }}>
          <Icon name="bell" size={28} />
          <div>Nessuna notifica</div>
        </div>
      ) : (
        <>
          <ul style={{ listStyle: 'none' }}>
            {notifications.map((n) => (
              <li key={n.id} className="notif-item">
                <span className="notif-item__icon">
                  <Icon name={ICONS[n.kind]} size={19} />
                </span>
                <div>
                  <div className="notif-item__title">{n.title}</div>
                  <div className="notif-item__body">{n.body}</div>
                  <div className="notif-item__time">{formatRelative(n.time, now)}</div>
                </div>
              </li>
            ))}
          </ul>
          <div style={{ padding: 16, textAlign: 'center' }}>
            <button
              type="button"
              className="btn"
              onClick={() => {
                markAllRead()
                audio.play('toggle')
              }}
            >
              Segna tutte come lette
            </button>
          </div>
        </>
      )}
    </div>
  )
}
