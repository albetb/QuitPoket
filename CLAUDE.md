# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

QuitPoket: PWA in italiano per contare le sigarette, che diventa una collezione di carte (le 111 sostanze FDA del fumo):
meno fumi, più pacchetti ricevi. Tutte le decisioni di gioco e di prodotto sono in [docs/decisioni.md](docs/decisioni.md):
leggile prima di cambiare regole, testi o interfaccia. Le regole del foglio delle sostanze sono nel [README](README.md).
Tutte le animazioni, cosa ricontrollare e quelle da fare: [docs/animazioni.md](docs/animazioni.md).

## Comandi

Gli script sono in `package.json`. Da sapere: l'app va servita (`npm run serve`, porta 8080), perché i moduli ES
non funzionano da `file://`; un solo test con `node --test --test-name-pattern="welcome"`.
Nessuna build, nessuna dipendenza: HTML, CSS e moduli ES serviti così come sono (GitHub Pages da `main`, cartella `/`).

## Architettura

**Flusso dei dati.** `store.js` tiene lo stato (`smokes`, `free`, `cfg`, `game`, `setup`) e lo salva in localStorage
(chiave `sig-tracker-v1`, storica: non cambiarla). Ogni modifica passa da `actions.js`: `change()` riallinea il timer
(`sync` → `tick`), applica la modifica, salva con `commit()`, che chiama i listener `onChange` → `renderAll()` in
`main.js`, che ridisegna tutte le viste. Le viste (`js/ui/*`) leggono `state` e non lo modificano direttamente.

**I numeri del gioco stanno in `js/appsettings.js`** (timer, benvenuto, pull rate, polvere, premi della domenica e
delle feste, impostazioni predefinite): si cambiano lì, non nei moduli, e la regola va aggiornata anche in
`docs/decisioni.md`. Le costanti tecniche (chiavi di localStorage, `GAME_VERSION`, `CACHE`) restano nei loro file.

**Il motore del timer (`packs.js`) è puro** e testato in Node: lavora su un oggetto `game` e un `ctx`
(`charge(dayKey, now)`, `media`). Non ricalcola la storia: tiene in `game.charged` cosa è già stato addebitato a ogni sigaretta di ogni
giorno e a ogni `tick` addebita o rimborsa solo la differenza (`reconcile`). È questo che garantisce che le penalità
valgano dal momento della registrazione e che i pacchetti ottenuti non si perdano. `tick` avanza giorno per giorno
(ogni giorno è addebitato com'era alla sua mezzanotte). `stats.js` fornisce `dayCharge`/`dayVal` (un giorno non
registrato vale zero; prima di "Conta a partire dal" è fuori dal conteggio).
**Premio della domenica (`weekly.js`, puro)**: la media (`cfg.base`) si sceglie solo al primo avvio e poi cambia
solo con la scelta della domenica; i premi vanno in `game.extra`, pacchetti extra fuori dal limite di 4.
**Feste (`holidays.js`, puro)**: a Natale, Pasqua, Ferragosto e Halloween un popup regala pacchetti extra
(`game.holiday` = l'ultima festa presa); in `main.js` il popup della festa viene prima di quello della domenica.
**Eventi speciali (`events.js`, puro)**: la lista è `EVENTS` in `appsettings.js` (giorni, premi, condizione `need`
in `NEEDS`), i presi in `game.events`; i tipi di premio sono in `GIVE` (un tipo nuovo va lì e in `ART` di
`ui/event.js`). Il popup viene dopo festa e domenica, e solo con `setup.packsIntro`.

**Il gioco esiste solo dopo il primo salvataggio delle impostazioni** (`state.setup.done`); prima `state.game` è
`null` e le viste devono gestirlo. Se cambi la struttura di `game` in modo incompatibile, alza `GAME_VERSION`:
un gioco di versione diversa viene ricreato da zero.

**Catalogo delle carte**: `data/sostanze.tsv` → `npm run cards` → `data/sostanze.json`, caricato a runtime
(dettagli in `.claude/rules/catalogo.md`).

**Carte e pacchetti (`cards.js`)**: pull rate per posizione (`SLOTS`), polvere, creazione. La carta Leggendaria
garantita del benvenuto è decisa in `actions.openPack`, insieme a quella dopo 100 pacchetti senza
Leggendarie (`game.dry`, `pityDue`/`countDry`).
La carta da girare (in un pacchetto e nella creazione con la polvere) è una sola: `deal()` in `js/ui/reveal.js`
(carta coperta, carica della Leggendaria, giro, nome, etichetta); `ui/packs.js` e `ui/album.js` decidono solo i testi.
Gli stili: `card.css` (carta, pacchetto, effetti), `packs.css`, `album.css`.
**Sfida (battaglie a carte)**: regole pure in `hand.js` (stesso seme e scelte = stessa partita; i pezzi comuni, `rng`, `shuffle`, `options`, `winOdds`, in `battle.js`), nemici e boss del
giorno in `enemies.js`, mazzi e premi in `duel.js` (dentro `game.duel`, creato al primo uso); interfaccia in `ui/duel.js` e
`ui/fight.js` (battaglia in un dialog a tutto schermo, non ridisegnato dal render ogni 30 s; le carte che entrano e
volano nei mazzi sono in `ui/flight.js`, geometria pura testata in Node, animazioni Web Animations su transform e
opacity; i numeri dei riquadri contano le carte in volo solo quando atterrano).
**Ombre degli oggetti di gioco (`ui/sun.js`)**: le proietta un sole sopra lo schermo, lontano dal punto sotto di lui;
la direzione sta in `--sx`/`--sy` sugli elementi che la usano, le ombre e la molecola Leggendaria (`USERS`; scritta
da `aim`, mai a ogni fotogramma; non ereditate, `@property` in `base.css`), l'altezza in
`--z` di ogni ombra; chi muove un oggetto a ogni fotogramma scrive il `translate` dell'ombra da `ray()`. La griglia
del mazzo ha tutte le ombre in un solo livello (`shadeGrid`), come l'apertura dei pacchetti (`liftHTML` in `reveal.js`: due ombre che si incrociano restano una); quella della collezione non ha ombre. Dettagli in [docs/animazioni.md](docs/animazioni.md). La sfida tra due telefoni:
`pvp.js` (puro: QR, partita ricalcolata dalle mosse, codice di controllo) e `ui/pvp.js` (QR e fotocamera, con le due
librerie di `js/vendor/`, script classici caricati solo lì: non vanno nei `modulepreload`, ma sì in `APP` di `sw.js`). Dettagli in
[docs/modalita-sfida.md](docs/modalita-sfida.md). Si gioca con la "Mano di 3" (mazzi da 8, 3 carte in mano; le regole di una carta alla volta sono state tolte):
la mano della difesa in `ui/hand.js`, la pila dell'attacco in `ui/pile.js`; regole e schermata in [docs/variante-mano.md](docs/variante-mano.md).
Anche la sfida tra due telefoni usa la mano: ogni carta in mano ha una forma (cerchio, triangolo, quadrato) da dire a voce (`playMove` in `pvp.js`). Resta "Prossimamente", tranne per chi ha un mazzo chiamato "admin" (`tester` in `duel.js`), finché non è provata su due telefoni veri. **Cosa resta da fare**: sezione "Da fare" di [docs/variante-mano.md](docs/variante-mano.md). I test sono divisi per modulo
(`tests/<modulo>.test.js`, con il mondo finto condiviso in `tests/world.js`).

## Trappole

- **Si ridisegna tutto ogni 30 s** (`setInterval(update)`) e a ogni salvataggio. Lo stato temporaneo dell'interfaccia
  va protetto: il carosello del dettaglio della collezione (`album.js`: la traccia si costruisce solo all'apertura,
  con le carte disegnate solo vicino a quella corrente, `NEAR`; poi si ridisegna solo la carta la cui firma è
  cambiata, conservando il lato girato e la posizione, e mai la carta trascinata: `rail.js`) e la sequenza di apertura (`packs.js`: con `res` impostato `render()` non tocca lo stage, anche durante il salvataggio dentro
  `openPack`) e il pacchetto da aprire (`showIdle` lo riscrive solo se l'HTML cambia, mai mentre è trascinato:
  `drag.js`) e la barra dei filtri con il suo menu aperto (`filters.js`, collezione ed editor del mazzo: costruita
  una volta, il render non la tocca). Una nuova vista con stato temporaneo deve fare lo stesso.
- **Il costo delle carte è nello stile e nell'impaginazione, non nel JS**: 111 carte impaginate insieme rallentano
  ogni apertura di un popup. La griglia della collezione si costruisce solo con la tab visibile (`route()` la
  ridisegna quando la apri), con le stesse carte riscrive solo le caselle cambiate (chiave per casella: carta,
  posseduta, nuova), e le carte fuori
  dallo schermo saltano il lavoro (`content-visibility:auto`, per questo l'ombra sta sulla `.tcard` stessa).
  L'editor del mazzo tiene la griglia tra un'apertura e l'altra (la ricostruisce solo se cambiano le carte
  possedute). Le griglie (collezione e mazzo) usano `cardHTML(..., { mode: 'flat' })`: solo il fronte, senza il retro
  né il 3D del giro (impaginati e disegnati per niente). Il disegno delle molecole è in cache (`moleculeSVG`).
  Il carosello del dettaglio all'apertura disegna solo la carta e le due vicine, le altre dopo l'apertura.
  Misurato (22/12/2026, 111 carte piatte): il costo è stile + impaginazione, e conta più *come* sono scritti gli stili
  che quanti elementi ci sono. **Una dichiarazione lunga che contiene `var()` si rianalizza per ogni elemento**:
  le barre delle statistiche con sfondi a più livelli e `var()` erano il ~20% del tempo della griglia. Su elementi
  ripetuti (5 statistiche × 111 carte) tieni i `var()` in dichiarazioni corte (`background-color`, `color`), i
  gradienti fissi con `currentColor`, e i valori come classi (`.v1`…`.v6`, generate in `card.js`) invece di
  `style="--v:…"`. Cambiare impaginazione (flex, altezza fissa, `contain`) non cambia niente. Una statistica è un solo
  elemento (`.st`: la barra, l'icona nel `::before`, le tacche nel `::after`); i legami della molecola sono un solo
  `<path>`. Restano il testo SVG delle lettere degli atomi (~16%) e la formula (~7%).
  Ogni nodo in una carta pesa 111 volte: le icone delle statistiche sono maschere, non SVG. Le animazioni che girano sempre sulle carte (il riflesso) muovono solo
  `transform`/`opacity`: animare uno sfondo ricalcola stile e disegno di ogni carta a ogni frame.
  Niente `isolation`/`z-index` negativi dentro la carta per mettere un livello sotto un altro (con il giro in 3D
  della collezione raddoppiavano il tempo di costruzione della griglia): si usa l'ordine di disegno (gli esagoni
  del riquadro sono un `.c-wall` posizionato, la molecola è posizionata dopo). Fa eccezione solo la Leggendaria.
  Le linee della molecola si fermano prima delle lettere con un calcolo in `molecule.js`, non con una `<mask>` SVG
  (un livello in più da disegnare per carta), e il disegno non ha id: la stessa carta dà sempre lo stesso HTML, ed è
  questo che fa saltare la ricostruzione della griglia quando non cambia niente.
- **Niente variabili CSS cambiate a ogni fotogramma** (la parallasse, `lean()` in `card.js`): scrivi da JS il valore
  finale (`translate`, `filter`) sull'elemento che si muove, e lascia in CSS solo le costanti (`--mol-z`). Misurato:
  una variabile ereditata cambiata sulla carta ricalcola lo stile di tutti i suoi elementi; una non ereditata
  sull'elemento stesso lo fa ridisegnare se ha un'immagine (sfondo o maschera), anche con un livello suo. Anche
  un'immagine SVG di sfondo su un livello che si muove e cambia scala si ridisegna a ogni fotogramma: lì serve una
  bitmap (gli esagoni sono una PNG fatta da un canvas in `card.js`).
  Nel JS che muove qualcosa a ogni fotogramma non leggere misure (`offsetLeft`…) dopo aver scritto stili: misura prima.
  Anche `innerHeight` e `document.documentElement.clientWidth` forzano l'impaginazione: la misura dello schermo è
  `screen()` in `sun.js`, tenuta fino al ridimensionamento. In un gesto (un tocco che fa partire dei voli) prima leggi
  tutto, poi scrivi tutto: ogni lettura dopo una scrittura impagina di nuovo la battaglia.
- **Lo stile ricalcolato da una classe o da una variabile su un contenitore pesa quanto quello che contiene**: una
  regola `html.x .views *` ricalcola tutto il documento quando cambia la classe; cambiare `overflow` di un pannello
  ricalcola tutto il pannello; una variabile scritta su una griglia (o sulla scatola di una carta) passa a tutti i suoi
  elementi. Scrivi le variabili sull'elemento che le usa, registrate con `@property` e `inherits: false` (come
  `--sx`/`--sy` in `base.css`), e nascondi con `visibility` sul contenitore invece che con regole sui discendenti.
- **Due animazioni della stessa proprietà sullo stesso elemento** (un'entrata con `opacity` e un respiro infinito con
  `opacity`): Chrome non le dà al compositor e le fa sul thread principale per sempre. La seconda va su un elemento
  dentro (`.ft-hint>span`). Una transizione di opacità su molte carte insieme (l'editor del mazzo) ricalcola lo stile
  di tutte a ogni fotogramma: lì il cambio è immediato.
- **Animazioni infinite sulle carte di una griglia** (il riflesso): Chrome non le mette sul compositor sulle carte
  impaginate fuori dallo schermo, e lì girano sul thread principale ridisegnando la pagina a ogni fotogramma. Nelle
  griglie il riflesso gira solo sulle carte visibili (`.lit`, `watchShine()` in `card.js`, da chiamare dopo ogni
  ricostruzione della griglia).
- **`dialog.close()` non chiude subito**: `sheet.js` lo avvolge per l'animazione di uscita (0,26 s). Durante
  l'uscita il dialog ha ancora l'attributo `open` ma `.open` è falso e ha `data-closing`: nei selettori usa
  `dialog[open]:not([data-closing])`; l'evento `close` arriva alla fine. Per chiudere senza animazione: `closeNow`.
- **Animazioni CSS a classe** (es. `.pk-pen.go`): togli la classe a fine animazione, altrimenti riparte quando la
  tab torna visibile.
- **La tab Pacchetti non deve mai scorrere**: `body.lock` (impostato in `route()`), altezze in `dvh`, lo stage si
  adatta (`flex:1; min-height:0`). Su telefono `100vh` è più alto dello schermo visibile: usa `dvh`.
- **Service worker (`sw.js`)**: a ogni modifica di file dell'app cambia il nome di `CACHE` (`quitpoket-vN`),
  e aggiungi i file nuovi alla lista `APP`, altrimenti i telefoni restano sulla versione vecchia o perdono l'offline.
  Un modulo JS nuovo va anche nei `<link rel="modulepreload">` di `index.html`, che caricano tutti i moduli insieme
  invece che un livello di import alla volta.
- **Niente testi nel codice**: ogni testo visibile (anche aria-label, title, placeholder) va in `locales/it.js`,
  `en.js` ed `es.js` con le stesse chiavi (`npm run i18n` le controlla) e si usa con `t('chiave', { valori })` da `js/i18n.js`, o con `data-i18n*` in `index.html`. Plurali come
  `{ one, other }`, numeri e date con `lang`/`fmtDate`, non con `'it-IT'`. Non chiamare `t` una variabile locale in
  un modulo che importa `t`. `npm test` fallisce se il codice usa una chiave che non esiste.
- L'italiano è la lingua di partenza: si scrive `it.js`, poi si traduce. In spagnolo i pacchetti sono "sobres".
- Il debito del timer non va mai mostrato all'utente (vedi decisioni).
- **Niente emoji né caratteri Unicode come icone** (↶, ✕, ‹ ›…): ogni simbolo è un disegno SVG nello stile dell'app.
  Icone piccole: SVG `viewBox="0 0 24 24"`, `fill="none" stroke="currentColor"`, tratto arrotondato, come `ICONS` in
  `js/ui/card.js`; in un `::before` CSS, SVG in data URL (vedi `.wk-down`). Disegni dei popup (`.popicon`, 64px):
  SVG `viewBox="0 0 64 64"` con sfumature dei colori dell'app, ombra morbida e riflessi bianchi; sfumature, ombra
  e stellina sono definite una volta in `index.html` (`.art-defs`, id `art-*`): riusale e aggiungi lì le nuove.
  I colori che cambiano col tema vanno in variabili CSS con `light-dark()` (es. `--hand-*` in `base.css`).
- **Colori delle rarità solo in `base.css`** (`--r1` … `--r5`): `RARITIES[r].color` in `cards.js` è `var(--rN)`, e
  nel CSS le carte usano `--rc`. Mai un esadecimale di rarità altrove; le tinte derivate con `color-mix()`. Non sono
  i colori dell'interfaccia: `--r2` vale come `--good`, ma si cambiano separatamente.
- **Colore d'accento solo in `base.css`** (`--accent`, `--accent2` più scuro, `--accent-hi` la luce in alto delle
  sfumature): mai il suo esadecimale altrove; le tinte e le ombre con `color-mix(in srgb,var(--accent) N%,transparent)`,
  i disegni dei popup con `art-accent`/`art-accentl`. Il verde dei pacchetti (pacchetti, retro delle carte, contatori)
  è a parte: `--pack-a/b/c`. L'accento non deve somigliare a un colore di rarità.
- **Simbolo della rarità solo da `rarMark()` (simbolo intero) e `rarGem()` (un rombo, o la stella) in `card.js`**, e
  il suo stile solo nel blocco `.rmark` di `base.css`: tutte le misure vengono da `--rm` (il lato del rombo), il
  colore da `--rc`. Un posto nuovo usa quelle funzioni e imposta solo `--rm`; dentro una carta `rarMark(r, { own:
  false })`, perché il colore lo dà già la carta.

## Verifica dell'interfaccia

I test Node coprono solo la logica. Per l'interfaccia serve un browser: Chrome headless pilotato via DevTools Protocol
su `npm run serve`, viewport da telefono (390×844, e 320×568 per i casi stretti). In Chrome headless le animazioni CSS
non avanzano: verifica le classi o gli stati, non `animationend`.
