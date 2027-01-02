# Test di prestazioni

`npm run perf` risponde a una domanda: **l'app com'è adesso è più lenta dell'ultimo commit?** Apre l'app in Chrome
(senza finestra, 390×844 a 3×, processore rallentato 4 volte: circa un telefono di fascia media), ripete i gesti
veri (trascinare una carta, aprire una bustina, giocare un turno) sulla versione di adesso e su quella del commit, a
turno, e confronta i numeri. La versione di prima si legge con `git show`: la cartella di lavoro non viene toccata, e
non c'è nessun file di riferimento da tenere aggiornato.

Su cosa conviene intervenire: [in fondo](#dove-intervenire).

## Come si usa

| Comando | Cosa fa |
|---|---|
| `npm run perf` | solo le scene i cui file sono cambiati dall'ultimo commit |
| `npm run perf -- battaglia` | un gruppo da solo (anche più di uno: `battaglia carosello`) |
| `npm run perf -- battaglia-mazzi` | una scena da sola; vale l'inizio del nome, `battaglia-difesa` ne prova tre |
| `npm run perf -- tutte` | tutte |
| `npm run perf -- lista` | l'elenco delle scene, per gruppo, con la durata |
| `… --contro 9d2950c` | contro un'altra versione: un commit, `HEAD~10`… |
| `… --solo` | solo i numeri di adesso, senza confronto |
| `… --prove 8` | un numero fisso di prove per versione |
| `… --salva cartella` | tiene le tracce (si aprono in Chrome DevTools, scheda Performance) e un'immagine di come finisce ogni scena |

Ogni prova dura circa 5 secondi, perché l'animazione va guardata per intero e una alla volta: una scena ne vuole almeno
4 (2 per versione), 12 se qualcosa non è chiaro o è cambiato. Quindi, da quando non è cambiato niente a quando sono
cambiate tutte:

| Gruppo | Scene | Durata |
|---|---|---|
| una scena | 1 | 20 s – 1 min |
| `collezione` | 5 | 2 – 5 min |
| `carosello` | 5 | 2 – 5 min |
| `mazzo` | 6 | 2 – 6 min |
| `battaglia` | 11 | 4 – 11 min |
| `pacchetti` | 8 | 3 – 8 min |
| `tracker` | 4 | 1 – 4 min |
| `tutte` | 39 | 13 – 39 min |

Intanto è meglio non usare il computer, e tenerlo in carica. Una prova disturbata da un altro programma viene rifatta; se il
computer è rimasto occupato per tutto il tempo il risultato lo dice, e allora una scena peggiorata va riprovata da sola:
è già successo che fosse un falso allarme. Due `npm run perf` insieme (due sessioni di Claude Code) non si disturbano: il
secondo aspetta che finisca il primo.

**Quando**: prima di un commit che tocca `css/` o `js/ui/`. Se il commit è già fatto, `--contro HEAD~1`. Ogni tanto
conviene un confronto con una versione di qualche settimana prima (`npm run perf -- tutte --contro <commit>`): dieci
modifiche che rallentano del 3% l'una passano una per una, ma insieme si vedono.

Il comando finisce con 1 se una scena è peggiorata e con 2 se una non si è potuta provare.

## Come si legge

Ogni scena finisce con un giudizio:

- **PIÙ LENTA**: è cresciuto un tempo. È quello che si sente.
- **DA GUARDARE**: i tempi sul computer sono gli stessi, ma il browser fa qualcosa in più (più livelli, più ricalcoli, più
  elementi). Può essere voluto (un componente nuovo ha per forza degli elementi) oppure pesare sul telefono, che ha una
  scheda grafica molto più lenta: va capito e, se è un effetto grafico, provato sul telefono.
- **più veloce**, **uguale**.

I tempi:

- **lavoro**: quanto ha lavorato il thread principale durante la scena (JS, stile, impaginazione, disegno).
- **blocco più lungo**: il compito più lungo. Finché dura l'app non risponde al dito.
- **fotogrammi persi** e **vuoto più lungo**: quelli che lo schermo aspettava e non sono arrivati, e quanti di fila. È lo
  scatto che si vede.
- **scheda grafica**: il tempo del processo che la comanda, non quello della scheda.

Le cause:

- **JS, stile, impaginazione, disegno**: le parti del lavoro. Sotto ci sono le funzioni il cui tempo è cambiato.
- **passaggi** e **pezzi per fotogramma**: ombre sfocate, filtri, `mix-blend-mode`, ritagli, livelli in più.
- **elementi nella pagina**, **ristilizzati**, **reimpaginati**, **ricalcoli forzati**, **riquadri ridisegnati**. Un ricalcolo
  forzato è una misura letta dopo una scrittura; molti elementi ristilizzati, una classe o una variabile messa su un
  contenitore (vedi `.claude/rules/prestazioni.md`).
- **animazioni passate sul thread principale**: animazioni che prima faceva il compositor e adesso no.

I tempi sono di processore, non d'orologio, e quelli del thread principale sono moltiplicati per 4 (il rallentamento):
servono a confrontare due versioni, non a dire quanti ms ci mette un telefono preciso. **"Uguale" non vuol dire "va bene
sul telefono"**: vuol dire che non è peggiorato.

## Quanto ci si può fidare

Un numero è peggiorato solo se la differenza è grande abbastanza da contare **e** si vede quasi in ogni prova; le soglie
sono in `METRICS` di `tools/perf/compare.mjs` (per il lavoro il 10%). Provato così:

- due versioni **uguali**, tutte le scene: nessun falso allarme. La stessa scena si ripete entro il 3–5%.
- cinque versioni **rallentate apposta**, tutte riconosciute con la causa giusta: un `drop-shadow` sulle carte della mano
  (passaggi per fotogramma), una misura letta a ogni fotogramma (ricalcoli forzati, e la funzione), un `box-shadow` animato
  nella griglia (lavoro, disegno), 9 elementi in più in ogni carta (elementi nella pagina), mezzo ms in più di JS a ogni
  fotogramma del carosello (JS, e la funzione).

**Attenzione al riflesso** di Epiche e Leggendarie: nelle scene `collezione-*`, nella parte in cui sta fermo, conta come
fotogrammi persi (e come vuoto più lungo, nella coda di `collezione-apri`). Se cambiano le rarità o le carte sullo schermo, quei numeri cambiano senza che l'app sia più lenta.

Qualche secondo dopo l'avvio Chrome tiene occupati tutti i core per circa un secondo
con faccende sue, e una scena misurata in quel momento durava fino a 2,8 volte tanto. Per questo si aspetta che ogni
browser abbia 6 secondi di vita e che il computer sia tranquillo (`GROWN` e `CALM` in `run.mjs`), e dei tempi si guarda la
metà più bassa delle prove: un disturbo può solo aggiungerne.

## Com'è fatto

Tutto in `tools/perf/`, senza dipendenze (serve Chrome o Edge; un altro percorso si dà con la variabile `CHROME`).

- `scenes.mjs`: **le scene**, l'unico file da toccare di solito.
- `world.mjs`: il giocatore di prova (105 carte su 111, tre mazzi, 32 bustine) e la pagina resa ripetibile: l'orologio
  parte da un mercoledì fisso (niente feste né domenica), i numeri casuali da un seme, il ridisegno ogni 30 secondi non
  parte da solo.
- `app.mjs`: l'app aperta come su un telefono, e il dito (tocchi e trascinamenti veri, 120 punti al secondo).
- `chrome.mjs`, `server.mjs`: il browser (nuovo a ogni prova, con un profilo vuoto e senza rete) e le due versioni dell'app.
- `run.mjs`: l'ordine delle prove. Le scene si preparano a quattro alla volta, ma **si misurano una alla volta**, a computer
  tranquillo: insieme i tempi uscivano fino al doppio (misurato).
- `alone.mjs`: una prova alla volta su questo computer.
- `trace.mjs`, `compare.mjs`, `report.mjs`: dalla traccia ai numeri, il confronto, il testo. Puri, con i test in
  `tests/perf.test.js`.

## Aggiungere una scena

Un'animazione nuova importante va aggiunta a `SCENES` in `scenes.mjs`. Una scena ha: `ready` (porta l'app al punto di
partenza, non misurato, e restituisce i punti da toccare), `play` (il gesto e l'attesa, misurati) e `after` (gira nella
pagina alla fine: vero se è successo quello che doveva). Regole:

- in `play` niente `app.at` né `app.until`: cercare un elemento fa lavorare la pagina e finirebbe nella misura. Le
  attese sono a tempo fisso, uguali per le due versioni.
- `after` non è un di più: senza, una scena rotta da un cambio dell'interfaccia misurerebbe una schermata vuota, e
  sembrerebbe velocissima.
- `files` dice quali file la fanno provare con `npm run perf` da solo. Un modulo nuovo in `js/ui/` o un foglio di stile
  nuovo che non sta in nessuna scena fa fallire `npm test`: va aggiunto a una scena, o a `UNMEASURED` se non serve.

Per vedere se la scena fa quello che deve: `npm run perf -- nome-scena --solo --prove 1 --salva cartella`, e guardare
l'immagine.

## Cosa non dice

- **Non è un telefono**: la scheda grafica è quella del computer, molto più veloce. Un effetto pesante per la GPU si
  nota meno che sul telefono; per questo contano anche i passaggi e i pezzi per fotogramma, che non dipendono dalla
  velocità della scheda.
- **La sfida tra due telefoni** non è provata, né i popup piccoli (`UNMEASURED`).
- Le prove girano senza rete: una versione vecchia che prendeva il carattere da Google si vede con quello di sistema.

## Dove intervenire

In ordine di quanto si dovrebbe sentire. Blocco = per quanto l'app non risponde al dito, con il processore rallentato 4 volte;
sopra 50 ms si può sentire. I numeri sono del 1° gennaio 2027: prima di lavorare su una voce vanno rimisurati. Le cause vengono
dalle tracce; **le idee sono da provare**. Sistemata una voce, si toglie da qui.

| Scena | Cosa succede | Causa | Idea |
|---|---|---|---|
| **Aprire l'editor del mazzo** (`mazzo-apri`) | blocco di circa 180 ms, poi una sessantina di fotogrammi persi | l'impaginazione delle prime 6 carte, poi le altre 6 sullo schermo, poi `filler()` (`ui/filters.js`): ogni gruppo di 6 carte occupa più di un fotogramma | nessuna: con 3 carte per volta si perdono gli stessi fotogrammi e c'è più lavoro |
| **Aprire il dettaglio di una carta** (`carosello-apri`) | blocco di circa 100 ms al tocco | `showModal()` rende inerte la pagina sotto, e il browser ricalcola lo stile di tutte le carte disegnate nella griglia: sono loro i circa 1600 elementi, non il pannello | nessuna, finché il pannello è un dialog modale. Provato (2/1/2027): segnare `inert` le carte della griglia già prima non cambia niente |
| **Aprire l'elenco dei catalizzatori** dall'editor del mazzo (`mazzo-catalizzatori`) | blocco di circa 200 ms al tocco | la stessa: 80 dei 133 ms di JS e stile sono le carte dell'editor sotto, che diventano inerti; senza di loro ne restano 50 | nessuna, come sopra |
| **Aprire la Collezione** (`collezione-apri`) | blocco di circa 90 ms, poi le carte arrivano per mezzo secondo | l'impaginazione delle prime 6 carte, poi le altre 3 sullo schermo, poi una riga per fotogramma. Dividere le prime ha quasi dimezzato il blocco (da 147 ms) ma costa il 12% di lavoro in più in tutto | |
| **Scorrere il carosello**, e tenere una carta in mano (`carosello-scorri`, `carosello-trascina`) | nessun blocco lungo, ma il thread principale è occupato per circa due terzi del tempo e ci sono 23 passaggi grafici per fotogramma (in battaglia 2–7) | soprattutto disegno e stile, a ogni fotogramma | **provarlo sul telefono**: è la scena in cui la scheda grafica conta di più. Togliere il riflesso, la trasparenza delle vicine, la sfocatura dietro o l'ombra della molecola cambia poco (provati uno alla volta: al massimo il 5% del lavoro) |
| **La prima carta giocata in attacco** (`battaglia-attacco-gioca`) | circa 100 ms di vuoto appena parte il volo, solo la prima volta | la scheda grafica prepara gli effetti del pannello della statistica (gradiente, ombra, rilievo, testo inclinato: ognuno un po'); dal secondo attacco il vuoto non c'è più | nessuna: disegnarne uno prima, fermo e quasi trasparente, non cambia niente |
| **Aprire la tab Sfida** (`tracker-sfida`) | alla prima apertura circa 140 ms di vuoto (83 prima del 1° gennaio 2027 sera), con quasi gli stessi fotogrammi persi in tutto | la scheda grafica: le barre e le molecole dei mazzi e il simbolo di "Sfida un amico", ognuno un po' | disegnare le molecole intarsiate come immagini, come il vetro |

Al limite (blocchi tra 50 e 90 ms): entrare in battaglia, creare una carta con la polvere, filtrare la collezione e l'editor, la bustina che esplode,
"Apri 10", le carte che volano nei mazzi.

## Il vetro come immagine

Fino al 2/1/2027 il pallino della media, la spunta e l'esagono della potenza erano di vetro: immagini trasparenti sopra il colore pieno, perché fatto
di sfumature costava troppo. Ora sono in rilievo, con una sola sfumatura, e le immagini non ci sono più (sono nel commit `4b25615`, `icons/glass/`).
Per fare un'immagine così: disegnare la forma con le sfumature, senza ombra esterna e senza numero, una volta con il
colore nero su fondo nero e una con il bianco su fondo bianco, a 4×. Per ogni pixel l'opacità è `1 - (bianco - nero) / 255` e il colore è `nero / opacità`.
