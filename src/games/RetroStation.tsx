import { useEffect, useMemo, useRef, useState } from 'react'
import { Focusable } from '../components/Focusable'
import { Icon } from '../components/Icons'
import { useSystem } from '../state/useSystem'
import { audio } from '../lib/audio'
import { useCoarsePointer } from '../lib/useDevice'
import { RETRO_GROUPS, RETRO_SYSTEMS, getRetroSystem } from './systems'
import { deleteRom, getRom, listRoms, putRom, saveRom, type CachedRom } from '../lib/romStore'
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
  window.EJS_defaultOptions = {
    'save-state-location': 'browser',
    'save-save-interval': '30',
    'ff-ratio': '3',
    ${touch ? "'virtual-gamepad': 'enabled'," : ''}
  };
  window.EJS_disableCue = true;
  window.EJS_startOnLoaded = true;
  window.EJS_color = '#2b8ff0';
  window.EJS_backgroundColor = '#05070d';
  window.EJS_volume = 0.7;
</script>
<script>
  // Ponte con l'interfaccia: salvataggi, velocità dei dialoghi (turbo) e stato
  // del menu. EmulatorJS conserva gli stati in IndexedDB, quindi restano tra le
  // sessioni; il menu aperto viene comunicato per non coprirlo con i comandi.
  (function () {
    function emu() { return window.EJS_emulator || null; }
    function stateKey() {
      var e = emu();
      try { return e && e.getBaseFileName ? e.getBaseFileName(true) + '.state' : null; }
      catch (_) { return null; }
    }
    function reply(type, extra) {
      var msg = extra || {};
      msg.type = type;
      parent.postMessage(msg, '*');
    }
    window.addEventListener('message', function (ev) {
      var data = ev.data;
      if (!data || typeof data !== 'object' || typeof data.type !== 'string') return;
      var e = emu();
      if (!e) { reply('retro:error'); return; }
      try {
        if (data.type === 'retro:turbo') {
          if (!e.gameManager) { reply('retro:error'); return; }
          // Attiva/disattiva il "fast forward": accelera i dialoghi nei giochi lenti.
          if (typeof e.changeSettingOption === 'function') {
            e.changeSettingOption('fastForward', data.on ? 'enabled' : 'disabled');
          } else {
            e.isFastForward = !!data.on;
            e.gameManager.toggleFastForward(data.on ? 1 : 0);
          }
          reply('retro:turbo', { on: !!data.on });
        } else if (data.type === 'retro:save') {
          if (!e.gameManager || !e.storage) { reply('retro:error'); return; }
          var state = e.gameManager.getState();
          try { e.gameManager.saveSaveFiles(); } catch (_) {}
          e.storage.states.put(stateKey(), state).then(function () { reply('retro:saved'); });
        } else if (data.type === 'retro:load') {
          if (!e.gameManager || !e.storage) { reply('retro:error'); return; }
          e.storage.states.get(stateKey()).then(function (s) {
            if (s) { e.gameManager.loadState(s); reply('retro:loaded'); }
            else { reply('retro:empty'); }
          });
        } else if (data.type === 'retro:stateInfo') {
          if (!e.storage) { reply('retro:error'); return; }
          e.storage.states.get(stateKey()).then(function (s) {
            reply('retro:stateInfo', { exists: !!s });
          });
        }
      } catch (_) { reply('retro:error'); }
    });
    // Avvisa l'interfaccia quando si apre il menu dell'emulatore: i comandi
    // esterni si nascondono così da non coprire le opzioni del menu.
    var lastMenu = null;
    setInterval(function () {
      var e = emu();
      if (!e) return;
      var open = false;
      try {
        open = !!e.settingsMenuOpen || (typeof e.isPopupOpen === 'function' && e.isPopupOpen());
      } catch (_) {}
      if (open !== lastMenu) { lastMenu = open; reply('retro:menu', { open: open }); }
    }, 140);
    // Appena il gioco parte comunica all'interfaccia se esiste già un salvataggio.
    window.EJS_onGameStart = function () {
      var e = emu();
      if (!e || !e.storage) return;
      e.storage.states.get(stateKey()).then(function (s) {
        reply('retro:stateInfo', { exists: !!s });
      });
    };
  })();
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

  /** ROM già avviate, conservate nel browser per riaprirle senza ri-selezionarle. */
  const [cached, setCached] = useState<CachedRom[]>([])
  /** Indica se per il gioco in corso esiste un salvataggio nel browser. */
  const [hasSave, setHasSave] = useState(false)
  /** Velocità dialoghi (fast forward) attiva nell'emulatore. */
  const [turbo, setTurbo] = useState(false)
  /** Vero quando è aperto il menu dell'emulatore: i comandi esterni si nascondono. */
  const [menuOpen, setMenuOpen] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const toastTimer = useRef<number | null>(null)
  /** Callback risolta quando l'iframe conferma il salvataggio. */
  const pendingSave = useRef<(() => void) | null>(null)

  const system = getRetroSystem(systemId) ?? RETRO_SYSTEMS[0]

  // Rilascia gli URL dei blob (ROM/BIOS) quando cambiano o allo smontaggio.
  useEffect(
    () => () => {
      if (urlRef.current) URL.revokeObjectURL(urlRef.current)
      if (biosUrlRef.current) URL.revokeObjectURL(biosUrlRef.current)
    },
    [],
  )

  const refreshCache = () => {
    void listRoms().then(setCached)
  }

  useEffect(() => {
    refreshCache()
  }, [])

  const showToast = (text: string) => {
    setToast(text)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => setToast(null), 1800)
  }

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      const data = e.data as
        | { type?: string; exists?: boolean; open?: boolean; on?: boolean }
        | null
      if (!data || typeof data.type !== 'string') return
      switch (data.type) {
        case 'retro:saved':
          pendingSave.current?.()
          pendingSave.current = null
          showToast('Partita salvata')
          setHasSave(true)
          break
        case 'retro:error':
          pendingSave.current?.()
          pendingSave.current = null
          break
        case 'retro:loaded':
          showToast('Partita caricata')
          break
        case 'retro:empty':
          showToast('Nessun salvataggio trovato')
          break
        case 'retro:stateInfo':
          setHasSave(!!data.exists)
          break
        case 'retro:menu':
          setMenuOpen(!!data.open)
          break
        case 'retro:turbo':
          setTurbo(!!data.on)
          break
      }
    }
    window.addEventListener('message', onMessage)
    return () => {
      window.removeEventListener('message', onMessage)
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const postToFrame = (message: Record<string, unknown>) => {
    frameRef.current?.contentWindow?.postMessage(message, '*')
  }

  /** Chiede all'emulatore di salvare e attende la conferma (o un breve timeout). */
  const saveGame = () =>
    new Promise<void>((resolve) => {
      const win = frameRef.current?.contentWindow
      if (!win) {
        resolve()
        return
      }
      let settled = false
      const finish = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        resolve()
      }
      const timer = window.setTimeout(finish, 700)
      pendingSave.current = finish
      win.postMessage({ type: 'retro:save' }, '*')
    })

  /** Accende o spegne la velocità dialoghi (fast forward) dell'emulatore. */
  const toggleTurbo = () => {
    const next = !turbo
    setTurbo(next)
    postToFrame({ type: 'retro:turbo', on: next })
  }

  const startRom = (name: string, blob: Blob) => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current)
    const url = URL.createObjectURL(blob)
    urlRef.current = url
    setHasSave(false)
    setTurbo(false)
    setMenuOpen(false)
    setRom({ name, url })
    if (!trophyRef.current) {
      trophyRef.current = true
      onTrophy()
    }
    audio.play('open')
  }

  /** Avvia una ROM scelta dall'utente e la copia nella cache locale. */
  const loadRom = (file: File) => {
    startRom(file.name, file)
    void saveRom(systemId, file)
      .then((record) => {
        if (record) refreshCache()
      })
      .catch(() => {
        /* Cache non disponibile (spazio o IndexedDB): la partita funziona comunque. */
      })
  }

  /** Riapre una ROM già in cache, aggiornandone la data d'uso. */
  const launchCached = async (entry: CachedRom) => {
    const record = (await getRom(entry.id)) ?? entry
    startRom(record.name, record.blob)
    void putRom({ ...record, updatedAt: Date.now() }).then(refreshCache)
  }

  const removeCached = async (entry: CachedRom) => {
    await deleteRom(entry.id)
    refreshCache()
    audio.play('back')
    showToast('Gioco rimosso dalla memoria')
  }

  const loadBios = (file: File) => {
    if (biosUrlRef.current) URL.revokeObjectURL(biosUrlRef.current)
    const url = URL.createObjectURL(file)
    biosUrlRef.current = url
    setBios({ name: file.name, url })
    audio.play('select')
  }

  const backToSetup = async () => {
    await saveGame()
    audio.play('back')
    setRom(null)
  }

  const systemCached = cached.filter((r) => r.systemId === systemId)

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

        <div className={`retro__hud${menuOpen || paused ? ' is-hidden' : ''}`}>
          <span className="retro__hud-name">
            {system.name} · {rom.name}
          </span>
          <span className="retro__hud-hint">
            {coarse
              ? 'Controller a schermo attivo'
              : 'Frecce = D-Pad · Z = A · X = B · A = X · S = Y · Invio = Start'}
          </span>
          <Focusable
            id="retro-turbo"
            className={`btn${turbo ? ' btn--primary' : ''}`}
            onActivate={() => {
              audio.play('toggle')
              toggleTurbo()
            }}
          >
            <Icon name="fastForward" size={16} /> {turbo ? 'Turbo ×3' : 'Turbo'}
          </Focusable>
          <Focusable
            id="retro-save"
            className="btn"
            onActivate={() => {
              audio.play('select')
              void saveGame()
            }}
          >
            <Icon name="save" size={16} /> Salva
          </Focusable>
          <Focusable
            id="retro-load"
            className="btn"
            onActivate={() => {
              audio.play('select')
              postToFrame({ type: 'retro:load' })
            }}
          >
            <Icon name="download" size={16} /> Carica
            {hasSave && <span className="retro__hud-dot" aria-hidden="true" />}
          </Focusable>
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

        {toast && <div className="retro__toast">{toast}</div>}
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

        {systemCached.length > 0 && (
          <div className="retro__cached">
            <div className="retro__cached-title">
              <Icon name="clock" size={15} /> Già avviati · {system.name}
            </div>
            <div className="retro__cached-list">
              {systemCached.map((entry) => (
                <div className="retro__cached-row" key={entry.id}>
                  <Focusable
                    id={`retro-cached-${entry.id}`}
                    className="retro__cached-open"
                    onActivate={() => {
                      audio.play('open')
                      void launchCached(entry)
                    }}
                  >
                    <Icon name="play" size={15} />
                    <span className="retro__cached-name">{entry.name}</span>
                  </Focusable>
                  <Focusable
                    id={`retro-cached-del-${entry.id}`}
                    className="retro__cached-del"
                    onActivate={() => void removeCached(entry)}
                    ariaLabel={`Rimuovi ${entry.name} dalla memoria`}
                  >
                    <Icon name="close" size={15} />
                  </Focusable>
                </div>
              ))}
            </div>
            <p className="retro__cached-note">
              Le ROM restano salvate nel browser dopo il primo avvio: ripartono subito, senza
              ri-selezionare il file.
            </p>
          </div>
        )}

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

      {toast && <div className="retro__toast">{toast}</div>}
    </div>
  )
}
