# QuitPoket

Un contatore di sigarette che diventa una collezione di carte: **meno fumi, più bustine ricevi**.
Ogni carta è una delle 111 sostanze dannose che FDA ha individuato nel tabacco e nel suo fumo:
davanti si riconosce, dietro si impara cos'è e cosa fa al corpo.

## Cosa fa

- **Tracker**: un tocco sul pulsante grande registra una sigaretta. Mostra quanto risparmi rispetto alla tua media,
  gli ultimi 7 giorni e un calendario che colora ogni giorno dal verde al rosso. I giorni non registrati valgono la
  media finché non li correggi o li segni senza fumo.
- **Bustine**: senza fumare ne arriva una ogni 6 ore; ogni sigaretta allunga l'attesa della prossima.
  Ogni bustina contiene 5 carte, che si girano una alla volta.
- **Collezione**: l'album delle 111 carte, con filtri (possedute, rarità, organo colpito). I doppioni diventano
  polvere, con cui si creano le carte mancanti.

Le regole del gioco e tutte le scelte fatte finora sono in [docs/decisioni.md](docs/decisioni.md).
Il progetto iniziale è in [Tracker collezione di carte.md](docs/Tracker%20collezione%20di%20carte.md).

## Usarla sul telefono

L'app è una PWA statica pubblicata con GitHub Pages (Settings → Pages → Deploy from a branch → `main`, cartella `/`).

1. Apri l'indirizzo di GitHub Pages con il browser del telefono.
2. Menu → **Aggiungi a schermata Home**: si installa come app "QuitPoket" e funziona anche offline.
3. Al primo avvio inserisci prezzo del pacchetto, sigarette per pacchetto e media giornaliera: dopo il salvataggio
   arrivano 5 bustine di benvenuto.

Ogni push su `main` aggiorna il sito in 1–2 minuti (stato nella tab **Actions** del repo). L'app installata prende la
versione nuova alla prima apertura con internet.

**I dati stanno solo sul telefono.** Fai ogni tanto **Impostazioni → Backup → Esporta**: il file si può reimportare
sullo stesso telefono o su un altro. Da lì si possono anche eliminare tutti i dati.

## Sviluppo

Nessuna build e nessuna dipendenza: HTML, CSS e moduli JS così come sono. Serve Node 20+ solo per i test e per
rigenerare le carte.

```sh
npm run serve   # http://localhost:8080 (i moduli JS non funzionano aprendo il file direttamente)
npm test        # test del motore del timer, delle carte e del catalogo
npm run cards   # rigenera data/sostanze.json dal foglio data/sostanze.tsv
npm run molecole  # riscarica le strutture da PubChem (serve internet; solo se cambiano le sostanze)
npm run i18n    # quanto testo c'è da tradurre e controllo delle traduzioni
```

Quando modifichi un file dell'app, cambia il nome della cache in `sw.js` (`quitpoket-vN`), e aggiungi i file nuovi
alla sua lista `APP`, altrimenti i telefoni restano sulla versione vecchia.

| Cartella / file | Cosa c'è |
| --- | --- |
| `js/packs.js` | Motore del timer delle bustine (puro, testato) |
| `js/cards.js` | Rarità, pull rate, doppioni e polvere |
| `js/stats.js` | Conteggi, giorni stimati, risparmio |
| `js/store.js` | Stato, salvataggio nel browser, backup JSON, eliminazione dati |
| `js/actions.js` | Ogni modifica ai dati passa da qui, così il timer è sempre aggiornato |
| `js/ui/` | Le viste: tracker, bustine, collezione, impostazioni, carta |
| `js/i18n.js` | Lingua, `t()` per i testi, traduzione dell'HTML statico |
| `locales/it.js` | **Tutti i testi dell'interfaccia**, in italiano (la lingua di riferimento) |
| `data/sostanze.tsv` | **Il foglio** delle 111 sostanze (si apre con Excel o Google Sheets) |
| `data/molecole.json` | Strutture 2D delle molecole scaricate da PubChem con `npm run molecole` |
| `data/sostanze.json` | Generato dal foglio (più le molecole) con `npm run cards`: non modificarlo a mano |
| `tools/build-cards.mjs` | Calcola statistiche e rarità dal foglio |
| `tools/fetch-molecules.mjs` | Scarica da PubChem la struttura di ogni sostanza (per numero CAS) |
| `tools/i18n.mjs` | Conta il testo da tradurre, controlla le traduzioni, prepara una lingua nuova |
| `tools/start-images.mjs` | Disegna le schermate di avvio per iPhone (`icons/start/`) da quella dell'app; da rilanciare se cambia o se esce un iPhone di un'altra misura |
| `tools/perf.mjs` | Prova in Chrome le animazioni e le schermate pesanti e dice quali sono più lente dell'ultimo commit ([docs/prestazioni.md](docs/prestazioni.md)) |
| `fonti/` | Elenchi ufficiali IARC e CLP usati per verificare il foglio |
| `docs/decisioni.md` | Regole del gioco e decisioni di prodotto |

## Testi e traduzioni

Nessun testo è scritto nel codice: l'interfaccia prende tutto da `locales/it.js` con `t('chiave', { valori })`, e
`index.html` ha solo le chiavi (`data-i18n`, `data-i18n-html`, `data-i18n-attr`). Per cambiare un testo si modifica
`locales/it.js`; per un testo nuovo si aggiunge lì una chiave. Le regole per chi traduce (segnaposti `{n}`, plurali
`{ one, other }`) sono in cima al file. I testi delle carte restano nel foglio `data/sostanze.tsv`.

Lingue: italiano, inglese, spagnolo. La lingua si sceglie da sola in base al telefono (inglese se il telefono è in
un'altra lingua) e si cambia in **Impostazioni**, sotto il tema. Numeri, date, giorni della settimana e plurali
seguono la lingua scelta (`Intl`).

### Tradurre l'app in una lingua nuova

1. `npm run i18n -- nuova en` crea `locales/en.js` e `data/sostanze.en.tsv`, copie dell'italiano da tradurre
   (il foglio ha solo le colonne di testo: nome, nome completo, descrizione, dove, note).
2. Traduci i valori in `locales/en.js` (non le chiavi) e le celle del foglio.
3. In `js/i18n.js` aggiungi la lingua a `LANGS` (`en: 'English'`).
4. `npm run cards` scrive `data/sostanze.en.json` con i testi tradotti delle carte.
5. In `sw.js` aggiungi `locales/en.js` e `data/sostanze.en.json` alla lista `APP` e cambia il nome di `CACHE`.
6. `npm run i18n` e `npm test`: segnalano chiavi mancanti, segnaposti diversi e testi rimasti in italiano.

Un testo o una carta non tradotti si vedono in italiano (`npm test` segnala le chiavi mancanti). Restano fuori: il nome dell'app e la descrizione in
`manifest.webmanifest` (un solo manifest per tutte le lingue).

## Il foglio delle sostanze

Le 111 sostanze sono la lista FDA delle *Harmful and Potentially Harmful Constituents* (93 del 2012 + 18 aggiunte ad
aprile 2026). Dopo aver modificato `data/sostanze.tsv` lancia `npm run cards` e poi `npm test`. Se hai aggiunto o
cambiato una sostanza (numero CAS o formula) lancia prima `npm run molecole`: scarica la struttura e controlla che la
formula di PubChem coincida con quella del foglio.

| Colonna | Cosa contiene |
| --- | --- |
| `cas` | Numero CAS, usato per incrociare il foglio con gli elenchi ufficiali |
| `famiglia` | Famiglia chimica, come identificativo (es. `aldehydes`, `pah`, `metals`); il nome mostrato è il testo `family.<id>` in `locales/` |
| `fda` | Categorie FDA: CA cancro, RT vie respiratorie, CT cuore e vasi, RDT riproduzione, AD dipendenza. Vuoto = la FDA non elenca la sostanza, e la carta non la cita tra le fonti |
| `iarc` | Gruppo IARC: 1, 2A, 2B, 3 oppure `-` |
| `carc`, `repr` | Classificazione CLP (UE) armonizzata come cancerogeno / tossico per la riproduzione: 1A, 1B, 2 oppure `-` |
| `inal` | Tossicità per inalazione CLP: 2 = mortale se inalato (H330), 1 = tossico se inalato (H331) o sensibilizzante respiratorio |
| `potenza` | Quanto aumenta il rischio di tumore per dose, in (mg per kg al giorno)⁻¹, a 3 cifre significative; vuoto = nessuna fonte la dà |
| `pot_fonte` | Da dove viene la potenza: `oehha` (tabella dei valori di rischio), `prop65` (0,7 diviso i µg al giorno del limite), `jecfa` (stima nostra da OMS/FAO) |
| `organi` | Organi bersaglio della tabella OEHHA cronica che contano per le statistiche: `resp`, `cardio`, `repro` |
| `valori` | Valori scritti a mano: `heart=~3` è una stima (barra a strisce), `addict=5` un valore fissato |
| `motivo`, `fonte` | Per ogni valore a mano, perché il nostro è diverso da quello della regola e il link che lo dice (`addict=…;heart=…`, le stesse chiavi di `valori`, più `potenza` per una potenza stimata da noi). Senza, `npm run cards` si ferma. Nel testo non può esserci un punto e virgola |
| `rarita` | 1–5 per forzare la rarità di una carta; vuoto = decide la classifica |
| `descrizione`, `dove` | Testi del retro della carta |
| `note` | Perché un valore è stato scelto così (es. composti invece del metallo) |

### Come si calcolano le statistiche (0–5)

| Statistica | Regola |
| --- | --- |
| Cancro | solo FDA 0 · IARC 2B 1 · IARC 2A 2 · IARC 1 3; +1 CLP Carc 1A/1B; +1 se la `potenza` è almeno 1; almeno 1 |
| Polmoni | FDA RT 2 + `inal` + 1 se per l'OEHHA colpisce le vie respiratorie; senza FDA RT vale 0 (`inal` misura la tossicità acuta, non il danno ai polmoni) |
| Cuore | FDA CT 2 + 1 se per l'OEHHA colpisce cuore e vasi |
| Riproduzione | FDA RDT 2 + CLP Repr (1A +2, 1B +1) + 1 se per l'OEHHA colpisce riproduzione o sviluppo; senza FDA RDT: qualsiasi Repr = 1 |
| Dipendenza | FDA AD 2 (nicotina fissata a 5) |

0 significa "nessuna classificazione": non è una stima. Il punto dell'OEHHA, come le categorie FDA, si somma solo a
una statistica che la FDA classifica: dove la FDA non dice niente la statistica resta 0, anche se l'OEHHA indica
quell'organo. Un valore scritto a mano tiene comunque le sue classificazioni ufficiali, e nel JSON porta con sé il
valore che darebbe la regola, il motivo e il link (campo `man`, per la scheda "i" della carta).

### Rarità

La **forza di una statistica** è il suo valore per la quota di carte del set che quel valore batte: una statistica
rara nel set vale di più. Il **punteggio** della carta è la radice della somma dei quadrati delle cinque forze, così
le statistiche più alte pesano di più, perché in battaglia una carta vince soprattutto con la migliore.

Le carte sono ordinate per punteggio: le prime 8 sono Leggendarie, le 15 successive Epiche, poi 25 Rare, 31 Non
comuni e 32 Comuni. A pari punteggio decide il numero della carta, così due carte identiche restano vicine.
Con un numero diverso di carte le quote si adattano in proporzione.

### Fonti

- [FDA, Harmful and Potentially Harmful Constituents](https://www.fda.gov/tobacco-products/tobacco-products-ingredients-components/harmful-and-potentially-harmful-constituents-hphcs): la lista delle 111 sostanze e le categorie di danno.
- [IARC, Agents classified by the IARC Monographs](https://monographs.iarc.who.int/agents-classified-by-the-iarc/): copia in `fonti/iarc-classificazioni.csv` (1061 agenti, estratta il 20/12/2026).
- [ECHA, Allegato VI al regolamento CLP](https://echa.europa.eu/information-on-chemicals/annex-vi-to-clp): copia in `fonti/clp-annex-vi-atp23.xlsx` (23° adeguamento).
- [OEHHA/ARB, valori di rischio](https://ww2.arb.ca.gov/sites/default/files/classic/toxics/healthval/contable09252025.pdf) (potenze, 25/9/2025) e [livelli di esposizione e organi bersaglio](https://ww2.arb.ca.gov/sites/default/files/classic/toxics/healthval/totables07182025.pdf) (18/7/2025): copie in `fonti/oehha-potenze-20250925.pdf` e `fonti/oehha-organi-20250718.pdf`.
- [California, 27 CCR 25705](https://www.law.cornell.edu/regulations/california/27-CCR-25705): i limiti Prop 65, usati dove la potenza manca.
- [OMS/FAO, JECFA, rapporto 1002](https://inchem.org/documents/jecfa/jecmono/v1002je01.pdf): la potenza dell'aflatossina B1.

`fonti/oehha.tsv` è quello che è stato letto dai due PDF per ognuna delle 111 sostanze, incrociando per numero CAS:
potenza, da dove viene e con che pagina, e gli organi bersaglio delle tabelle cronica e acuta. Le statistiche usano
solo la tabella **cronica**, perché il danno delle carte è quello di una vita di fumo, non di una singola
esposizione; gli organi della tabella acuta sono lì solo per poter ricontrollare.

Le descrizioni delle sostanze sono da far rileggere.
