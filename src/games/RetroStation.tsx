import { useEffect, useMemo, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import { Icon } from '../components/Icons'
import { useSystem } from '../state/useSystem'
import { audio } from '../lib/audio'
import { useCoarsePointer } from '../lib/useDevice'
import { RETRO_GROUPS, RETRO_SYSTEMS, getRetroSystem } from './systems'
import type { GameProps } from './types'

/**
 * Retro Station — emulatore retro reale dentro la PS5.
 *
 * Usa EmulatorJS: i core libretro compilati in WebAssembly, caricati da CDN
 * ufficiale e fatti girare dentro un iframe isolato. Non include né distribuisce
 * ROM o BIOS: l'utente carica dal proprio dispositivo i file che possiede.
 */

/**
 * EmulatorJS spedisce già le mappature di default per ogni sistema (le stesse
 * per tutti i core: `BUTTON_1` = A, `BUTTON_2` = B, …) e le traduce nei tasti
 * logici di ciascun emulatore. Non sovrascriviamo `EJS_defaultControls`: farlo
 * con un oggetto parziale rompe l'inizializzazione interna dei 4 giocatori.
 * L'utente può comunque rimappare i tasti dal menu "Control Settings" in partita.
 */

/** Legenda dei tasti mostrata su PC (coincide con i default di EmulatorJS). */
const KEY_HINTS: Array<[string, string]> = [
  ['D-Pad', 'Frecce'],
  ['A', 'Z'],
  ['B', 'X'],
  ['X', 'A'],
  ['Y', 'S'],
  ['L / R', 'Q / E'],
  ['Start', 'Invio'],
  ['Select', 'V'],
]

/** Identificativo stabile per sistema: isola comandi e impostazioni salvate. */
function systemGameId(systemId: string): number {
  let hash = 0
  for (let i = 0; i < systemId.length; i += 1) {
    hash = (hash * 31 + systemId.charCodeAt(i)) >>> 0
  }
  return hash
}

interface EmulatorOptions {
  biosUrl?: string | null
  /** Controller a schermo trasparente (smartphone e tablet). */
  touch: boolean
  /** Isola comandi e impostazioni per sistema. */
  gameId: number
}

/** Documento autonomo per l'iframe: avvia EmulatorJS con core, ROM e BIOS scelti. */
function buildDocument(
  core: string,
  romUrl: string,
  name: string,
  { biosUrl, touch, gameId }: EmulatorOptions,
): string {
  const safe = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c')
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  html, body { margin: 0; height: 100%; background: #05070d; overflow: hidden; }
  #game { width: 100%; height: 100%; }
  /* Controller virtuale trasparente: nessun filtro costoso, per non perdere FPS. */
  .ejs_virtualGamepad_parent { opacity: .68 !important; }
  .ejs_virtualGamepad_button {
    background-color: rgba(255, 255, 255, .08) !important;
    border: 1px solid rgba(255, 255, 255, .4) !important;
    color: rgba(255, 255, 255, .92) !important;
    box-shadow: 0 3px 12px rgba(0, 0, 0, .35) !important;
    /* Feedback immediato alla pressione: la transizione di default (200ms) è lenta. */
    transition: background-color .09s ease, border-color .09s ease, transform .09s ease !important;
  }
  .ejs_virtualGamepad_button_down {
    background-color: rgba(43, 143, 240, .62) !important;
    transform: scale(.92) !important;
  }
</style>
</head>
<body>
<div id="game"></div>
<script>
  window.EJS_player = '#game';
  window.EJS_core = ${safe(core)};
  window.EJS_pathtodata = 'https://cdn.emulatorjs.org/stable/data/';
  window.EJS_gameUrl = ${safe(romUrl)};
  window.EJS_gameName = ${safe(name)};
  window.EJS_gameID = ${gameId};
  ${biosUrl ? `window.EJS_biosUrl = ${safe(biosUrl)};` : ''}
  ${
    touch
      ? "window.EJS_defaultOptions = { 'virtual-gamepad': 'enabled' };"
      : ''
  }
  window.EJS_startOnLoaded = true;
  window.EJS_color = '#2b8ff0';
  window.EJS_backgroundColor = '#05070d';
  window.EJS_volume = 0.7;
</script>
<script src="https://cdn.emulatorjs.org/stable/data/loader.js"></script>
</body>
</html>`
}

export function RetroStation({ paused, onTrophy, onExit }: GameProps) {
  const preselected = useSystem((s) => s.retroSystem)
  const coarse = useCoarsePointer()
  const [systemId, setSystemId] = useState(() =>
    getRetroSystem(preselected) ? (preselected as string) : 'nes',
  )
  const [rom, setRom] = useState<{ name: string; url: string } | null>(null)
  const [bios, setBios] = useState<{ name: string; url: string } | null>(null)
  const [query, setQuery] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const biosRef = useRef<HTMLInputElement>(null)
  const frameRef = useRef<HTMLIFrameElement>(null)
  const urlRef = useRef<string | null>(null)
  const biosUrlRef = useRef<string | null>(null)
  const trophyRef = useRef(false)

  const system = getRetroSystem(systemId) ?? RETRO_SYSTEMS[0]

  // Rilascia gli URL dei blob (ROM/BIOS) quando cambiano o allo smontaggio.
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      if (biosUrlRef.current) URL.revokeObjectURL(biosUrlRef.current)
    },
    [],
  )

  const query2 = query.trim().toLowerCase()
  const grouped = useMemo(
    () =>
      RETRO_GROUPS.map((group) => ({
        group,
        systems: RETRO_SYSTEMS.filter(
          (s) =>
            s.group === group &&
            (!query2 ||
              s.name.toLowerCase().includes(query2) ||
              s.hint.toLowerCase().includes(query2)),
        ),
      })).filter((g) => g.systems.length > 0),
    [query2],
  )

  const loadRom = (file: File) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    const url = URL.createObjectURL(file)
    urlRef.current = url
    setRom({ name: file.name, url })
    if (!trophyRef.current) {
      trophyRef.current = true
      onTrophy()
    }
    audio.play('open')
  }

  const loadBios = (file: File) => {
    if (biosUrlRef.current) URL.revokeObjectURL(biosUrlRef.current)
    const url = URL.createObjectURL(file)
    biosUrlRef.current = url
    setBios({ name: file.name, url })
    audio.play('select')
  }

  const backToSetup = () => {
    audio.play('back')
    setRom(null)
  }

  if (rom) {
    return (
      <div className="retro retro--playing">
        <iframe
          ref={frameRef}
          className="retro__frame"
          title={`${system.name} · ${rom.name}`}
          srcDoc={buildDocument(system.id, rom.url, rom.name, {
            biosUrl: bios?.url,
            touch: coarse,
            gameId: systemGameId(system.id),
          })}
          // Su PC la tastiera deve arrivare all'emulatore: senza focus l'input
          // verrebbe intercettato dalla navigazione spaziale dell'interfaccia.
          onLoad={() => {
            if (!coarse) frameRef.current?.focus()
          }}
          allow="gamepad; fullscreen; autoplay; clipboard-write"
        />

        {paused && <div className="retro__pause">In pausa</div>}

        <div className="retro__hud">
          <span className="retro__hud-name">
            {system.name} · {rom.name}
          </span>
          <span className="retro__hud-hint">
            {coarse
              ? 'Controller a schermo attivo'
              : 'Frecce = D-Pad · Z = A · X = B · A = X · S = Y · Invio = Start'}
          </span>
          <Focusable id="retro-change" className="btn" onActivate={backToSetup}>
            Cambia gioco
          </Focusable>
          {onExit && (
            <Focusable
              id="retro-exit"
              className="btn btn--primary"
              onActivate={() => {
                audio.play('close')
                onExit()
              }}
            >
              Esci
            </Focusable>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="retro retro--setup">
      <div className="retro__panel">
        <div className="retro__head">
          <span className="retro__badge" aria-hidden="true">
            <Icon name="gamepad" size={20} />
          </span>
          <div>
            <h2 className="retro__title">Retro Station</h2>
            <p className="retro__sub">
              {RETRO_SYSTEMS.length} sistemi · core libretro in WebAssembly (EmulatorJS)
            </p>
          </div>
        </div>

        <label className="retro__search">
          <Icon name="search" size={17} />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cerca un sistema (es. Mega Drive, PlayStation…)"
            aria-label="Cerca un sistema"
            spellCheck={false}
          />
          {query && (
            <button type="button" onClick={() => setQuery('')} aria-label="Cancella ricerca">
              <Icon name="close" size={15} />
            </button>
          )}
        </label>

        <div className="retro__groups">
          {grouped.length === 0 && (
            <p className="retro__drop-desc">Nessun sistema trovato per “{query}”.</p>
          )}
          {grouped.map(({ group, systems }) => (
            <div className="retro__group" key={group}>
              <div className="retro__group-title">{group}</div>
              <div className="retro__systems" role="listbox" aria-label={group}>
                {systems.map((s) => (
                  <Focusable
                    key={s.id}
                    id={`retro-sys-${s.id}`}
                    className={`retro-sys${s.id === systemId ? ' is-active' : ''}`}
                    onActivate={() => {
                      setSystemId(s.id)
                      audio.play('select')
                    }}
                    ariaLabel={s.name}
                  >
                    <span className="retro-sys__name">{s.name}</span>
                    <span className="retro-sys__hint">{s.hint}</span>
                  </Focusable>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div
          className="retro__drop"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const file = e.dataTransfer.files?.[0]
            if (file) loadRom(file)
          }}
        >
          <div className="retro__drop-title">Carica la tua ROM per {system.name}</div>
          <p className="retro__drop-desc">
            Trascina qui il file del gioco oppure selezionalo dal dispositivo ({system.accept}).
            I romset arcade e i formati compressi .zip vengono gestiti automaticamente.
          </p>

          <input
            ref={inputRef}
            type="file"
            accept={system.accept}
            className="retro__file"
            onChange={(e) => {
              const file = e.target.files?.[0]
              if (file) loadRom(file)
              e.currentTarget.value = ''
            }}
          />

          <Focusable
            id="retro-open"
            className="btn btn--primary"
            onActivate={() => {
              audio.play('select')
              inputRef.current?.click()
            }}
          >
            <Icon name="download" size={16} /> Scegli file ROM
          </Focusable>

          {system.requiresBios && (
            <div className="retro__bios">
              <p className="retro__drop-desc">
                {system.name} richiede un BIOS. Caricalo per avviare i giochi (file facoltativo qui, ma
                necessario al funzionamento): {bios ? <b>{bios.name}</b> : 'nessun BIOS caricato'}.
              </p>
              <input
                ref={biosRef}
                type="file"
                accept=".bin,.rom,.zip"
                className="retro__file"
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file) loadBios(file)
                  e.currentTarget.value = ''
                }}
              />
              <Focusable
                id="retro-bios"
                className="btn"
                onActivate={() => {
                  audio.play('select')
                  biosRef.current?.click()
                }}
              >
                <Icon name="download" size={16} /> Carica BIOS
              </Focusable>
            </div>
          )}
        </div>

        <div className="retro__keys">
          <div className="retro__keys-title">
            <Icon name="gamepad" size={15} /> Comandi predefiniti
          </div>
          {coarse ? (
            <p className="retro__keys-note">
              In partita compare un controller trasparente a schermo (D-Pad, A/B, Start/Select e i
              tasti del sistema scelto): nessuna configurazione necessaria.
            </p>
          ) : (
            <>
              <div className="retro__keys-list">
                {KEY_HINTS.map(([action, keys]) => (
                  <span className="retro__key" key={action}>
                    <b>{action}</b>
                    <i>{keys}</i>
                  </span>
                ))}
              </div>
              <p className="retro__keys-note">
                Tastiera già mappata per ogni emulatore: avvia il gioco e premi i tasti. Su N64 e
                PlayStation lo stick analogico sinistro è su F / G / T / H.
              </p>
            </>
          )}
        </div>

        <p className="retro__legal">
          Retro Station non include né distribuisce ROM o BIOS: carica solo i file dei giochi che possiedi e che la
          legge ti consente di usare. Metal Slug, Super Mario, Sonic e gli altri titoli citati restano marchi dei
          rispettivi proprietari.
        </p>
      </div>
    </div>
  )
}
