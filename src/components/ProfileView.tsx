import { Focusable } from './Focusable'
import { Art } from './Art'
import { Icon } from './Icons'
import { useSystem } from '../state/useSystem'
import { PLAYABLE_GAMES } from '../games/registry'
import { formatPlaytime } from '../lib/format'
import { audio } from '../lib/audio'

function initialsFor(title: string): string {
  return title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/** Profilo: statistiche reali derivate dall'uso effettivo dell'app. */
export function ProfileView() {
  const profile = useSystem((s) => s.profile)
  const playtime = useSystem((s) => s.playtime)
  const trophies = useSystem((s) => s.trophies)
  const favorites = useSystem((s) => s.favorites)

  const totalSeconds = Object.values(playtime).reduce((a, b) => a + b, 0)
  const totalTrophies = Object.values(trophies).reduce((a, b) => a + b, 0)
  const playedGames = PLAYABLE_GAMES.filter((g) => (playtime[g.id] ?? 0) > 0)
  const level = 1 + Math.floor(totalTrophies / 2)

  const recent = [...PLAYABLE_GAMES]
    .filter((g) => (playtime[g.id] ?? 0) > 0)
    .sort((a, b) => (playtime[b.id] ?? 0) - (playtime[a.id] ?? 0))

  return (
    <section className="view anim-fade">
      <div className="view__head">
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>Profilo</h1>
      </div>

      <div className="view__scroll">
        <div className="profile-hero">
          <div className="avatar" style={{ background: profile.avatarColor }}>
            {profile.name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <div className="profile-hero__name">{profile.name}</div>
            <div className="profile-hero__meta">
              {profile.psnId} · Livello {level}
            </div>
          </div>
        </div>

        <div className="stat-grid">
          <div className="stat">
            <div className="stat__value">{formatPlaytime(totalSeconds)}</div>
            <div className="stat__label">Tempo di gioco</div>
          </div>
          <div className="stat">
            <div className="stat__value">{playedGames.length}</div>
            <div className="stat__label">Giochi avviati</div>
          </div>
          <div className="stat">
            <div className="stat__value">{totalTrophies}</div>
            <div className="stat__label">Trofei</div>
          </div>
          <div className="stat">
            <div className="stat__value">{favorites.length}</div>
            <div className="stat__label">Preferiti</div>
          </div>
        </div>

        <div className="section-title">Attività recente</div>
        {recent.length === 0 ? (
          <div className="state" style={{ padding: 40 }}>
            <Icon name="trophy" size={30} />
            <div className="state__title">Ancora nessun gioco avviato</div>
            <p>Avvia un gioco dalla home per iniziare a registrare tempo e trofei.</p>
            <Focusable
              id="prof-gohome"
              className="btn btn--primary"
              onActivate={() => {
                useSystem.getState().setView('home')
                audio.play('select')
              }}
            >
              Vai alla home
            </Focusable>
          </div>
        ) : (
          <div className="recent-list">
            {recent.map((g) => (
              <div key={g.id} className="recent-item">
                <Art src={g.cover} alt={g.title} initials={initialsFor(g.title)} fallbackClassName="recent-item__ph" />
                <div>
                  <div className="recent-item__title">{g.title}</div>
                  <div style={{ fontSize: 12.5, color: 'var(--ink-mute)', marginTop: 4 }}>
                    {formatPlaytime(playtime[g.id] ?? 0)} · {trophies[g.id] ?? 0} trofei
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
