import { useEffect, useState } from 'react'
import { Focusable } from './Focusable'
import { Art } from './Art'
import { Icon } from './Icons'
import { useSystem } from '../state/useSystem'
import { PLAYABLE_GAMES } from '../games/registry'
import { audio } from '../lib/audio'
import { formatPlaytime } from '../lib/format'

function initialsFor(title: string): string {
  return title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

/** Giochi avviati di recente, dal tempo di gioco registrato realmente. */
function recentGames(): typeof PLAYABLE_GAMES {
  return PLAYABLE_GAMES.filter((g) => (useSystem.getState().playtime[g.id] ?? 0) > 0).slice(0, 5)
}

/**
 * Home della PS5: riga di tile scorrevole e pannello del titolo selezionato,
 * con sfondo dinamico preso dall'art del gioco.
 */
export function Home() {
  const [selected, setSelected] = useState<string>(PLAYABLE_GAMES[0].id)

  const focusedId = useSystem((s) => s.focusedId)
  const setFocused = useSystem((s) => s.setFocused)
  const launchGame = useSystem((s) => s.launchGame)
  const playtime = useSystem((s) => s.playtime)

  // La selezione segue il tile attualmente selezionato.
  useEffect(() => {
    const m = focusedId?.match(/^game-(.+)$/)
    if (m) setSelected(m[1])
  }, [focusedId])

  // Focus iniziale sulla prima tile.
  useEffect(() => {
    if (!focusedId?.startsWith('game-')) {
      setFocused(`game-${PLAYABLE_GAMES[0].id}`)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const current = PLAYABLE_GAMES.find((g) => g.id === selected) ?? PLAYABLE_GAMES[0]
  const seconds = playtime[current.id] ?? 0
  const recent = recentGames()

  return (
    <section className="view home anim-fade">
      <div
        className="home-bg is-on"
        style={{ backgroundImage: `url(${current.cover})` }}
        key={current.id}
      />

      <div className="view__head">
        <h2 className="home__lead">Benvenuto</h2>
      </div>

      <div className="home__selected">
        <h1 className="home__title">{current.title}</h1>
        <div className="home__meta">
          <span className="pill">{current.genre}</span>
          <span className="pill">{current.players}</span>
          <span>{current.publisher}</span>
          {seconds > 0 && <span>· {formatPlaytime(seconds)} giocate</span>}
        </div>

        <Focusable
          id="home-play"
          className="home__play"
          onActivate={() => {
            launchGame(current.id)
            audio.play('open')
          }}
        >
          <Icon name="play" size={16} />
          Gioca
        </Focusable>
      </div>

      {recent.length > 0 && (
        <div className="home__recent">
          <span className="home__recent-label">Riprendi</span>
          <div className="home__recent-row">
            {recent.map((g) => (
              <Focusable
                key={g.id}
                id={`recent-${g.id}`}
                className="home__recent-item"
                ariaLabel={`Riprendi ${g.title}`}
                onActivate={() => {
                  launchGame(g.id)
                  audio.play('open')
                }}
              >
                <Art src={g.cover} alt={g.title} initials={initialsFor(g.title)} />
                <span className="home__recent-name">{g.title}</span>
              </Focusable>
            ))}
          </div>
        </div>
      )}

      <div className="row" role="listbox" aria-label="Giochi">
        {PLAYABLE_GAMES.map((g) => (
          <Focusable
            key={g.id}
            id={`game-${g.id}`}
            className="game-tile"
            onActivate={() => {
              launchGame(g.id)
              audio.play('open')
            }}
            ariaLabel={g.title}
          >
            <div className="game-tile__art">
              <Art src={g.cover} alt={g.title} initials={initialsFor(g.title)} />
              <span className="game-tile__badge">Gioca ora</span>
            </div>
            <div className="game-tile__label">{g.title}</div>
          </Focusable>
        ))}
      </div>
    </section>
  )
}
