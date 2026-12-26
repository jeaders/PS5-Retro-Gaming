/**
 * Sistemi emulabili dalla Retro Station.
 *
 * L'elenco corrisponde ai core realmente distribuiti da EmulatorJS (libretro in
 * WebAssembly) tramite la CDN ufficiale: `id` è il valore accettato da EJS_core.
 * Nessuna ROM è inclusa: l'utente carica i file dei giochi che possiede.
 */

export interface RetroSystem {
  id: string
  name: string
  /** Categoria mostrata nella griglia di scelta. */
  group: string
  hint: string
  accept: string
  /** Sistemi che richiedono un BIOS per avviarsi. */
  requiresBios?: boolean
}

/** Ordine di visualizzazione dei gruppi. */
export const RETRO_GROUPS = [
  'Nintendo',
  'Sega',
  'Sony',
  'Atari',
  'SNK e portatili',
  'Computer',
  'Arcade',
] as const

export const RETRO_SYSTEMS: RetroSystem[] = [
  /* ------------------------------- Nintendo ------------------------------- */
  {
    id: 'nes',
    name: 'Nintendo Entertainment System',
    group: 'Nintendo',
    hint: 'Super Mario Bros., Mega Man, Metroid',
    accept: '.nes,.unf,.fds,.zip',
  },
  {
    id: 'snes',
    name: 'Super Nintendo',
    group: 'Nintendo',
    hint: 'Super Mario World, Zelda, Donkey Kong Country',
    accept: '.smc,.sfc,.fig,.swc,.zip',
  },
  {
    id: 'n64',
    name: 'Nintendo 64',
    group: 'Nintendo',
    hint: 'Super Mario 64, Mario Kart 64, Zelda OoT',
    accept: '.z64,.n64,.v64,.zip',
  },
  {
    id: 'gb',
    name: 'Game Boy / Color',
    group: 'Nintendo',
    hint: 'Tetris, Pokémon, Link\u2019s Awakening',
    accept: '.gb,.gbc,.zip',
  },
  {
    id: 'gba',
    name: 'Game Boy Advance',
    group: 'Nintendo',
    hint: 'Pokémon, Metroid Fusion, Golden Sun',
    accept: '.gba,.zip',
  },
  {
    id: 'nds',
    name: 'Nintendo DS',
    group: 'Nintendo',
    hint: 'New Super Mario Bros., Mario Kart DS',
    accept: '.nds,.zip',
  },
  {
    id: 'vb',
    name: 'Virtual Boy',
    group: 'Nintendo',
    hint: 'Virtual Boy Wario Land',
    accept: '.vb,.vboy,.zip',
  },

  /* --------------------------------- Sega --------------------------------- */
  {
    id: 'segaMS',
    name: 'Master System',
    group: 'Sega',
    hint: 'Alex Kidd, Sonic, Wonder Boy',
    accept: '.sms,.zip',
  },
  {
    id: 'segaMD',
    name: 'Mega Drive / Genesis',
    group: 'Sega',
    hint: 'Sonic, Streets of Rage, Golden Axe',
    accept: '.md,.gen,.smd,.bin,.zip',
  },
  {
    id: 'segaGG',
    name: 'Game Gear',
    group: 'Sega',
    hint: 'Sonic, Shinobi, Columns',
    accept: '.gg,.zip',
  },
  {
    id: 'segaCD',
    name: 'Mega-CD / Sega CD',
    group: 'Sega',
    hint: 'Sonic CD, Snatcher (serve il BIOS)',
    accept: '.bin,.cue,.iso,.chd,.zip',
    requiresBios: true,
  },
  {
    id: 'sega32x',
    name: 'Sega 32X',
    group: 'Sega',
    hint: 'Knuckles\u2019 Chaotix, Virtua Racing',
    accept: '.32x,.bin,.zip',
  },
  {
    id: 'segaSaturn',
    name: 'Sega Saturn',
    group: 'Sega',
    hint: 'Nights, Panzer Dragoon (serve il BIOS)',
    accept: '.bin,.cue,.chd,.zip',
    requiresBios: true,
  },

  /* --------------------------------- Sony --------------------------------- */
  {
    id: 'psx',
    name: 'PlayStation',
    group: 'Sony',
    hint: 'Tekken 3, Metal Slug X, Crash (serve il BIOS)',
    accept: '.bin,.cue,.iso,.img,.chd,.pbp,.zip',
    requiresBios: true,
  },

  /* --------------------------------- Atari -------------------------------- */
  {
    id: 'atari2600',
    name: 'Atari 2600',
    group: 'Atari',
    hint: 'Pitfall!, River Raid, Space Invaders',
    accept: '.a26,.bin,.zip',
  },
  {
    id: 'atari5200',
    name: 'Atari 5200',
    group: 'Atari',
    hint: 'Centipede, Missile Command',
    accept: '.a52,.bin,.zip',
  },
  {
    id: 'atari7800',
    name: 'Atari 7800',
    group: 'Atari',
    hint: 'Asteroids, Galaga, Xevious',
    accept: '.a78,.bin,.zip',
  },
  {
    id: 'lynx',
    name: 'Atari Lynx',
    group: 'Atari',
    hint: 'California Games, Blue Lightning',
    accept: '.lnx,.zip',
  },
  {
    id: 'jaguar',
    name: 'Atari Jaguar',
    group: 'Atari',
    hint: 'Tempest 2000, Alien vs Predator',
    accept: '.j64,.jag,.rom,.zip',
  },

  /* ---------------------------- SNK e portatili --------------------------- */
  {
    id: 'ngp',
    name: 'Neo Geo Pocket / Color',
    group: 'SNK e portatili',
    hint: 'SNK vs Capcom, Metal Slug 1st Mission',
    accept: '.ngp,.ngc,.zip',
  },
  {
    id: 'ws',
    name: 'WonderSwan / Color',
    group: 'SNK e portatili',
    hint: 'Klonoa, Final Fantasy',
    accept: '.ws,.wsc,.zip',
  },
  {
    id: 'pce',
    name: 'PC Engine / TurboGrafx-16',
    group: 'SNK e portatili',
    hint: 'Bonk, R-Type, Bomberman',
    accept: '.pce,.sgx,.zip',
  },
  {
    id: 'pcfx',
    name: 'PC-FX',
    group: 'SNK e portatili',
    hint: 'Team Innocent (serve il BIOS)',
    accept: '.bin,.cue,.chd,.zip',
    requiresBios: true,
  },
  {
    id: 'coleco',
    name: 'ColecoVision',
    group: 'SNK e portatili',
    hint: 'Donkey Kong, Zaxxon, Lady Bug',
    accept: '.col,.bin,.zip',
  },

  /* -------------------------------- Computer ------------------------------ */
  {
    id: 'amiga',
    name: 'Commodore Amiga',
    group: 'Computer',
    hint: 'Turrican, Lemmings (rom Kickstart)',
    accept: '.adf,.adz,.dms,.ipf,.zip',
    requiresBios: true,
  },
  {
    id: 'c64',
    name: 'Commodore 64',
    group: 'Computer',
    hint: 'Boulder Dash, Impossible Mission',
    accept: '.d64,.d71,.prg,.crt,.tap,.zip',
  },
  {
    id: 'c128',
    name: 'Commodore 128',
    group: 'Computer',
    hint: 'Software C64 e nativo C128',
    accept: '.d64,.d71,.prg,.crt,.zip',
  },
  {
    id: 'vic20',
    name: 'Commodore VIC-20',
    group: 'Computer',
    hint: 'Giochi e software VIC-20',
    accept: '.prg,.crt,.tap,.zip',
  },
  {
    id: 'plus4',
    name: 'Commodore Plus/4',
    group: 'Computer',
    hint: 'Software Plus/4',
    accept: '.prg,.crt,.tap,.zip',
  },
  {
    id: 'pet',
    name: 'Commodore PET',
    group: 'Computer',
    hint: 'Software PET',
    accept: '.prg,.tap,.zip',
  },

  /* --------------------------------- Arcade ------------------------------- */
  {
    id: 'arcade',
    name: 'Arcade · FBNeo',
    group: 'Arcade',
    hint: 'Metal Slug, Street Fighter II (romset)',
    accept: '.zip',
  },
  {
    id: 'mame',
    name: 'MAME 2003',
    group: 'Arcade',
    hint: 'Pac-Man, Galaga (romset mame2003)',
    accept: '.zip',
  },
]

export function getRetroSystem(id: string | null | undefined): RetroSystem | undefined {
  if (!id) return undefined
  return RETRO_SYSTEMS.find((s) => s.id === id)
}
