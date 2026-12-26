import { useEffect, useMemo, useState } from 'react'
import { Focusable } from './Focusable'
import { Art } from './Art'
import { Icon } from './Icons'
import { useSystem } from '../state/useSystem'
import { fetchDeals, fetchFreeGames } from '../lib/catalog'
import { formatDate, formatPrice } from '../lib/format'
import { audio } from '../lib/audio'
import type { CatalogGame } from '../types'

type Status = 'loading' | 'ready' | 'error'

function initialsFor(title: string): string {
  return title
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

function StoreCard({ game, onOpen }: { game: CatalogGame; onOpen: () => void }) {
  const favorites = useSystem((s) => s.favorites)
  const toggleFavorite = useSystem((s) => s.toggleFavorite)
  const pushNotification = useSystem((s) => s.pushNotification)
  const saved = favorites.includes(game.id)
  const free = game.price === 0

  return (
    <div className="store-card">
      <Focusable
        id={`store-${game.id}`}
        className="store-card__art-wrap"
        ariaLabel={`${game.title}, ${free ? 'gratis' : formatPrice(game.price)}`}
        onActivate={onOpen}
      >
        <span className="store-card__art" style={{ display: 'block' }}>
          <Art src={game.thumb} alt={game.title} initials={initialsFor(game.title)} />
          <span className={`store-card__discount${free ? ' is-free' : ''}`}>
            {free ? 'GRATIS' : `-${Math.round(game.savings)}%`}
          </span>
        </span>
      </Focusable>

      <div className="store-card__body">
        <div className="store-card__title" title={game.title}>
          {game.title}
        </div>
        <div className="store-card__prices">
          {free ? (
            <span className="store-card__price" style={{ color: '#14c077' }}>
              Gratis
            </span>
          ) : (
            <>
              <span className="store-card__price">{formatPrice(game.price)}</span>
              {game.normalPrice > game.price && (
                <span className="store-card__old">{formatPrice(game.normalPrice)}</span>
              )}
            </>
          )}
        </div>
        <div className="store-card__meta">
          {game.metacritic > 0 ? `Metacritic ${game.metacritic} · ` : ''}
          {game.releaseDate ? formatDate(game.releaseDate) : game.genre ?? game.store}
        </div>

        <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
          <Focusable
            id={`fav-${game.id}`}
            className="icon-btn"
            style={{ width: 34, height: 34, color: saved ? '#ff6b9d' : undefined }}
            ariaLabel={saved ? 'Rimuovi dai preferiti' : 'Aggiungi ai preferiti'}
            onActivate={() => {
              toggleFavorite(game.id)
              audio.play(saved ? 'back' : 'select')
              if (!saved) {
                pushNotification({
                  title: 'Aggiunto ai preferiti',
                  body: game.title,
                  kind: 'trophy',
                })
              }
            }}
          >
            <Icon name="heart" size={17} />
          </Focusable>
        </div>
      </div>
    </div>
  )
}

/** PlayStation Store con catalogo reale da API pubbliche. */
export function StoreView() {
  const [status, setStatus] = useState<Status>('loading')
  const [deals, setDeals] = useState<CatalogGame[]>([])
  const [free, setFree] = useState<CatalogGame[]>([])
  const [query, setQuery] = useState('')
  const [error, setError] = useState('')
  const [detail, setDetail] = useState<CatalogGame | null>(null)

  const load = () => {
    setStatus('loading')
    setError('')
    Promise.all([fetchDeals(), fetchFreeGames()])
      .then(([d, f]) => {
        setDeals(d)
        setFree(f)
        setStatus('ready')
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'Errore di rete')
        setStatus('error')
      })
  }

  useEffect(() => {
    load()
  }, [])

  const filteredDeals = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? deals.filter((g) => g.title.toLowerCase().includes(q)) : deals
  }, [deals, query])

  const filteredFree = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? free.filter((g) => g.title.toLowerCase().includes(q)) : free
  }, [free, query])

  return (
    <section className="view anim-fade">
      <div className="view__head store-head">
        <h1 style={{ fontSize: 26, fontWeight: 700, letterSpacing: '-0.02em' }}>PlayStation Store</h1>
        <label className="store-search">
          <Icon name="search" size={18} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca nel catalogo…"
            aria-label="Cerca nel catalogo"
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Cancella ricerca">
              <Icon name="close" size={16} />
            </button>
          )}
        </label>
      </div>

      <div className="view__scroll">
        {status === 'loading' && (
          <>
            <div className="section-title">Caricamento catalogo…</div>
            <div className="store-grid">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="skeleton" style={{ aspectRatio: '3 / 4' }} />
              ))}
            </div>
          </>
        )}

        {status === 'error' && (
          <div className="state">
            <Icon name="wifiOff" size={34} />
            <div className="state__title">Catalogo non disponibile</div>
            <p style={{ maxWidth: '46ch' }}>
              Impossibile contattare le API dello store ({error}). Verifica la connessione e riprova.
            </p>
            <Focusable id="store-retry" className="btn btn--primary" onActivate={load}>
              Riprova
            </Focusable>
          </div>
        )}

        {status === 'ready' && (
          <>
            <div className="section-title">Offerte del giorno · dati live</div>
            {filteredDeals.length === 0 ? (
              <div className="state">
                <Icon name="search" size={30} />
                <div>Nessun risultato per “{query}”</div>
              </div>
            ) : (
              <div className="store-grid">
                {filteredDeals.map((g) => (
                  <StoreCard
                    key={g.id}
                    game={g}
                    onOpen={() => {
                      setDetail(g)
                      audio.play('select')
                    }}
                  />
                ))}
              </div>
            )}

            <div className="section-title">Gratis da giocare · PC</div>
            {filteredFree.length === 0 ? (
              <div className="state">
                <div>Nessun risultato</div>
              </div>
            ) : (
              <div className="store-grid">
                {filteredFree.map((g) => (
                  <StoreCard
                    key={g.id}
                    game={g}
                    onOpen={() => {
                      setDetail(g)
                      audio.play('select')
                    }}
                  />
                ))}
              </div>
            )}

            <div style={{ marginTop: 30, color: 'var(--ink-mute)', fontSize: 12 }}>
              Prezzi e disponibilità da CheapShark e FreeToGame · aggiornati in tempo reale.
            </div>
          </>
        )}
      </div>

      {detail && <StoreDetail game={detail} onClose={() => setDetail(null)} />}
    </section>
  )
}

/** Scheda di dettaglio di un titolo del catalogo, aperta dentro lo Store. */
function StoreDetail({ game, onClose }: { game: CatalogGame; onClose: () => void }) {
  const favorites = useSystem((s) => s.favorites)
  const toggleFavorite = useSystem((s) => s.toggleFavorite)
  const pushNotification = useSystem((s) => s.pushNotification)
  const saved = favorites.includes(game.id)
  const free = game.price === 0

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Backspace') {
        e.preventDefault()
        audio.play('close')
        onClose()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="store-detail" onClick={(e) => e.stopPropagation()}>
        <span className="store-detail__art">
          <Art src={game.thumb} alt={game.title} initials={initialsFor(game.title)} />
        </span>

        <div className="store-detail__body">
          <h2 className="store-detail__title">{game.title}</h2>
          <div className="store-detail__meta">
            {game.genre && <span className="pill">{game.genre}</span>}
            <span className="pill">{game.source === 'cheapshark' ? game.store : 'FreeToGame'}</span>
            {game.metacritic > 0 && <span className="pill">Metacritic {game.metacritic}</span>}
            {game.releaseDate && <span>{formatDate(game.releaseDate)}</span>}
          </div>

          {game.description && (
            <p className="store-detail__desc">{game.description}</p>
          )}

          <div className="store-detail__price">
            {free ? (
              <span style={{ color: '#14c077' }}>Gratis</span>
            ) : (
              <>
                <strong>{formatPrice(game.price)}</strong>
                {game.normalPrice > game.price && (
                  <span className="store-card__old">{formatPrice(game.normalPrice)}</span>
                )}
                {game.savings > 0 && <span className="pill">-{Math.round(game.savings)}%</span>}
              </>
            )}
          </div>

          <div className="store-detail__actions">
            <Focusable
              id="store-detail-fav"
              className="btn"
              style={{ color: saved ? '#ff6b9d' : undefined }}
              onActivate={() => {
                toggleFavorite(game.id)
                audio.play(saved ? 'back' : 'select')
                if (!saved) {
                  pushNotification({ title: 'Aggiunto ai preferiti', body: game.title, kind: 'trophy' })
                }
              }}
            >
              <Icon name="heart" size={16} /> {saved ? 'Nei preferiti' : 'Preferiti'}
            </Focusable>
            <Focusable
              id="store-detail-open"
              className="btn btn--primary"
              onActivate={() => {
                window.open(game.url, '_blank', 'noopener,noreferrer')
                audio.play('select')
              }}
            >
              Apri nello store
            </Focusable>
            <Focusable id="store-detail-close" className="btn" onActivate={onClose}>
              Chiudi
            </Focusable>
          </div>
        </div>
      </div>
    </div>
  )
}
