# CLAUDE.md

QuitPoket: PWA in italiano per contare le sigarette, che diventa una collezione di carte (le 111 sostanze FDA del fumo):
meno fumi, più bustine ricevi. Tutte le decisioni di gioco e di prodotto sono in [docs/decisioni.md](docs/decisioni.md):
leggile prima di cambiare regole, testi o interfaccia. Le regole del foglio delle sostanze sono nel [README](README.md).
Tutte le animazioni e cosa ricontrollare: [docs/animazioni.md](docs/animazioni.md). Cosa resta da fare: [docs/da-fare.md](docs/da-fare.md).

## Comandi

Gli script sono in `package.json`. Da sapere: l'app va servita (`npm run serve`, porta 8080), perché i moduli ES
non funzionano da `file://`; un solo test con `node --test --test-name-pattern="welcome"`. I test sono divisi per modulo
(`tests/<modulo>.test.js`, con il mondo finto condiviso in `tests/world.js`).
`npm run perf` ([docs/prestazioni.md](docs/prestazioni.md)) **dura molti minuti: non lanciarlo mai di tua iniziativa.** Dopo una
modifica a `css/` o `js/ui/`, a lavoro finito, chiedi all'utente se vuole lanciarlo, e lancialo solo se dice di sì.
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

**Regali** (moduli puri; i loro popup, in ordine, sono in `showWeek()` di `main.js`):
- domenica (`weekly.js`): la media (`cfg.base`) si sceglie solo al primo avvio e poi cambia solo con la scelta della
  domenica; i premi vanno in `game.extra`, bustine extra fuori dal limite di 4;
- feste (`holidays.js`): bustine extra a Natale, Pasqua, Ferragosto e Halloween (`game.holiday` = l'ultima festa presa); prima della domenica;
- eventi speciali (`events.js`): la lista è `EVENTS` in `appsettings.js` (giorni, premi, condizione `need` in `NEEDS`), i presi in
  `game.events`; un tipo di premio nuovo va in `GIVE` e in `ART` di `ui/event.js`. Dopo festa e domenica, e solo con `setup.packsIntro`.

**Il gioco esiste solo dopo il primo salvataggio delle impostazioni** (`state.setup.done`); prima `state.game` è
`null` e le viste devono gestirlo. Se cambi la struttura di `game` in modo incompatibile, alza `GAME_VERSION`:
un gioco di versione diversa viene ricreato da zero.

**Azzeramento della collezione (`reset.js`, puro)**: una volta sola, quando si preme il pulsante del popup (`ui/reset.js`); `game.reset`
dice quello già fatto (`RESET` in `packs.js`), così anche un backup di prima riparte. Regole in `docs/decisioni.md`.

**Catalogo delle carte**: `data/sostanze.tsv` → `npm run cards` → `data/sostanze.json`, caricato a runtime
(dettagli in `.claude/rules/catalogo.md`).

**Carte e bustine (`cards.js`)**: apertura (le probabilità per posizione sono `SLOTS` in `appsettings.js`), creazione e polvere
(`g.dust = {collezione: n}`: ogni collezione ha la sua, leggerla con `dustIn` e cambiarla con `addDust`). Le garanzie (l'Epica
della 5ª bustina, la Leggendaria dopo 100 senza: `game.dry`, `pityDue`/`countDry`, che per un nuovo gioco parte da
`WELCOME_DRY`) sono decise in `actions.openPacks`.

**Versioni di una carta** (le alternative "neon" di Epiche e Leggendarie; la **carta segreta** 80R, id 2080): `VERSIONS` in `cards.js`. Una versione è una carta
a parte, con id = numero + versione × 1000 (75B = 1075) e campo `ver`: non è nel catalogo (l'album), si prende con
`cardIndex()`/`withVersions()`, le copie stanno in `game.alt` e si leggono con `copies(g, id)`, mai da `g.coll[id]`.
I dati della segreta (molecola, CAS, fonti) stanno in `js/secret.js` e i suoi testi nei locales (`secret.80.*`), non in
`data/`. Prima di trovarla nessuna schermata ne deve parlare, tranne la riga delle probabilità: liste e tabelle passano da
`inAlbum()` e `dustRows()`, e un test controlla anche i testi.
Neon e segreta si creano con la polvere (`sale.js`, puro) solo a espansione finita, ognuna per sé (`saleLevel(g, catalog, set)`);
cosa vende il pulsante sopra una carta lo dice `offerOn()`.

**Interfaccia e Sfida** hanno le loro regole, che si caricano quando tocchi quei file: vedi in fondo.

## Trappole

- **Si ridisegna tutto ogni 30 s** (il `setInterval` in `main.js`) e a ogni salvataggio: lo stato temporaneo dell'interfaccia
  (un menu aperto, una carta trascinata) va protetto dal render. Come: `.claude/rules/interfaccia.md`.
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

## Regole per file

In `.claude/rules/`, si caricano solo quando tocchi i file a cui si riferiscono (leggile prima se stai progettando una modifica):
`interfaccia.md` (pezzi comuni e trappole di `js/ui/`), `sfida.md` (battaglie, catalizzatori, due telefoni),
`prestazioni.md` (costi di CSS e animazioni), `stile.md` (icone, colori, verifica nel browser), `catalogo.md` (dati delle carte).
