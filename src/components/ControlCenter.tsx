import { Focusable } from './Focusable'
import { Icon } from './Icons'
import { useSystem } from '../state/useSystem'
import { useDevice } from '../lib/useDevice'
import { audio } from '../lib/audio'
import { clamp } from '../lib/format'

/**
 * Centro di controllo (tasto PS): utente, volume, rete, batteria, controller,
 * notifiche e spegnimento. I valori mostrati sono reali (device/audio).
 */
export function ControlCenter({ gamepadName }: { gamepadName: string | null }) {
  const setControlCenter = useSystem((s) => s.setControlCenter)
  const setNotificationsOpen = useSystem((s) => s.setNotificationsOpen)
  const setView = useSystem((s) => s.setView)
  const profile = useSystem((s) => s.profile)
  const prefs = useSystem((s) => s.prefs)
  const setPref = useSystem((s) => s.setPref)
  const unread = useSystem((s) => s.notifications.filter((n) => !n.read).length)
  const setBooted = useSystem((s) => s.setBooted)
  const device = useDevice()

  const volumePct = Math.round(prefs.masterVolume * 100)

  const changeVolume = (delta: number) => {
    setPref('masterVolume', clamp(prefs.masterVolume + delta, 0, 1))
    audio.play('move')
  }

  const handleVolumeKey = (e: React.KeyboardEvent, dir: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      changeVolume(dir * 0.1)
    }
  }

  const powerOff = () => {
    audio.play('shutdown')
    audio.stopAmbient()
    setControlCenter(false)
    setBooted(false)
  }

  return (
    <div
      className="control-center"
      onClick={() => {
        setControlCenter(false)
        audio.play('close')
      }}
    >
      <div className="cc-panel" onClick={(e) => e.stopPropagation()}>
        <div className="cc-title">Centro di controllo</div>

        <div className="cc-user">
          <div className="avatar" style={{ background: profile.avatarColor }}>
            {profile.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="cc-user__name">{profile.name}</div>
            <div className="cc-user__meta">{profile.psnId} · Online</div>
          </div>
        </div>

        <div className="cc-grid">
          <Focusable
            id="cc-notifications"
            className="cc-item"
            onActivate={() => {
              setNotificationsOpen(true)
              setControlCenter(false)
              audio.play('open')
            }}
          >
            <span className="cc-item__icon">
              <Icon name="bell" size={19} />
            </span>
            <span className="cc-item__body">
              <span className="cc-item__label">Notifiche</span>
              <span className="cc-item__value">{unread} non lette</span>
            </span>
          </Focusable>

          <div className="cc-item" style={{ cursor: 'default' }}>
            <span className="cc-item__icon">
              <Icon name={prefs.masterVolume > 0 ? 'sound' : 'mute'} size={19} />
            </span>
            <span className="cc-item__body" style={{ flex: 1 }}>
              <span className="cc-item__label">Audio di sistema</span>
              <span className="cc-item__value">{volumePct}%</span>
            </span>
            <span style={{ display: 'flex', gap: 6 }}>
              <Focusable
                id="cc-vol-down"
                className="icon-btn"
                style={{ width: 34, height: 34 }}
                ariaLabel="Riduci volume"
                onActivate={() => changeVolume(-0.1)}
              >
                <span
                  onKeyDown={(e) => handleVolumeKey(e, -1)}
                  style={{ fontSize: 20, lineHeight: 1, fontWeight: 600 }}
                >
                  −
                </span>
              </Focusable>
              <Focusable
                id="cc-vol-up"
                className="icon-btn"
                style={{ width: 34, height: 34 }}
                ariaLabel="Aumenta volume"
                onActivate={() => changeVolume(0.1)}
              >
                <span
                  onKeyDown={(e) => handleVolumeKey(e, 1)}
                  style={{ fontSize: 20, lineHeight: 1, fontWeight: 600 }}
                >
                  +
                </span>
              </Focusable>
            </span>
          </div>

          <Focusable
            id="cc-settings"
            className="cc-item"
            onActivate={() => {
              setView('settings')
              audio.play('open')
            }}
          >
            <span className="cc-item__icon">
              <Icon name="gear" size={19} />
            </span>
            <span className="cc-item__body">
              <span className="cc-item__label">Impostazioni</span>
              <span className="cc-item__value">Audio, video, rete, sistema</span>
            </span>
          </Focusable>

          <div className="cc-item" style={{ cursor: 'default' }}>
            <span className="cc-item__icon">
              <Icon name="wifi" size={19} />
            </span>
            <span className="cc-item__body">
              <span className="cc-item__label">Rete</span>
              <span className="cc-item__value">
                {device.online ? `Connesso · ${device.effectiveType}` : 'Non connesso'}
              </span>
            </span>
          </div>

          <Focusable
            id="cc-controller"
            className="cc-item"
            onActivate={() => {
              setView('settings')
              audio.play('open')
            }}
          >
            <span className="cc-item__icon">
              <Icon name="gamepad" size={19} />
            </span>
            <span className="cc-item__body">
              <span className="cc-item__label">Controller</span>
              <span
                className="cc-item__value"
                style={{ maxWidth: 240, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
              >
                {gamepadName ?? 'Nessuno · collega via Bluetooth'}
              </span>
            </span>
          </Focusable>

          <Focusable
            id="cc-power"
            className="cc-item cc-power"
            onActivate={powerOff}
          >
            <span className="cc-item__icon">
              <Icon name="power" size={19} />
            </span>
            <span className="cc-item__body">
              <span className="cc-item__label">Spegni la console</span>
              <span className="cc-item__value">Torna alla schermata di avvio</span>
            </span>
          </Focusable>
        </div>
      </div>
    </div>
  )
}
