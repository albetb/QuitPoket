# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

QuitPoket: PWA in italiano per contare le sigarette, che diventa una collezione di carte (le 111 sostanze FDA del fumo):
meno fumi, più pacchetti ricevi. Tutte le decisioni di gioco e di prodotto sono in [docs/decisioni.md](docs/decisioni.md):
leggile prima di cambiare regole, testi o interfaccia. Le regole del foglio delle sostanze sono nel [README](README.md).

## Comandi

```sh
npm run serve                                  # http://localhost:8080 (i moduli ES non funzionano da file://)
npm test                                       # node --test: motore timer, carte, catalogo, pull rate
node --test --test-name-pattern="welcome"      # un solo test (per nome)
npm run cards                                  # rigenera data/sostanze.json da data/sostanze.tsv
npm run molecole                               # riscarica data/molecole.json da PubChem (rete)
npm run i18n                                   # conta il testo da tradurre e controlla le traduzioni
```

Nessuna build, nessuna dipendenza: HTML, CSS e moduli ES serviti così come sono (GitHub Pages da `main`, cartella `/`).
`package.json` esiste solo per `"type": "module"` e gli script.

## Architettura

**Flusso dei dati.** `store.js` tiene lo stato (`smokes`, `free`, `cfg`, `game`, `setup`) e lo salva in localStorage
(chiave `sig-tracker-v1`, storica: non cambiarla). Ogni modifica passa da `actions.js`: `change()` riallinea il timer
(`sync` → `tick`), applica la modifica, salva con `commit()`, che chiama i listener `onChange` → `renderAll()` in
`main.js`, che ridisegna tutte le viste. Le viste (`js/ui/*`) leggono `state` e non lo modificano direttamente.

**Il motore del timer (`packs.js`) è puro** e testato in Node: lavora su un oggetto `game` e un `ctx`
(`charge(dayKey, now)`, `media`). Non ricalcola la storia: tiene in `game.charged` cosa è già stato addebitato a ogni
giorno e a ogni `tick` addebita o rimborsa solo la differenza (`reconcile`). È questo che garantisce che le penalità
valgano dal momento della registrazione e che i pacchetti ottenuti non si perdano. `tick` avanza giorno per giorno
(ogni giorno è addebitato com'era alla sua mezzanotte). `stats.js` fornisce `dayCharge`/`dayVal` (un giorno non
registrato vale zero; prima di "Conta a partire dal" è fuori dal conteggio).
**Premio della domenica (`weekly.js`, puro)**: la media (`cfg.base`) si sceglie solo al primo avvio e poi cambia
solo con la scelta della domenica; i premi vanno in `game.extra`, pacchetti extra fuori dal limite di 4.
**Feste (`holidays.js`, puro)**: a Natale, Pasqua, Ferragosto e Halloween un popup regala pacchetti extra
(`game.holiday` = l'ultima festa presa); in `main.js` il popup della festa viene prima di quello della domenica.

**Il gioco esiste solo dopo il primo salvataggio delle impostazioni** (`state.setup.done`); prima `state.game` è
`null` e le viste devono gestirlo. Se cambi la struttura di `game` in modo incompatibile, alza `GAME_VERSION`:
un gioco di versione diversa viene ricreato da zero.

**Catalogo delle carte.** `data/sostanze.tsv` è la fonte (modificabile in Excel/Sheets); `tools/build-cards.mjs`
calcola i livelli 0–6, le stime e le rarità per classifica con quote fisse e scrive `data/sostanze.json`, che l'app
carica a runtime. Non modificare il JSON a mano. I test verificano quote e coerenza del catalogo.
`fonti/` contiene gli elenchi ufficiali IARC e CLP usati per verificare il foglio (incrocio per numero CAS).
Le molecole: `tools/fetch-molecules.mjs` scarica da PubChem le coordinate 2D (per CAS, accettando solo il composto con
la formula del foglio) in `data/molecole.json`; `build-cards` le copia nel campo `mol` di ogni carta e
`js/ui/molecule.js` le disegna come formula di struttura.

**Carte e pacchetti (`cards.js`)**: pull rate per posizione (`SLOTS`), polvere, creazione. La carta Leggendaria
garantita del benvenuto è decisa in `actions.openPack`, insieme a quella dopo 100 pacchetti senza
Leggendarie (`game.dry`, `pityDue`/`countDry`).

## Trappole

- **Si ridisegna tutto ogni 30 s** (`setInterval(update)`) e a ogni salvataggio. Lo stato temporaneo dell'interfaccia
  va protetto: il carosello del dettaglio della collezione (`album.js`: la traccia si costruisce solo all'apertura, con le carte disegnate solo vicino a quella corrente, `NEAR`; poi si ridisegna solo la carta la cui firma è cambiata, conservando il lato girato e lo scroll) e la sequenza
  di apertura (`packs.js`: con `res` impostato `render()` non tocca lo stage, anche durante il salvataggio dentro
  `openPack`). Una nuova vista con stato temporaneo deve fare lo stesso.
- **Il costo delle carte è nello stile e nell'impaginazione, non nel JS**: 111 carte impaginate insieme rallentano
  ogni apertura di un popup. La griglia della collezione si costruisce solo con la tab visibile (`route()` la
  ridisegna quando la apri), si riscrive solo se l'HTML è cambiato, e le carte fuori
  dallo schermo saltano il lavoro (`content-visibility:auto`, per questo l'ombra sta sulla `.tcard` stessa).
- **Animazioni CSS a classe** (es. `.pk-pen.go`): togli la classe a fine animazione, altrimenti riparte quando la
  tab torna visibile.
- **La tab Pacchetti non deve mai scorrere**: `body.lock` (impostato in `route()`), altezze in `dvh`, lo stage si
  adatta (`flex:1; min-height:0`). Su telefono `100vh` è più alto dello schermo visibile: usa `dvh`.
- **Service worker (`sw.js`)**: a ogni modifica di file dell'app cambia il nome di `CACHE` (`quitpoket-vN`),
  e aggiungi i file nuovi alla lista `APP`, altrimenti i telefoni restano sulla versione vecchia o perdono l'offline.
  Un modulo JS nuovo va anche nei `<link rel="modulepreload">` di `index.html`, che caricano tutti i moduli insieme
  invece che un livello di import alla volta.
- **Niente testi nel codice**: ogni testo visibile (anche aria-label, title, placeholder) va in `locales/it.js` e si
  usa con `t('chiave', { valori })` da `js/i18n.js`, o con `data-i18n*` in `index.html`. Plurali come
  `{ one, other }`, numeri e date con `lang`/`fmtDate`, non con `'it-IT'`. Non chiamare `t` una variabile locale in
  un modulo che importa `t`. `npm test` fallisce se il codice usa una chiave che non esiste.
- I testi dell'app sono in italiano; il debito del timer non va mai mostrato all'utente (vedi decisioni).

## Verifica dell'interfaccia

I test Node coprono solo la logica. Per l'interfaccia serve un browser: Chrome headless pilotato via DevTools Protocol
su `npm run serve`, viewport da telefono (390×844, e 320×568 per i casi stretti). In Chrome headless le animazioni CSS
non avanzano: verifica le classi o gli stati, non `animationend`.
