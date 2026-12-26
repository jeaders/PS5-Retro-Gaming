import { useEffect, useMemo, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import { Icon } from '../components/Icons'
import { useSystem } from '../state/useSystem'
import { audio } from '../lib/audio'
import { RETRO_GROUPS, RETRO_SYSTEMS, getRetroSystem } from './systems'
import type { GameProps } from './types'

/**
 * Retro Station — emulatore retro reale dentro la PS5.
 *
 * Usa EmulatorJS: i core libretro compilati in WebAssembly, caricati da CDN
 * ufficiale e fatti girare dentro un iframe isolato. Non include né distribuisce
 * ROM o BIOS: l'utente carica dal proprio dispositivo i file che possiede.
 */

/** Documento autonomo per l'iframe: avvia EmulatorJS con core, ROM e BIOS scelti. */
function buildDocument(core: string, romUrl: string, name: string, biosUrl?: string | null): string {
  const safe = (value: string) => JSON.stringify(value).replace(/</g, '\\u003c')
  return `<!doctype html>
<html lang="it">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<style>
  html, body { margin: 0; height: 100%; background: #05070d; overflow: hidden; }
  #game { width: 100%; height: 100%; }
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
  ${biosUrl ? `window.EJS_biosUrl = ${safe(biosUrl)};` : ''}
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
  const [systemId, setSystemId] = useState(() =>
    getRetroSystem(preselected) ? (preselected as string) : 'nes',
  )
  const [rom, setRom] = useState<{ name: string; url: string } | null>(null)
  const [bios, setBios] = useState<{ name: string; url: string } | null>(null)
  const [query, setQuery] = useState('')

  const inputRef = useRef<HTMLInputElement>(null)
  const biosRef = useRef<HTMLInputElement>(null)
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
          className="retro__frame"
          title={`${system.name} · ${rom.name}`}
          srcDoc={buildDocument(system.id, rom.url, rom.name, bios?.url)}
          allow="gamepad; fullscreen; autoplay; clipboard-write"
        />

        {paused && <div className="retro__pause">In pausa</div>}

        <div className="retro__hud">
          <span className="retro__hud-name">
            {system.name} · {rom.name}
          </span>
          <span className="retro__hud-hint">Clicca dentro il riquadro per giocare</span>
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

        <p className="retro__legal">
          Retro Station non include né distribuisce ROM o BIOS: carica solo i file dei giochi che possiedi e che la
          legge ti consente di usare. Metal Slug, Super Mario, Sonic e gli altri titoli citati restano marchi dei
          rispettivi proprietari.
        </p>
      </div>
    </div>
  )
}
