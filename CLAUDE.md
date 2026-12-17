# Next Ride — note di progetto

App Even Hub per Even Realities G2, categoria **Transit** della challenge "Create with Even Hub — Daily Utility"
(scadenza pubblicazione 20/12/2026). Prossime partenze dalla fermata dove sei / più vicina / preferite, tragitto
casa↔lavoro, ritardi e avvisi, conto alla rovescia **LEAVE IN / ESCI TRA** che conta il tratto a piedi.

- `package_id` **com.yessey.nextride**, nome store **Next Ride**, repo privato `bruco1987/nextride`.
- SDK `@evenrealities/even_hub_sdk` 0.0.16 (ultima su npm al 17/12/2026), base dal template ufficiale `minimal`.
- Lingue: en + it (dalla lingua del telefono, `getDeviceInfo().locale` con ripiego `navigator.language`); ore e
  distanze nel formato locale (piedi/miglia solo en-US).
- Permessi: `network` (whitelist https://api.transitous.org), `location` (facoltativa, `bridge.getAppLocation`).

## Fonte dati: Transitous (MOTIS 2)

- `https://api.transitous.org/api/v1`: `stoptimes` (partenze, `realTime`, ritardi, `place.alerts`), `map/stops`
  (fermate vicine in un riquadro), `geocode?type=STOP` (ricerca). CORS aperto (`*`): **nessun backend/proxy**.
- Regole d'uso (https://transitous.org/api/): progetto **open source e non commerciale**, leggero, attribuzione visibile
  (link a transitous.org/sources, fatto nella pagina del telefono e "Transitous" sulla lente), User-Agent o Referer.
  Dal browser non si può mettere lo User-Agent: si manda il Referer (`referrerPolicy: 'unsafe-url'`).
  **Il repo è privato: per rispettare la regola "Publish your code" serve renderlo pubblico (c'è già LICENSE MIT).
  Decisione del Direttore, segnalata il 17/12/2026.**
- Carico: 1 richiesta `stoptimes` al minuto per la fermata sulla lente (+1 per precaricare la successiva), tocco =
  aggiorna al massimo ogni 10 s, posizione ogni 3 minuti (map/stops solo se ti sposti di >120 m). Niente `/plan`.

## Struttura

- `src/transit.ts`: chiamate e parsing (dedup, nomi in maiuscolo/minuscolo sistemati, avvisi solo se in vigore).
- `src/logic.ts`: ordine delle fermate (preferita entro 400 m → prima; altrimenti la più vicina; poi casa al mattino /
  lavoro al pomeriggio), LEAVE IN, filtri linea/direzione, freschezza (live / orario / vecchio / offline).
- `src/ride.ts`: cervello comune occhiali/anteprima: cache in `setLocalStorage` (ultime partenze per 12 fermate),
  timer (ridisegno 15 s, dati 60 s), errori di rete → resta la cache con "! offline · hh:mm".
- `src/lensview.ts` + `src/art.ts` + `src/screen.ts`: lente 576×288 con 5 contenitori (barra, disegno 168×136 con
  mezzo + numero grande, elenco 6 partenze, riga "esci", barra comandi/avviso + pagina n/N).
- `src/glasses.ts`: pagina con tempo massimo e 3 tentativi, niente invii prima che la pagina esista, ricostruita al
  ricollegamento. Gesti: scorri = fermata, tocco = aggiorna, doppio tocco = `shutDownPageContainer(1)`.
- `src/main.ts`: pagina del telefono (fermate, ricerca, vicino a te, ruolo casa/lavoro, minuti a piedi, filtri,
  posizione, lingua, fonte/copertura/privacy) + anteprima della lente.
- **Demo** `?demo=paris` (solo dev, `public/demo/` tolto dal pacchetto): risposte reali registrate con
  `node scripts/record-demo.ts paris <lat> <lon> '<favorites>'`; `&t=-6` sposta l'orologio di -6 min,
  `&offline` simula la rete caduta con cache, `&lang=it|en`.

## Comandi

- Node: `export PATH=$HOME/.local/share/hypernova/node/v24.22.2/bin:$HOME/.local/bin:$PATH`
- `npm test` (28 test: parsing su risposte vere di Milano/Berlino/Parigi, ordine fermate, LEAVE IN, offline, carico
  sull'API, ogni vista della lente misurata con pretext e solo glifi del font), `npm run pack` → `nextride.ehpk`.
- Dev: `npx vite --host 127.0.0.1 --port 5241`; schermate lente: `flock -o /tmp/claude-1000/g2-sim.lock -c
  'scripts/sim-shots.sh <out> "demo=paris&lang=en&t=-6" down down'` (simulatore ufficiale, porta automazione 9911).
- Pagina telefono headless: `node ~/tools/screenshot/nextride.mjs <out> "demo=paris&lang=en"` (usa /usr/bin/google-chrome).

## Stato

- 17/12/2026: **0.1.0 creata e in beta** (`evenhub create`, tester yessey.it@gmail.com **Invited**: il Direttore deve
  accettare l'email di Even). Materiali store in `store/` (README con testi, schermate EN/IT trasparenti, icona, privacy).
- **NON inviata in revisione** e non iscritta alla challenge: lo fa Carlo dal portale (Add to submission, track Transit).

## Da verificare sugli occhiali veri

- Che `getAppLocation` funzioni nella WebView dell'app Even (permesso location) e quanto ci mette.
- Leggibilità delle 6 righe e del disegno; tempo di apertura (cache subito, dati in <2 s con rete buona).
