import type { PlayableGame } from '../types'

/** Copertine originali generate via servizio immagini (nessun artwork protetto). */
function cover(prompt: string, size = 'square'): string {
  return `https://coresg-normal.trae.ai/api/ide/v1/text_to_image?prompt=${encodeURIComponent(
    prompt,
  )}&image_size=${size}`
}

export const PLAYABLE_GAMES: PlayableGame[] = [
  {
    id: 'retro-station',
    title: 'Retro Station',
    publisher: 'EmulatorJS · libretro',
    genre: 'Emulatore · Retrò',
    cover: cover(
      'retro game emulator console cover art, glowing vintage game cartridge beside a CRT screen showing pixel art, neon cyan and magenta light, dark premium background, cinematic key art, hyper detailed',
    ),
    accent: '#7c5cff',
    players: '1-2 giocatori',
    year: 2026,
  },
  {
    id: 'astro-drift',
    title: 'Astro Drift',
    publisher: 'Orbit Interactive',
    genre: 'Arcade · Volo',
    cover: cover(
      'futuristic arcade space racer starship flying through a glowing neon nebula, vibrant cyan and blue lighting, cinematic video game cover art, dark deep space background, hyper detailed, premium AAA key art',
    ),
    accent: '#3aa0ff',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'neon-pulse',
    title: 'Neon Pulse',
    publisher: 'Prism Arts',
    genre: 'Ritmo · Riflessi',
    cover: cover(
      'synthwave neon rhythm game cover art, glowing magenta and violet energy waves, geometric pulse rings, dark background, high contrast, premium video game key art',
    ),
    accent: '#ff4fd8',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: '2048',
    title: '2048',
    publisher: 'Studio Numerica',
    genre: 'Puzzle',
    cover: cover(
      'minimal premium puzzle game cover art, glowing amber and gold numbered tiles arranged in a grid, dark elegant background, soft light, editorial style key art',
    ),
    accent: '#f0a83c',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'neon-serpent',
    title: 'Neon Serpent',
    publisher: 'Serpentine Labs',
    genre: 'Arcade · Abilità',
    cover: cover(
      'retro snake arcade game cover art, glowing green neon serpent coiling through a dark futuristic grid, vibrant emerald light trails, premium video game key art, deep black background',
    ),
    accent: '#37e6a0',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'brick-blitz',
    title: 'Brick Blitz',
    publisher: 'Arcade Nova',
    genre: 'Arcade · Breakout',
    cover: cover(
      'classic breakout arcade game cover art, glowing amber paddle and ball shattering rows of neon bricks, sparks, dark background, cinematic premium video game key art',
    ),
    accent: '#ffb020',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'block-cascade',
    title: 'Block Cascade',
    publisher: 'Studio Numerica',
    genre: 'Puzzle · Blocchi',
    cover: cover(
      'modern tetris falling blocks game cover art, glowing indigo and violet tetromino blocks cascading, dark elegant background, subtle grid, premium editorial video game key art',
    ),
    accent: '#5c7cff',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'mind-match',
    title: 'Mind Match',
    publisher: 'Lumen Games',
    genre: 'Puzzle · Memoria',
    cover: cover(
      'elegant memory card matching game cover art, symmetrical glowing pink and violet tiles with abstract symbols, dark premium background, soft studio light, editorial key art',
    ),
    accent: '#ff6b9d',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'pong-arena',
    title: 'Pong Arena',
    publisher: 'Retro Circuit',
    genre: 'Sport · Retrò',
    cover: cover(
      'retro pong arcade game cover art, glowing teal paddle and ball on a dark court with center line, minimal premium design, cinematic dark background, high contrast key art',
    ),
    accent: '#25e0c0',
    players: '1 vs CPU',
    year: 2026,
  },
  {
    id: 'sky-hopper',
    title: 'Sky Hopper',
    publisher: 'Skyline Arcade',
    genre: 'Arcade · Abilità',
    cover: cover(
      'cute glowing golden bird flying through emerald neon pipes in a dark blue night sky, one button arcade game cover art, vibrant, premium cinematic key art, deep background',
    ),
    accent: '#ffd76a',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'void-invaders',
    title: 'Void Invaders',
    publisher: 'Star Forge',
    genre: 'Sparatutto · Arcade',
    cover: cover(
      'retro space invaders arcade game cover art, glowing pink alien ships descending toward a cyan starship in deep space, neon starfield, cinematic premium video game key art, dark background',
    ),
    accent: '#ff5470',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'tris',
    title: 'Tris',
    publisher: 'Studio Numerica',
    genre: 'Strategia · Tavolo',
    cover: cover(
      'minimal premium tic tac toe board game cover art, glowing blue X and pink O marks on a dark elegant grid, soft studio light, editorial style key art, deep background',
    ),
    accent: '#5c7cff',
    players: '1 vs CPU',
    year: 2026,
  },
  {
    id: 'connect-four',
    title: 'Forza 4',
    publisher: 'Orbit Interactive',
    genre: 'Strategia · Tavolo',
    cover: cover(
      'connect four board game cover art, glowing red and yellow discs dropping into a dark vertical grid, cinematic neon rim light, premium video game key art, deep dark background',
    ),
    accent: '#ff5470',
    players: '1 vs CPU',
    year: 2026,
  },
  {
    id: 'minesweeper',
    title: 'Campo Minato',
    publisher: 'Lumen Games',
    genre: 'Puzzle · Logica',
    cover: cover(
      'modern minesweeper game cover art, glowing numbered tiles on a dark grid with a subtle mine hazard, cyan accents, premium editorial video game key art, deep dark background',
    ),
    accent: '#4fd0ff',
    players: '1 giocatore',
    year: 2026,
  },
  {
    id: 'simon',
    title: 'Sequenza',
    publisher: 'Prism Arts',
    genre: 'Ritmo · Memoria',
    cover: cover(
      'electronic memory game cover art, glowing four coloured quadrants green red yellow blue arranged in a circle, dark premium background, neon light, cinematic video game key art',
    ),
    accent: '#37e6a0',
    players: '1 giocatore',
    year: 2026,
  },
]

export function getPlayableGame(id: string | null): PlayableGame | undefined {
  if (!id) return undefined
  return PLAYABLE_GAMES.find((g) => g.id === id)
}
