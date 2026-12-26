# PlayStation 5 · Web Experience

Una web app che ricrea l'esperienza dell'interfaccia PlayStation 5 direttamente nel browser:
sequenza di avvio, home con tile, libreria, store e profilo. Include una raccolta di
minigiochi giocabili e una **Retro Station** basata su [EmulatorJS](https://emulatorjs.org)
per i sistemi classici. Funziona con mouse, tastiera, **controller Bluetooth** e **touch**.

> Progetto dimostrativo e non affiliato a Sony. "PlayStation" e "PS5" sono marchi dei
> rispettivi proprietari e qui sono usati solo a scopo illustrativo.

## Funzionalità

- **Boot sequence** stile PS5 con wordmark animato e sblocco audio al primo tocco.
- **Home** con tile scorrevoli, sfondo dinamico in base al titolo selezionato e ripresa rapida.
- **Libreria** con filtri (tutti / recenti / preferiti), ordinamento, tempo di gioco e trofei reali.
- **Store** con catalogo **live** (API pubbliche CheapShark e FreeToGame) e schede di dettaglio.
- **Profilo** con statistiche derivate dall'uso reale (tempo, giochi avviati, trofei, preferiti).
- **Impostazioni** complete (account, schermo, audio, rete, sistema, pairing controller).
- **Retro Station**: emulazione di 30+ sistemi tramite core libretro/WASM caricati da CDN.
- **Giochi web-native**: 2048, Neon Serpent, AstroDrift, NeonPulse, SkyHopper, Void Invaders,
  Brick Blitz, Block Cascade, Pong Arena, Mind Match, Tris, Forza 4, Campo Minato, Simon.
- **Sfondo 3D** in Three.js che reagisce alla selezione e va in pausa durante i giochi.
- **Controlli**: mouse, tastiera, **Gamepad API** (pad fisici) e **comandi virtuali su touch**.
- **Responsive**: layout ottimizzato per desktop, tablet e smartphone (verticale e orizzontale).

## Stack

- [Vite](https://vite.dev) 5 · [React](https://react.dev) 18 · TypeScript 5
- [Three.js](https://threejs.org) per lo sfondo 3D · [Zustand](https://zustand-demo.pmnd.rs) per lo stato
- CSS scritto a mano (nessun framework) con design token e animazioni GPU-friendly
- [EmulatorJS](https://emulatorjs.org) per l'emulazione retro (caricato da CDN)

## Requisiti

- **Node.js 20+** e npm

## Avvio in locale

```bash
npm install
npm run dev
```

Il server di sviluppo si avvia su `http://localhost:5173` (esposto anche in rete locale).

## Build di produzione

```bash
npm run build     # esegue il type-check (tsc) e genera la cartella dist/
npm run preview   # anteprima locale della build
```

L'output di build è in `dist/`.

## Struttura del progetto

```
src/
  components/   Shell, Home, Libreria, Store, Profilo, Impostazioni, control center, comandi touch
  games/        Giochi web-native, Retro Station e registry dei titoli (registry.ts)
  lib/          Audio, catalogo dati live, gamepad, navigazione spaziale, utility
  state/        Stato globale (Zustand) con persistenza
  styles/       base.css, shell.css, views.css, games.css (inclusi i breakpoint responsive)
```

## Controller e touch

- **Gamepad**: accoppia il pad via Bluetooth dal sistema operativo, premi un tasto per
  attivarlo e usa *Impostazioni → Sistema → Rileva controller*.
- **Touch**: su smartphone e tablet compaiono automaticamente un **D-pad** e un **tasto
  azione** a schermo, oltre al pulsante menu per uscire dal gioco.

## Deploy su Netlify

Il repository include già [`netlify.toml`](netlify.toml) con comando di build, cartella di
pubblicazione e redirect SPA (`/* → /index.html`), quindi non serve configurare nulla a mano.

### Opzione A — Da GitHub (consigliata)

1. Collega il repository su Netlify: **Add new site → Import an existing project → GitHub**.
2. Seleziona il repository. Build command, publish directory e Node sono rilevati da `netlify.toml`.
3. Avvia il deploy: ogni push sul branch di produzione aggiorna automaticamente il sito.

### Opzione B — Da terminale (Netlify CLI)

```bash
npm i -g netlify-cli
netlify login
netlify init      # collega il sito esistente o ne crea uno nuovo
netlify deploy --prod
```

## Pubblicare su GitHub

```bash
git init
git add .
git commit -m "PlayStation 5 · Web Experience"
git branch -M main
git remote add origin https://github.com/<utente>/<repo>.git
git push -u origin main
```

## Note legali sulle ROM

Il progetto **non include né distribuisce ROM o BIOS protetti da copyright**. La Retro
Station carica i file che l'utente seleziona dal proprio dispositivo: usa solo contenuti
di cui possiedi i diritti o che sono di pubblico dominio / liberamente distribuibili.
