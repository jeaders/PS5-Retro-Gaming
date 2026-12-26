/**
 * Catalogo reale dello Store.
 *
 * Nessun dato finto: i giochi, i prezzi e le copertine provengono da API
 * pubbliche interrogate dal browser in tempo reale.
 *  - CheapShark  → offerte reali con prezzi/sconti e app-id Steam per le copertine
 *  - FreeToGame  → catalogo di giochi gratuiti con descrizioni reali
 */

import type { CatalogGame } from '../types'

const CHEAPSHARK = 'https://www.cheapshark.com/api/1.0/deals'
const FREETOGAME = 'https://www.freetogame.com/api/games'

const cache = new Map<string, CatalogGame[]>()

interface CheapSharkDeal {
  title: string
  dealID: string
  salePrice: string
  normalPrice: string
  savings: string
  metacriticScore: string
  steamAppID: string | null
  releaseDate: number
  thumb: string
}

interface FreeToGameItem {
  id: number
  title: string
  thumbnail: string
  short_description: string
  genre: string
  publisher: string
  release_date: string
}

function steamArt(appId: string | null, fallback: string): string {
  if (!appId) return fallback
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/library_600x900.jpg`
}

export function steamFallbackArt(appId: string | null, fallback: string): string {
  if (!appId) return fallback
  return `https://cdn.cloudflare.steamstatic.com/steam/apps/${appId}/header.jpg`
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!res.ok) throw new Error(`Richiesta fallita (${res.status})`)
  return (await res.json()) as T
}

/** Offerte reali dal PlayStation-like store (dati CheapShark). */
export async function fetchDeals(): Promise<CatalogGame[]> {
  const key = 'deals'
  const hit = cache.get(key)
  if (hit) return hit

  const params = new URLSearchParams({
    storeID: '1',
    pageSize: '60',
    sortBy: 'Deal Rating',
    desc: '1',
    upperPrice: '70',
  })
  const deals = await getJson<CheapSharkDeal[]>(`${CHEAPSHARK}?${params.toString()}`)

  const games: CatalogGame[] = deals
    .filter((d) => d.title && Number.parseFloat(d.salePrice) > 0)
    .map((d) => ({
      id: `cs-${d.dealID}`,
      title: d.title,
      thumb: steamArt(d.steamAppID, d.thumb),
      price: Number.parseFloat(d.salePrice),
      normalPrice: Number.parseFloat(d.normalPrice),
      savings: Number.parseFloat(d.savings),
      metacritic: Number.parseInt(d.metacriticScore || '0', 10),
      releaseDate: d.releaseDate || null,
      store: 'PS Store',
      url: `https://www.cheapshark.com/redirect?dealID=${d.dealID}`,
      source: 'cheapshark' as const,
      description: `Valutazione Metacritic ${d.metacriticScore || '—'} · risparmi ${Math.round(
        Number.parseFloat(d.savings),
      )}%`,
    }))
    .sort((a, b) => b.savings - a.savings)

  cache.set(key, games)
  return games
}

/** Catalogo di giochi gratuiti (dati FreeToGame). */
export async function fetchFreeGames(): Promise<CatalogGame[]> {
  const key = 'free'
  const hit = cache.get(key)
  if (hit) return hit

  const games = await getJson<FreeToGameItem[]>(`${FREETOGAME}?platform=pc`)

  const mapped: CatalogGame[] = games.map((g) => ({
    id: `ftg-${g.id}`,
    title: g.title,
    thumb: g.thumbnail,
    price: 0,
    normalPrice: 0,
    savings: 100,
    metacritic: 0,
    releaseDate: g.release_date ? Math.floor(new Date(g.release_date).getTime() / 1000) : null,
    store: 'Free to Play',
    url: `https://www.freetogame.com/g/${g.id}`,
    source: 'freetogame',
    genre: g.genre,
    description: g.short_description,
  }))

  cache.set(key, mapped)
  return mapped
}
