# CLAUDE.md

QuitPoket: PWA in italiano per contare le sigarette, che diventa una collezione di carte (le 111 sostanze FDA del fumo):
meno fumi, più bustine ricevi. Tutte le decisioni di gioco e di prodotto sono in [docs/decisioni.md](docs/decisioni.md):
leggile prima di cambiare regole, testi o interfaccia. Le regole del foglio delle sostanze sono nel [README](README.md).
Tutte le animazioni e cosa ricontrollare: [docs/animazioni.md](docs/animazioni.md). Cosa resta da fare: [docs/da-fare.md](docs/da-fare.md).

## Comandi

Gli script sono in `package.json`. Da sapere: l'app va servita (`npm run serve`, porta 8080), perché i moduli ES
non funzionano da `file://`; un solo test con `node --test --test-name-pattern="welcome"`.
`npm run perf` prova in Chrome le animazioni e le schermate pesanti e dice quali sono più lente dell'ultimo commit
([docs/prestazioni.md](docs/prestazioni.md)). **Dura molti minuti: non lanciarlo mai di tua iniziativa.** Dopo una modifica a
`css/` o `js/ui/`, a lavoro finito, chiedi all'utente se vuole lanciarlo, e lancialo solo se dice di sì.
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
valgano dal momento della registrazione e che le bustine ottenute non si perdano. `tick` avanza giorno per giorno
(ogni giorno è addebitato com'era alla sua fine). `stats.js` fornisce `dayCharge`/`dayVal` (un giorno non
registrato vale zero; prima di "Conta a partire dal" è fuori dal conteggio).
**La giornata finisce alle 4 di notte** (`DAY_START_HOUR`). In `util.js` un momento diventa un giorno con `dayOf(ms)`, che
sposta; `dateKey(data)` scrive solo una data del calendario, che non si sposta. Inizio di un giorno: `dayStart`,
`nextDayStart`; un'ora di un giorno: `momentOf` (le 02:00 sono la notte dopo). Mai conti con la mezzanotte o con 24 ore.
I salvataggi di prima passano una volta sola da `moveDays` in `packs.js` (`game.dayHour`), senza toccare il timer.
**Premio della domenica (`weekly.js`, puro)**: la media (`cfg.base`) si sceglie solo al primo avvio e poi cambia
solo con la scelta della domenica; i premi vanno in `game.extra`, bustine extra fuori dal limite di 4.
**Feste (`holidays.js`, puro)**: a Natale, Pasqua, Ferragosto e Halloween un popup regala bustine extra
(`game.holiday` = l'ultima festa presa); in `main.js` il popup della festa viene prima di quello della domenica.
**Eventi speciali (`events.js`, puro)**: la lista è `EVENTS` in `appsettings.js` (giorni, premi, condizione `need`
in `NEEDS`), i presi in `game.events`; i tipi di premio sono in `GIVE` (un tipo nuovo va lì e in `ART` di
`ui/event.js`). Il popup viene dopo festa e domenica, e solo con `setup.packsIntro`.

**Il gioco esiste solo dopo il primo salvataggio delle impostazioni** (`state.setup.done`); prima `state.game` è
`null` e le viste devono gestirlo. Se cambi la struttura di `game` in modo incompatibile, alza `GAME_VERSION`:
un gioco di versione diversa viene ricreato da zero.

**Azzeramento della collezione (`reset.js`, puro)**: una volta sola, quando si preme il pulsante del popup (`ui/reset.js`); `game.reset`
dice quello già fatto (`RESET` in `packs.js`), così anche un backup di prima riparte. Regole in `docs/decisioni.md`.

**Catalogo delle carte**: `data/sostanze.tsv` → `npm run cards` → `data/sostanze.json`, caricato a runtime
(dettagli in `.claude/rules/catalogo.md`).

**Carte e bustine (`cards.js`)**: pull rate per posizione (`SLOTS`), polvere (`g.dust = {collezione: n}`: ogni
collezione ha la sua, leggerla con `dustIn` e cambiarla con `addDust`), creazione. Le garanzie (l'Epica
della 5ª bustina, la Leggendaria dopo 100 senza: `game.dry`, `pityDue`/`countDry`, che per un nuovo gioco parte da
`WELCOME_DRY`) sono decise in `actions.openPacks`.
**Versioni di una carta** (le alternative "neon" di Epiche e Leggendarie; la **carta segreta** 80R, id 2080): `VERSIONS` in `cards.js`. Una versione è una carta
a parte, con id = numero + versione × 1000 (75B = 1075) e campo `ver`: non è nel catalogo (l'album), si prende con
`cardIndex()`/`withVersions()`, le copie stanno in `game.alt` e si leggono con `copies(g, id)`, mai da `g.coll[id]`.
Aspetto e nome si scelgono in un punto solo, `LOOKS` in `ui/card.js` (classe `.v-<id>` in `card.css`, testo `look.<id>`).
I dati della segreta (molecola, CAS, fonti) stanno in `js/secret.js` e i suoi testi nei locales (`secret.80.*`), non in
`data/`. Prima di trovarla nessuna schermata ne deve parlare, tranne la riga delle probabilità: liste e tabelle passano da
`inAlbum()` e `dustRows()`, e un test controlla anche i testi.
**Neon e segreta con la polvere (`sale.js`, puro)**: si creano solo a espansione finita, ognuna per sé (`saleLevel(g, catalog, set)`); cosa
vende il pulsante sopra una carta lo dice `offerOn()`. Il popup dello sblocco è in `ui/sale.js`.
La carta da girare (in una bustina e nella creazione con la polvere) è una sola: `deal()` in `js/ui/reveal.js`
(carta coperta, carica della Leggendaria, giro, nome, etichetta); `ui/packs.js` e `ui/forge.js` (la creazione) decidono solo i testi.
Quello che esplode (la bustina, dal punto toccato; il retro della Leggendaria) è in `js/ui/burst.js`: crepe e schegge dalla stessa geometria pura.
"Apri 10" è in `js/ui/volley.js`: dieci bustine in file che esplodono a catena, con le immagini dipinte prima (`prepareVolley()`).
Tutte le immagini (schegge, luci, aloni) sono canvas dipinti da `js/ui/paint.js`: nei momenti liberi mentre la bustina o la
carta aspettano (`ahead()`; `prepare()` per la bustina, `legendKit()` per la Leggendaria), o, per le schegge della bustina che dipendono
dal tocco, subito dopo, a pochi ms per volta (`soon()`): l'animazione le sposta e basta.
Aprendo una bustina, tutto lo schermo è la carta: tocchi e pressione lunga si ascoltano su `document` (`ui/packs.js`, `.pk-all`).
Gli stili: `card.css` (carta, bustina, effetti), `packs.css`, `album.css`, `duel.css` (tab Sfida, mazzi, QR), `fight.css` (battaglia).
Le icone a tratto si disegnano con `svg()` di `ui/icons.js`, dove stanno quelle usate da più moduli.
**Sfida (battaglie a carte)**: regole pure in `hand.js` (stesso seme e scelte = stessa partita; i pezzi comuni, `rng`, `shuffle`, `options`, `winOdds`, in `battle.js`), nemici e boss del
giorno in `enemies.js`, mazzi e premi in `duel.js` (dentro `game.duel`, creato al primo uso); il disegno di un avversario in `ui/foes.js` (oggi solo il Conte); interfaccia in `ui/duel.js` (tab), `ui/deck.js` (riquadro di un mazzo ed editor) e
`ui/fight.js` (battaglia in un dialog a tutto schermo, non ridisegnato dal render ogni 30 s; le carte che entrano e
volano nei mazzi sono in `ui/flight.js`, geometria pura testata in Node, animazioni Web Animations su transform e
opacity; i numeri dei riquadri contano le carte in volo solo quando atterrano); la schermata finale in `ui/fightend.js`, forme e codice di controllo tra due telefoni in `ui/marks.js`.
**Catalizzatori (`catalysts.js`, puro)**: i modificatori di un mazzo, giocati da `hand.js` (`h.fx`, `h.mem`) (`CATALYSTS_ON` in `appsettings.js` li spegne). Simboli, lista e pezzi delle schermate in `ui/catalysts.js`.
Un valore in battaglia si legge con `valueOf()` e le statistiche giocabili con `playable()`, non dalla carta. Stesse regole in `tools/sim-catalysts.mjs` (un test le confronta): si cambiano insieme, alzando `PROTO`. Dettagli in [docs/catalizzatori.md](docs/catalizzatori.md).
**Pressione dei pulsanti (`ui/press.js`)**: un effetto solo per tutti (più piccolo, ombra più corta, rimbalzo), dato da sé a ogni
`button`: niente `:active` con `scale` nei CSS; chi non deve averlo va in `LEFT`.
**Ombre degli oggetti di gioco (`ui/sun.js`)**: le proietta un sole sopra lo schermo, lontano dal punto sotto di lui;
la direzione sta in `--sx`/`--sy` sugli elementi che la usano, le ombre e la molecola Leggendaria (`USERS`; scritta
da `aim`, mai a ogni fotogramma; non ereditate, `@property` in `base.css`), l'altezza in
`--z` di ogni ombra; chi muove un oggetto a ogni fotogramma scrive il `translate` dell'ombra da `ray()`. La griglia
del mazzo ha tutte le ombre in un solo livello (`shadeGrid`), come l'apertura delle bustine (`liftHTML` in `reveal.js`: due ombre che si incrociano restano una); quella della collezione non ha ombre. Dettagli in [docs/animazioni.md](docs/animazioni.md). La sfida tra due telefoni:
`pvp.js` (puro: QR, partita ricalcolata dalle mosse, codice di controllo) e `ui/pvp.js` (QR e fotocamera, con le due
librerie di `js/vendor/`, script classici caricati solo lì: non vanno nei `modulepreload`, ma sì in `APP` di `sw.js`). Dettagli in
[docs/modalita-sfida.md](docs/modalita-sfida.md). Si gioca con la "Mano di 3" (mazzi da 8, 3 carte in mano):
la mano della difesa in `ui/hand.js`, la pila dell'attacco in `ui/pile.js`; regole e schermata in [docs/variante-mano.md](docs/variante-mano.md).
Anche la sfida tra due telefoni usa la mano: ogni carta in mano ha una forma (cerchio, triangolo, quadrato) da dire a voce (`playMove` in `pvp.js`). Si sblocca per tutti vincendo la prima battaglia contro il computer (`pvpHTML` in `ui/duel.js`). I test sono divisi per modulo
(`tests/<modulo>.test.js`, con il mondo finto condiviso in `tests/world.js`).

## Trappole

- **Si ridisegna tutto ogni 30 s** (il `setInterval` in `main.js`) e a ogni salvataggio. Lo stato temporaneo dell'interfaccia
  va protetto: il carosello del dettaglio della collezione (`album.js`: la traccia si costruisce solo all'apertura,
  con le carte disegnate solo vicino a quella corrente, `NEAR`; poi si ridisegna solo la carta la cui firma è
  cambiata, conservando il lato girato e la posizione, e mai la carta trascinata: `rail.js`) e la sequenza di apertura (`packs.js`: con `res` impostato `render()` non tocca lo stage, anche durante il salvataggio dentro
  `openPacks`) e la bustina da aprire (`showIdle` la riscrive solo se l'HTML cambia, mai mentre è trascinata:
  `drag.js`) e la barra dei filtri con il suo menu aperto (`filters.js`, collezione ed editor del mazzo: costruita
  una volta, il render non la tocca). Una nuova vista con stato temporaneo deve fare lo stesso.
- **`dialog.close()` non chiude subito**: `sheet.js` lo avvolge per l'animazione di uscita (0,26 s). Durante
  l'uscita il dialog ha ancora l'attributo `open` ma `.open` è falso e ha `data-closing`: nei selettori usa
  `dialog[open]:not([data-closing])`; l'evento `close` arriva alla fine. Per chiudere senza animazione: `closeNow`.
  Un popup con `data-locked` si chiude solo con il suo pulsante: a Esc e "indietro" pensa `sheet.js`, non serve un listener.
- **Animazioni CSS a classe** (es. `.pk-pen.go`): togli la classe a fine animazione, altrimenti riparte quando la
  tab torna visibile.
- **La tab Bustine non deve mai scorrere**: `body.lock` (impostato in `route()`), altezze in `dvh`, lo stage si
  adatta (`flex:1; min-height:0`). Su telefono `100vh` è più alto dello schermo visibile: usa `dvh`.
- **Service worker (`sw.js`)**: a ogni modifica di file dell'app cambia il nome di `CACHE` (`quitpoket-vN`),
  e aggiungi i file nuovi alla lista `APP`, altrimenti i telefoni restano sulla versione vecchia o perdono l'offline.
  Un modulo JS nuovo va anche nei `<link rel="modulepreload">` di `index.html`, che caricano tutti i moduli insieme
  invece che un livello di import alla volta.
- **Niente testi nel codice**: ogni testo visibile (anche aria-label, title, placeholder) va in `locales/it.js`,
  `en.js` ed `es.js` con le stesse chiavi (`npm run i18n` le controlla) e si usa con `t('chiave', { valori })` da `js/i18n.js`, o con `data-i18n*` in `index.html`. Plurali come
  `{ one, other }`, numeri e date con `lang`/`fmtDate`, non con `'it-IT'`. Non chiamare `t` una variabile locale in
  un modulo che importa `t`. `npm test` fallisce se il codice usa una chiave che non esiste.
- L'italiano è la lingua di partenza: si scrive `it.js`, poi si traduce. In inglese le bustine sono "boosters", in spagnolo "sobres"; nel codice i nomi restano "pack" e "pacchetto" si dice solo delle sigarette.
- Il debito del timer non va mai mostrato all'utente (vedi decisioni).

Regole che si caricano solo per i file che toccano: prestazioni di CSS e animazioni in
`.claude/rules/prestazioni.md`, icone, colori e verifica nel browser in `.claude/rules/stile.md`.
