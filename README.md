<div align="center">

<img src="docs/banner.png" alt="PlayStation 5 · Web Experience — Alex Mirici, Web Developer" width="820">

**L'esperienza della console PlayStation 5, ricostruita nel browser.**
Boot sequence, home a tile, libreria, store live, profilo, impostazioni, minigiochi e una
**Retro Station** con oltre 30 sistemi emulati. Con mouse, tastiera, controller Bluetooth e touch.

[![License: MIT](https://img.shields.io/badge/License-MIT-3d9bff.svg?style=flat-square)](LICENSE)
[![Made with Vite](https://img.shields.io/badge/Vite-5-646CFF.svg?style=flat-square&logo=vite&logoColor=white)](https://vite.dev)
[![React 18](https://img.shields.io/badge/React-18-61DAFB.svg?style=flat-square&logo=react&logoColor=black)](https://react.dev)
[![Three.js](https://img.shields.io/badge/Three.js-0.169-000000.svg?style=flat-square&logo=three.js&logoColor=white)](https://threejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6.svg?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Node](https://img.shields.io/badge/Node-20+-339933.svg?style=flat-square&logo=node.js&logoColor=white)](https://nodejs.org)
[![Deploy: Netlify](https://img.shields.io/badge/Deploy-Netlify-00C7B7.svg?style=flat-square&logo=netlify&logoColor=white)](https://ps5retro.netlify.app/)

### ▶︎ [Apri la live demo — ps5retro.netlify.app](https://ps5retro.netlify.app/)

<sub>Progetto dimostrativo, non affiliato a Sony Interactive Entertainment. Vedi le <a href="#note-legali">note legali</a>.</sub>

</div>

---

## Indice

- [Panoramica](#panoramica)
- [Screenshot](#screenshot)
- [Funzionalità](#funzionalità)
- [Stack tecnologico](#stack-tecnologico)
- [Avvio in locale](#avvio-in-locale)
- [Controlli](#controlli)
- [Struttura del progetto](#struttura-del-progetto)
- [Deploy su Netlify](#deploy-su-netlify)
- [Note legali](#note-legali)
- [Licenza](#licenza)

---

## Panoramica

**PS5 Web Experience** è una single-page application che ricrea look & feel dell'interfaccia
PlayStation 5 — dalla sequenza di accensione al sistema di navigazione a tile — e la rende
davvero utilizzabile: si sfogliano giochi, si apre la libreria, si consulta uno store con dati
**reali** (nessun mock) e si avviano veri titoli giocabili, inclusi emulatori retro.

L'obiettivo non è un mockup, ma una piccola console *funzionante* nel browser:

- Un **boot** in stile Orbis con wordmark animato e sblocco audio al primo input.
- Una **navigazione spaziale** (frecce/WASD, gamepad o gesti) con indicatori di focus coerenti.
- Uno **sfondo 3D** in Three.js che si tinge del colore del titolo selezionato.
- Una **Retro Station** con core libretro in WebAssembly per oltre 30 sistemi classici.

## Screenshot

**Home** · tile scorrevoli, sfondo dinamico e pannello del titolo selezionato

<img src="docs/screenshots/02-home.png" alt="Home della PS5 Web Experience" width="100%">

<table>
<tr>
<td width="50%"><sub><b>Boot sequence</b></sub><img src="docs/screenshots/01-boot-sequence.png" alt="Boot sequence" width="100%"></td>
<td width="50%"><sub><b>Libreria</b></sub><img src="docs/screenshots/03-libreria.png" alt="Libreria con filtri e statistiche" width="100%"></td>
</tr>
<tr>
<td width="50%"><sub><b>Store — catalogo live</b></sub><img src="docs/screenshots/04-store.png" alt="Store con dati reali" width="100%"></td>
<td width="50%"><sub><b>Profilo</b></sub><img src="docs/screenshots/05-profilo.png" alt="Profilo con statistiche reali" width="100%"></td>
</tr>
<tr>
<td width="50%"><sub><b>Retro Station — 30+ sistemi</b></sub><img src="docs/screenshots/08-retro-station.png" alt="Retro Station con i sistemi emulati" width="100%"></td>
<td width="50%"><sub><b>Gioco in esecuzione</b></sub><img src="docs/screenshots/09-gioco-in-esecuzione.png" alt="Un gioco avviato dentro l'interfaccia" width="100%"></td>
</tr>
<tr>
<td width="50%"><sub><b>Impostazioni</b></sub><img src="docs/screenshots/06-impostazioni.png" alt="Impostazioni di sistema" width="100%"></td>
<td width="50%"><sub><b>Centro di controllo</b></sub><img src="docs/screenshots/07-centro-di-controllo.png" alt="Centro di controllo rapido" width="100%"></td>
</tr>
</table>

**Mobile & tablet** · interfaccia completamente responsive, con gamepad virtuale su touch

<table>
<tr>
<td width="25%"><img src="docs/screenshots/10-mobile-boot.png" alt="Boot su mobile" width="100%"></td>
<td width="25%"><img src="docs/screenshots/11-mobile-home.png" alt="Home su mobile" width="100%"></td>
<td width="25%"><img src="docs/screenshots/12-mobile-libreria.png" alt="Libreria su mobile" width="100%"></td>
<td width="25%"><img src="docs/screenshots/13-mobile-store.png" alt="Store su mobile" width="100%"></td>
</tr>
</table>

## Funzionalità

- **Boot sequence** in stile PS5 con wordmark animato a effetto *sheen* e sblocco dell'audio al primo tocco.
- **Home** con tile scorrevoli, sfondo dinamico legato al titolo selezionato e riga *Riprendi*.
- **Libreria** con filtri (tutti / recenti / preferiti), ordinamento, tempo di gioco e trofei reali.
- **Store** con catalogo **live** da API pubbliche ([CheapShark](https://www.cheapshark.com/api) e [FreeToGame](https://www.freetogame.com/api-doc)) e schede di dettaglio.
- **Profilo** con statistiche derivate dall'uso reale (tempo di gioco, titoli avviati, trofei, preferiti).
- **Impostazioni** complete: account, schermo, audio, rete, sistema e pairing del controller.
- **Retro Station**: emulazione di **32 sistemi** tramite core libretro/WASM (EmulatorJS). Supporta ROM *drag & drop*, BIOS per i sistemi che lo richiedono e controlli predefiniti per ogni emulatore.
- **Salvataggi persistenti**: dalla HUD in partita salvi e carichi la tua partita (stati e save file in IndexedDB), che resta disponibile anche dopo aver chiuso il browser.
- **Cache automatica delle ROM**: ogni ROM giocata viene conservata in locale (IndexedDB) dopo il primo avvio e riparte con un tocco dalla sezione *Già avviati*, senza ri-selezionare il file.
- **Turbo / velocità dialoghi**: il pulsante *Turbo* in partita attiva il fast-forward dell'emulatore (×3) per accelerare i dialoghi e le sequenze lente (utile su titoli come Pokémon).
- **15 titoli giocabili** web-native: Astro Drift, Neon Pulse, 2048, Neon Serpent, Brick Blitz, Block Cascade, Mind Match, Pong Arena, Sky Hopper, Void Invaders, Tris, Forza 4, Campo Minato, Sequenza — più la Retro Station.
- **Sfondo 3D** in Three.js che reagisce alla selezione e si spegne completamente durante i giochi per lasciare tutta la GPU all'emulatore.
- **Controlli adattivi**: mouse e tastiera su desktop, **Gamepad API** per pad fisici via Bluetooth, **gamepad virtuale trasparente** su touch.
- **Responsive**: layout ottimizzato per desktop, tablet e smartphone, in verticale e orizzontale.

## Stack tecnologico

| Ambito | Tecnologia |
| --- | --- |
| Build & dev server | [Vite](https://vite.dev) 5 |
| UI | [React](https://react.dev) 18 + TypeScript 5 |
| Stato globale | [Zustand](https://zustand-demo.pmnd.rs) (con persistenza `localStorage`) |
| Grafica 3D | [Three.js](https://threejs.org) (shader personalizzati per lo sfondo) |
| Emulazione | [EmulatorJS](https://emulatorjs.org) / libretro in WebAssembly (da CDN) |
| Stile | CSS scritto a mano con design token, animazioni GPU-friendly e breakpoint responsive |

## Avvio in locale

Vuoi provarla subito senza installare nulla? La versione online è già pronta su
**[ps5retro.netlify.app](https://ps5retro.netlify.app/)**.

Per lavorare al codice, invece, servono **Node.js 20+** e npm.

```bash
# 1. Clona il repository
git clone https://github.com/jeaders/PS5-Retro-Gaming.git
cd PS5-Retro-Gaming

# 2. Installa le dipendenze
npm install

# 3. Avvia il server di sviluppo
npm run dev
```

L'app è disponibile su `http://localhost:5173` (esposta anche in rete locale per provarla da smartphone o tablet).

**Build di produzione:**

```bash
npm run build     # type-check (tsc) + bundle → dist/
npm run preview   # anteprima locale della build
```

## Controlli

| Azione | Tastiera | Gamepad | Touch |
| --- | --- | --- | --- |
| Naviga | Frecce / WASD | D-pad / stick | Swipe / tap |
| Conferma | `Invio` | ✕ | Tap |
| Indietro | `Esc` / `Backspace` | ○ | Pulsante *Indietro* |
| Centro di controllo | `Tab` | △ | Icona in alto a destra |

- **Gamepad Bluetooth**: accoppia il pad dal sistema operativo, premi un tasto per attivarlo e verificalo in *Impostazioni → Sistema → Rileva controller*.
- **Touch**: su smartphone e tablet compaiono automaticamente i comandi virtuali; durante l'emulazione diventa disponibile un **gamepad trasparente** reattivo.

## Struttura del progetto

```
src/
  components/   Shell, Home, Libreria, Store, Profilo, Impostazioni, Control Center, comandi touch
  games/        Titoli web-native, Retro Station e registry centrale (registry.ts, systems.ts)
  lib/          Audio, catalogo dati live, gamepad, navigazione spaziale, utility
  state/        Stato globale (Zustand) con persistenza
  styles/       base.css, shell.css, views.css, games.css (inclusi i breakpoint responsive)
docs/           Banner e screenshot usati in questo README
```

## Deploy su Netlify

Il sito live è **[ps5retro.netlify.app](https://ps5retro.netlify.app/)**. Il repository include già
[`netlify.toml`](netlify.toml) con comando di build, cartella di pubblicazione e redirect SPA
(`/* → /index.html`): non serve configurare nulla a mano.

### Deploy automatico (già configurato)

Ogni push sul branch `main` aggiorna il sito **da solo**, senza passaggi manuali, tramite il
workflow [`.github/workflows/netlify-deploy.yml`](.github/workflows/netlify-deploy.yml). Per attivarlo
servono una sola volta due secret del repository (*Settings → Secrets and variables → Actions*):

| Secret | Dove si trova |
| --- | --- |
| `NETLIFY_AUTH_TOKEN` | Netlify → *User settings → Applications → Personal access tokens* |
| `NETLIFY_SITE_ID` | Netlify → sito `ps5retro` → *Site configuration → Site information → Site ID* |

Da quel momento `git push` pubblica la nuova versione. In alternativa, il deploy può essere gestito
direttamente da Netlify collegando la repository GitHub (*Add new site → Import an existing project*):
anche in questo caso ogni push in produzione ricostruisce il sito.

### Deploy manuale (facoltativo)

La Netlify CLI è già tra le dipendenze di sviluppo del progetto:

```bash
npm install            # installa anche la Netlify CLI (netlify-cli)
npx netlify login      # autenticazione
npm run deploy         # netlify deploy --prod (usa netlify.toml)
```

Per provare il sito esattamente come in produzione è disponibile anche `npm run netlify:dev`
(ambiente Netlify + server Vite locale).

## Note legali

- Il progetto è **dimostrativo** e **non è affiliato, approvato o sponsorizzato da Sony Interactive Entertainment**.
  "PlayStation", "PS5" e i relativi simboli sono marchi dei rispettivi proprietari e sono qui citati a scopo illustrativo.
- Il repository **non include né distribuisce ROM o BIOS protetti da copyright**. La Retro Station
  carica esclusivamente i file selezionati dall'utente dal proprio dispositivo: usa solo contenuti
  di cui possiedi i diritti o che sono di pubblico dominio / liberamente distribuibili.
- Le copertine dei titoli web-native sono generate proceduralmente e non riproducono artwork protetti.

## Licenza

Rilasciato sotto licenza **MIT** — vedi il file [LICENSE](LICENSE).

---

<div align="center">

**Realizzato da Alex Mirici — Web Developer**

<a href="https://github.com/jeaders">github.com/jeaders</a>

<sub>© 2026 Alex Mirici. Distribuito con licenza MIT.</sub>

</div>
