import { useMemo, useState } from 'react'
import { Focusable } from './Focusable'
import { Art } from './Art'
import { Icon } from './Icons'
import { useSystem } from '../state/useSystem'
import { PLAYABLE_GAMES } from '../games/registry'
import { audio } from '../lib/audio'
import { formatPlaytime } from '../lib/format'

type Filter = 'all' | 'recent' | 'favorites'
type Sort = 'name' | 'played'

function initialsFor(title: string): string {
  return title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'Tutti' },
  { id: 'recent', label: 'Giocati di recente' },
  { id: 'favorites', label: 'Preferiti' },
]

/**
 * Libreria della PS5: tutti i titoli installati con filtri e ordinamento,
 * tempo di gioco reale e trofei sbloccati.
 */
export function LibraryView() {
  const [filter, setFilter] = useState<Filter>('all')
  const [sort, setSort] = useState<Sort>('name')

  const setFocused = useSystem((s) => s.setFocused)
  const launchGame = useSystem((s) => s.launchGame)
  const playtime = useSystem((s) => s.playtime)
  const trophies = useSystem((s) => s.trophies)
  const favorites = useSystem((s) => s.favorites)
  const toggleFavorite = useSystem((s) => s.toggleFavorite)
  const pushNotification = useSystem((s) => s.pushNotification)

  const games = useMemo(() => {
    let list = PLAYABLE_GAMES.slice()
    if (filter === 'recent') list = list.filter((g) => (playtime[g.id] ?? 0) > 0)
    if (filter === 'favorites') list = list.filter((g) => favorites.includes(g.id))
    list.sort((a, b) =>
      sort === 'name'
        ? a.title.localeCompare(b.title)
        : (playtime[b.id] ?? 0) - (playtime[a.id] ?? 0),
    )
    return list
  }, [filter, sort, playtime, favorites])

  const totalSeconds = Object.values(playtime).reduce((a, b) => a + b, 0)
  const trophyCount = Object.values(trophies).reduce((a, b) => a + b, 0)

  return (
    <section className="view anim-fade">
      <div className="view__head library__head">
        <div>
          <h1 className="library__title">Libreria</h1>
          <div className="library__sub">
            {PLAYABLE_GAMES.length} titoli · {formatPlaytime(totalSeconds)} di gioco · {trophyCount} trofei
          </div>
        </div>

        <div className="library__controls">
          <div className="library__filters" role="group" aria-label="Filtra libreria">
            {FILTERS.map((f) => (
              <Focusable
                key={f.id}
                id={`lib-filter-${f.id}`}
                className={`segmented__btn${filter === f.id ? ' is-on' : ''}`}
                ariaLabel={f.label}
                onActivate={() => {
                  setFilter(f.id)
                  audio.play('select')
                }}
              >
                {f.label}
              </Focusable>
            ))}
          </div>
          <Focusable
            id="lib-sort"
            className="library__sort"
            ariaLabel={sort === 'name' ? 'Ordina per nome' : 'Ordina per tempo di gioco'}
            onActivate={() => {
              setSort((s) => (s === 'name' ? 'played' : 'name'))
              audio.play('toggle')
            }}
          >
            <Icon name="chevronRight" size={15} />
            {sort === 'name' ? 'Nome (A-Z)' : 'Più giocati'}
          </Focusable>
        </div>
      </div>

      <div className="view__scroll">
        {games.length === 0 ? (
          <div className="state">
            <Icon name="library" size={34} />
            <div className="state__title">Nessun titolo in questa vista</div>
            <p>Avvia un gioco o aggiungilo ai preferiti per ritrovarlo qui.</p>
          </div>
        ) : (
          <div className="library-grid">
            {games.map((g) => {
              const seconds = playtime[g.id] ?? 0
              const earned = trophies[g.id] ?? 0
              const saved = favorites.includes(g.id)
              return (
                <div key={g.id} className="library-card">
                  <Focusable
                    id={`lib-${g.id}`}
                    className="library-card__art"
                    ariaLabel={`Avvia ${g.title}`}
                    onActivate={() => {
                      launchGame(g.id)
                      audio.play('open')
                    }}
                  >
                    <Art src={g.cover} alt={g.title} initials={initialsFor(g.title)} />
                    <span className="library-card__play">
                      <Icon name="play" size={15} /> Avvia
                    </span>
                    {earned > 0 && (
                      <span className="library-card__trophy" title={`${earned} trofei`}>
                        <Icon name="trophy" size={13} /> {earned}
                      </span>
                    )}
                  </Focusable>

                  <div className="library-card__row">
                    <div className="library-card__info">
                      <div className="library-card__name" title={g.title}>
                        {g.title}
                      </div>
                      <div className="library-card__meta">
                        {g.genre}
                        {seconds > 0 ? ` · ${formatPlaytime(seconds)}` : ' · mai avviato'}
                      </div>
                    </div>
                    <Focusable
                      id={`lib-fav-${g.id}`}
                      className="icon-btn"
                      style={{ width: 34, height: 34, color: saved ? '#ff6b9d' : undefined }}
                      ariaLabel={saved ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
                      onActivate={() => {
                        toggleFavorite(g.id)
                        audio.play(saved ? 'back' : 'select')
                        if (!saved) {
                          pushNotification({
                            title: 'Aggiunto ai preferiti',
                            body: g.title,
                            kind: 'trophy',
                          })
                        }
                      }}
                    >
                      <Icon name="heart" size={16} />
                    </Focusable>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
