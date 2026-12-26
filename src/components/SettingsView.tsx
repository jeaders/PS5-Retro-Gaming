import { useState, type ReactNode } from 'react'
import { Focusable } from './Focusable'
import { Icon, type IconName } from './Icons'
import { useSystem } from '../state/useSystem'
import { useDevice } from '../lib/useDevice'
import { audio } from '../lib/audio'
import { fetchDeals } from '../lib/catalog'
import { clamp } from '../lib/format'
import type { Resolution, SettingsTab } from '../types'

const TABS: Array<{ id: SettingsTab; label: string; icon: IconName }> = [
  { id: 'account', label: 'Account', icon: 'user' },
  { id: 'display', label: 'Schermo e video', icon: 'media' },
  { id: 'sound', label: 'Audio', icon: 'sound' },
  { id: 'network', label: 'Rete', icon: 'wifi' },
  { id: 'system', label: 'Sistema', icon: 'gear' },
]

const AVATAR_COLORS = ['#2b6cff', '#8b5cf6', '#ec4899', '#f59e0b', '#10b981', '#ef4444']

function Row({
  id,
  label,
  desc,
  children,
  onActivate,
}: {
  id: string
  label: string
  desc?: string
  children?: ReactNode
  onActivate?: () => void
}) {
  const body = (
    <>
      <span>
        <span className="settings-row__label">{label}</span>
        {desc && <span className="settings-row__desc" style={{ display: 'block' }}>{desc}</span>}
      </span>
      <span className="settings-row__value">{children}</span>
    </>
  )
  if (onActivate) {
    return (
      <Focusable id={id} className="settings-row" onActivate={onActivate}>
        {body}
      </Focusable>
    )
  }
  return <div className="settings-row">{body}</div>
}

function ToggleRow({
  id,
  label,
  desc,
  on,
  onToggle,
}: {
  id: string
  label: string
  desc?: string
  on: boolean
  onToggle: () => void
}) {
  return (
    <Row id={id} label={label} desc={desc} onActivate={onToggle}>
      <span className={`toggle${on ? ' is-on' : ''}`} aria-hidden="true" />
    </Row>
  )
}

export function SettingsView() {
  const tab = useSystem((s) => s.settingsTab)
  const setTab = useSystem((s) => s.setSettingsTab)
  const prefs = useSystem((s) => s.prefs)
  const setPref = useSystem((s) => s.setPref)
  const profile = useSystem((s) => s.profile)
  const device = useDevice()
  const resetAll = useSystem((s) => s.resetAll)
  const pushNotification = useSystem((s) => s.pushNotification)
  const gamepadConnected = useSystem((s) => s.gamepadConnected)
  const gamepadName = useSystem((s) => s.gamepadName)

  const [latency, setLatency] = useState<number | null>(null)
  const [checking, setChecking] = useState(false)

  const changeName = (name: string) => {
    useSystem.setState({ profile: { ...profile, name: name.slice(0, 20) || 'Giocatore' } })
  }

  const detectController = () => {
    const pads = Array.from(navigator.getGamepads?.() ?? []).filter((p): p is Gamepad => !!p && p.connected)
    if (pads.length > 0) {
      useSystem.getState().setGamepad(true, pads[0].id)
      pushNotification({ title: 'Controller rilevato', body: pads[0].id, kind: 'info' })
      audio.play('select')
    } else {
      pushNotification({
        title: 'Nessun controller rilevato',
        body: 'Accoppia il pad via Bluetooth dal sistema operativo, poi premi un tasto per attivarlo.',
        kind: 'info',
      })
      audio.play('back')
    }
  }

  const testConnection = () => {
    setChecking(true)
    const t0 = performance.now()
    fetchDeals()
      .then(() => setLatency(Math.round(performance.now() - t0)))
      .catch(() => setLatency(-1))
      .finally(() => setChecking(false))
  }

  const resolutions: Resolution[] = ['1080p', '1440p', '2160p']

  return (
    <section className="view anim-fade">
      <div className="view__head">
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Impostazioni</h1>
      </div>

      <div className="view__scroll">
        <div className="settings-layout">
          <nav className="settings-nav" aria-label="Categorie impostazioni">
            {TABS.map((t) => (
              <Focusable
                key={t.id}
                id={`set-tab-${t.id}`}
                className={`settings-nav__item${tab === t.id ? ' is-active' : ''}`}
                onActivate={() => {
                  setTab(t.id)
                  audio.play('select')
                }}
              >
                <Icon name={t.icon} size={19} />
                {t.label}
              </Focusable>
            ))}
          </nav>

          <div className="settings-content">
            {tab === 'account' && (
              <>
                <div className="section-title">Profilo</div>
                <div className="settings-group">
                  <div className="settings-row">
                    <span>
                      <span className="settings-row__label">Nome utente</span>
                      <span className="settings-row__desc" style={{ display: 'block' }}>
                        Il nome mostrato sulla home e nel centro di controllo.
                      </span>
                    </span>
                    <input
                      value={profile.name}
                      onChange={(e) => changeName(e.target.value)}
                      aria-label="Nome utente"
                      style={{
                        background: 'rgba(255,255,255,0.08)',
                        border: '1px solid var(--stroke)',
                        borderRadius: 10,
                        padding: '9px 14px',
                        color: '#fff',
                        fontFamily: 'inherit',
                        fontSize: 14,
                        width: 220,
                        outline: 'none',
                      }}
                    />
                  </div>

                  <Row id="acc-colors" label="Colore avatar" desc="Colore del tuo profilo.">
                    <span style={{ display: 'inline-flex', gap: 8 }}>
                      {AVATAR_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          aria-label={`Colore ${c}`}
                          onClick={() => {
                            useSystem.setState({ profile: { ...profile, avatarColor: c } })
                            audio.play('toggle')
                          }}
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: '50%',
                            background: c,
                            border: profile.avatarColor === c ? '2px solid #fff' : '2px solid transparent',
                          }}
                        />
                      ))}
                    </span>
                  </Row>

                  <Row id="acc-psn" label="ID online" desc="Identificativo del profilo locale.">
                    {profile.psnId}
                  </Row>
                </div>
              </>
            )}

            {tab === 'display' && (
              <>
                <div className="section-title">Schermo e video</div>
                <div className="settings-group">
                  <ToggleRow
                    id="disp-hdr"
                    label="HDR"
                    desc="Abilita alto contrasto e luminosità sul display compatibile."
                    on={prefs.hdr}
                    onToggle={() => {
                      setPref('hdr', !prefs.hdr)
                      audio.play('toggle')
                    }}
                  />
                  <Row id="disp-res" label="Risoluzione di output" desc="Risoluzione utilizzata dal renderer 3D.">
                    <span className="segmented">
                      {resolutions.map((r) => (
                        <Focusable
                          key={r}
                          id={`disp-res-${r}`}
                          className={prefs.resolution === r ? 'is-on' : ''}
                          as="div"
                          onActivate={() => {
                            setPref('resolution', r)
                            audio.play('select')
                          }}
                        >
                          {r}
                        </Focusable>
                      ))}
                    </span>
                  </Row>
                  <ToggleRow
                    id="disp-motion"
                    label="Riduci animazioni"
                    desc="Riduce il movimento dello sfondo e delle transizioni."
                    on={prefs.reduceMotion}
                    onToggle={() => {
                      setPref('reduceMotion', !prefs.reduceMotion)
                      audio.play('toggle')
                    }}
                  />
                  <ToggleRow
                    id="disp-hints"
                    label="Suggerimenti a schermo"
                    desc="Mostra i comandi nella barra inferiore."
                    on={prefs.hints}
                    onToggle={() => {
                      setPref('hints', !prefs.hints)
                      audio.play('toggle')
                    }}
                  />
                </div>
              </>
            )}

            {tab === 'sound' && (
              <>
                <div className="section-title">Audio</div>
                <div className="settings-group">
                  <Row id="aud-vol" label="Volume principale" desc="Controlla audio di sistema e musica.">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 12 }}>
                      <Focusable
                        id="aud-vol-down"
                        className="icon-btn"
                        style={{ width: 34, height: 34 }}
                        ariaLabel="Riduci volume"
                        onActivate={() => {
                          setPref('masterVolume', clamp(prefs.masterVolume - 0.1, 0, 1))
                          audio.play('move')
                        }}
                      >
                        <span style={{ fontSize: 20, fontWeight: 600 }}>−</span>
                      </Focusable>
                      <span style={{ minWidth: 46, textAlign: 'center', fontWeight: 700 }}>
                        {Math.round(prefs.masterVolume * 100)}%
                      </span>
                      <Focusable
                        id="aud-vol-up"
                        className="icon-btn"
                        style={{ width: 34, height: 34 }}
                        ariaLabel="Aumenta volume"
                        onActivate={() => {
                          setPref('masterVolume', clamp(prefs.masterVolume + 0.1, 0, 1))
                          audio.play('move')
                        }}
                      >
                        <span style={{ fontSize: 20, fontWeight: 600 }}>+</span>
                      </Focusable>
                    </span>
                  </Row>
                  <ToggleRow
                    id="aud-sfx"
                    label="Effetti sonori interfaccia"
                    desc="Suoni di navigazione e selezione (sintetizzati in tempo reale)."
                    on={prefs.uiSounds}
                    onToggle={() => setPref('uiSounds', !prefs.uiSounds)}
                  />
                  <ToggleRow
                    id="aud-music"
                    label="Musica ambient"
                    desc="Traccia generativa riprodotta sulla home."
                    on={prefs.ambientMusic}
                    onToggle={() => {
                      setPref('ambientMusic', !prefs.ambientMusic)
                      audio.play('toggle')
                    }}
                  />
                </div>
              </>
            )}

            {tab === 'network' && (
              <>
                <div className="section-title">Rete</div>
                <div className="settings-group">
                  <Row id="net-status" label="Stato connessione">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      <span
                        className="status-chip"
                        style={{ padding: '3px 9px' }}
                      >
                        <span className="dot" style={{ background: device.online ? '#10b981' : '#ff5d5d' }} />
                        {device.online ? 'Online' : 'Offline'}
                      </span>
                    </span>
                  </Row>
                  <Row id="net-type" label="Tipo di rete" desc="Da Network Information API.">
                    {device.effectiveType}
                  </Row>
                  <Row id="net-speed" label="Banda stimata" desc="Velocità stimata del browser.">
                    {device.downlink > 0 ? `${device.downlink.toFixed(1)} Mbps` : '—'}
                  </Row>
                  <Row id="net-latency" label="Latenza verso lo store" desc="Ping reale alle API del catalogo.">
                    <Focusable
                      id="net-check"
                      className="btn"
                      onActivate={() => {
                        testConnection()
                        audio.play('select')
                      }}
                    >
                      {checking ? 'Verifica…' : latency === null ? 'Verifica connessione' : latency < 0 ? 'Errore' : `${latency} ms`}
                    </Focusable>
                  </Row>
                </div>
              </>
            )}

            {tab === 'system' && (
              <>
                <div className="section-title">Controller</div>
                <div className="settings-group">
                  <Row
                    id="ctl-status"
                    label="Controller collegato"
                    desc="Rilevato in tempo reale con la Gamepad API del browser."
                  >
                    <span className="status-chip" style={{ padding: '3px 9px' }}>
                      <span className="dot" style={{ background: gamepadConnected ? '#10b981' : '#ff5d5d' }} />
                      {gamepadConnected ? 'Connesso' : 'Non connesso'}
                    </span>
                  </Row>
                  <Row id="ctl-name" label="Dispositivo" desc="Nome riportato dal sistema operativo.">
                    <span style={{ display: 'inline-block', maxWidth: 300, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', verticalAlign: 'bottom' }}>
                      {gamepadName ?? '—'}
                    </span>
                  </Row>
                  <Row id="ctl-pair" label="Collega un controller Bluetooth" desc="DualSense, DualShock, Xbox e altri pad standard.">
                    <Focusable id="ctl-detect" className="btn" onActivate={detectController}>
                      Rileva controller
                    </Focusable>
                  </Row>
                  <div className="settings-row" style={{ display: 'block' }}>
                    <span className="settings-row__label">Come accoppiare un pad via Bluetooth</span>
                    <ol style={{ margin: '10px 0 0', paddingLeft: 18, color: 'var(--ink-mute)', fontSize: 13, lineHeight: 1.85 }}>
                      <li>
                        Metti il controller in modalità accoppiamento: su DualSense e DualShock tieni premuti{' '}
                        <b>PS</b> + <b>Create/Share</b> finché la barra luminosa lampeggia.
                      </li>
                      <li>Accoppialo dalle impostazioni Bluetooth del sistema operativo (Windows, macOS, Linux, Android, iOS).</li>
                      <li>Premi un tasto qualsiasi sul pad per attivarlo, poi usa “Rileva controller”.</li>
                    </ol>
                    <span className="settings-row__desc" style={{ display: 'block', marginTop: 10 }}>
                      La console web non richiede driver o plugin: ogni pad riconosciuto dal sistema — incluso
                      quello Bluetooth — viene letto direttamente dalla Gamepad API e usato per navigare e giocare.
                    </span>
                  </div>
                </div>

                <div className="section-title">Sistema</div>
                <div className="settings-group">
                  <Row id="sys-name" label="Nome console">
                    PlayStation 5 · Web Experience
                  </Row>
                  <Row id="sys-lang" label="Lingua" desc="Lingua dell'interfaccia.">
                    Italiano
                  </Row>
                  <Row id="sys-browser" label="Browser" desc={navigator.userAgent}>
                    {navigator.platform || 'Web'}
                  </Row>
                  <Row id="sys-cores" label="Core CPU disponibili">{navigator.hardwareConcurrency ?? '—'}</Row>
                  <Row
                    id="sys-mem"
                    label="Memoria dispositivo"
                    desc="Stima fornita dal browser (Device Memory API)."
                  >
                    {(navigator as Navigator & { deviceMemory?: number }).deviceMemory
                      ? `${(navigator as Navigator & { deviceMemory?: number }).deviceMemory} GB`
                      : '—'}
                  </Row>
                  <Row
                    id="sys-reset"
                    label="Ripristina dati locali"
                    desc="Cancella profilo, preferenze, trofei e cronologia di gioco."
                  >
                    <Focusable
                      id="sys-reset-btn"
                      className="btn"
                      onActivate={() => {
                        resetAll()
                        audio.play('back')
                        pushNotification({
                          title: 'Sistema ripristinato',
                          body: 'Impostazioni e dati locali sono stati cancellati.',
                          kind: 'info',
                        })
                      }}
                    >
                      Ripristina
                    </Focusable>
                  </Row>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
