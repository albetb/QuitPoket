# La "Mano di 3"

Le regole della battaglia a carte e la sua schermata: ogni giocatore ha **3 carte in mano** e sceglie quale giocare, in
attacco e in difesa. Valgono in tutte le battaglie, contro il computer e tra due telefoni. La tab Sfida, i mazzi, i nemici,
i premi e la sfida tra due telefoni sono in [modalita-sfida.md](modalita-sfida.md).

## Perché una mano

Con una carta sola chi difende **non sceglie niente**: guarda la carta in cima e spera. Con la mano di 3:

- chi difende ha una scelta a ogni turno ("lo blocco o sacrifico la carta peggiore?");
- costruire il mazzo conta di più: conviene coprire tutte le statistiche, non solo avere il totale più alto.

Più scelte vogliono dire meno fortuna, quindi il mazzo più forte vince più spesso: da tenere a mente cambiando i nemici.

## Regole

I numeri sono in `js/appsettings.js` (`DECK_SIZE` 8, `HAND_TURNS` 20, `HAND_SIZE` 3).

- **La mano**: a inizio partita, dopo il mescolamento, ognuno pesca le prime 3 carte del suo mazzo. Dopo ogni turno
  ognuno ripesca fino a 3 dalla cima del mazzo. Chi ha il mazzo vuoto gioca con le carte che ha in mano (2 o 1).
- **Attacco**: si sceglie una delle 3 carte e una sua statistica maggiore di 0, e la si gioca scoperta.
- **Difesa**: **vedendo** la carta, la statistica e il valore dell'attaccante, si sceglie una delle proprie 3 carte.
- **Chi vince il turno** mette in fondo al proprio mazzo prima la sua carta, poi quella dell'altro, poi il piatto, e
  attacca al turno dopo.
- **A pareggio** le due carte vanno nel piatto, che prende chi vince il turno dopo, e attacca l'altro. Se il pareggio mette
  nel piatto le ultime carte di tutti e due, ognuno si riprende le sue.
- **Fine partita**:
  - vince subito chi prende tutte le carte dell'avversario (mazzo e mano vuoti);
  - altrimenti dopo 20 turni vince chi ha **più carte in tutto** (mazzo più mano; il piatto non conta);
  - a pari carte si va allo spareggio: vince chi vince il turno successivo (i pareggi lo allungano).
- **Le due carte tutte a zero** (Cumarina, Glicole dietilenico): in attacco mostrano solo Cancro con valore 0.
  Attaccarci perde il turno, o lo pareggia contro un altro 0.

**Perché il pareggio passa l'attacco all'altro**: se chi attacca riattacca, un mazzo fatto solo di carte con il valore
massimo vince quasi sempre; se il pareggio lo vince chi difende serve una seconda regola da imparare. Così c'è una regola
sola per tutto il gioco, e in difesa il pareggio serve a prendersi l'attacco.

## Il computer

La strategia cresce con la posizione della battaglia, non con il nemico:

| Battaglie | In attacco | In difesa |
|---|---|---|
| 1–3 (`rand`) | una carta a caso e una sua statistica maggiore di 0 a caso | una carta a caso della mano |
| 4–6 (`high`) | la coppia carta + statistica con il valore più alto | la carta con il valore più alto nella statistica attaccata |
| 7–10 (`smart`) | la coppia più difficile da battere (`winOdds`); a parità rischia la carta con il totale più basso | la carta con il totale più basso tra quelle che vincono; se nessuna, una che pareggia; se nessuna può, sacrifica quella con il totale più basso |

In difesa il computer vede la tua carta, come tu vedi la sua, ma mai la tua mano. I mazzi dei nemici e le percentuali di
vittoria sono in [modalita-sfida.md](modalita-sfida.md#i-10-nemici).

## La schermata

`js/ui/fight.js`, `css/fight.css`: in alto la X e i turni, poi i conteggi, poi i due slot (il tuo a sinistra, quello
dell'avversario a destra), il messaggio e lo spazio dei pulsanti.

- **Conteggi**: le tue carte, il piatto e quelle dell'avversario. Il numero è il **totale delle carte, mazzo più mano**: così
  si capisce anche quante carte ha in mano chi sta finendo il mazzo. La carta giocata nello slot conta finché il turno non è
  finito, e le carte in volo contano solo quando atterrano.
- **La mano dell'avversario non si vede**: contro il computer si vede solo la carta che gioca.
- **Gli ultimi turni**: la scritta del turno diventa **arancione** nei 4 turni prima dell'ultimo e **rossa, con un
  leggero lampeggio**, nell'ultimo, perché la fine non arrivi di sorpresa.
- **Tenere premuto** contro il computer fa andare avanti i turni da soli; si ferma a ogni scelta, quindi a ogni turno.

### La mano (difesa)

- Sta in basso, nello spazio dei pulsanti: un ventaglio leggero di carte grandi quanto lo spazio permette, ognuna sopra
  quella alla sua sinistra solo per il bordo colorato, quelle ai lati girate di 1,8° verso l'esterno e un po' più in basso
  (`OVERLAP`, `TILT`, `DROP` in `ui/hand.js`).
- Con 2 o 1 carta restano della **stessa misura**, centrate.
- Le carte hanno **l'ombra** ma **stanno ferme**: galleggiano solo quelle negli slot. Sono disegnate da `cardHTML`,
  senza parallasse. Il riflesso di Epiche e Leggendarie c'è solo a mano ferma.
- La carta pescata compare **a destra**. L'ordine della mano è solo dell'interfaccia: le regole sanno quali carte ci sono, non
  in che ordine.
- Il computer ha già giocato la sua carta **scoperta** nello slot di destra, e sotto il messaggio arriva la sua **barra
  rossa** con la statistica e il valore, a metà tra il messaggio e le carte della mano.
- **Il valore sopra ogni carta**: un numero grande con l'icona della statistica attaccata, **verde** se la carta vince il
  turno, **grigio** se pareggia, **rosso** se perde. È un'etichetta sopra la carta, non dentro: compare quando arriva la
  statistica, va via quando la carta parte e si sposta con lei.
- Si gioca una carta **toccandola** o **trascinandola nello slot**. Appena arriva parte il confronto, senza conferma e senza
  poterci ripensare.
- Quando tocca di nuovo a te difendere, la mano **risale dal basso già con la carta nuova**.

### La pila (attacco)

- Le tue carte stanno **una sopra l'altra in verticale**, la prima davanti e intera; delle altre si vedono sotto di lei il
  nome, la famiglia e le statistiche. Mentre scegli gli slot sono nascosti e la pila prende tutto lo spazio sotto il messaggio
  (a 390×844 le carte sono larghe circa 265 px, a 320×568 circa 155 px).
- Ogni statistica è un **pulsante**, grande esattamente quanto il quadrato della carta: **un tocco sceglie carta e statistica
  insieme**. Lo dice solo una **lastrina di vetro** trasparente intorno al quadrato, leggera apposta; il dito ha un po' di
  spazio in più intorno. Le statistiche a 0 sono spente, senza vetro.
- La pila **sale dal basso**, una carta dopo l'altra; parte due fotogrammi dopo essere stata disegnata (il primo è lungo, e
  ne salterebbe l'inizio).
- Toccata una statistica, il lancio **parte con il tocco**: la carta **si sfila verso l'alto da dietro le altre e sbatte nello
  slot** (2/1/2027, vedi "La carta sbattuta sul tavolo" in [animazioni.md](animazioni.md#la-carta-sbattuta-sul-tavolo)). Il vetro dei pulsanti non
  scelti sparisce in un fotogramma a metà del volo (`.plain`); quello scelto resta nello slot.
  Le altre carte scendono sotto lo schermo, ognuna al suo posto nell'ordine della pila.
- Sotto gli slot arriva la **barra** della statistica scelta; "Tocca per continuare" si scopre quando la barra esce. Contro il
  computer non si torna indietro.
- **Riordinare la pila** (`ui/pile.js`): si prende una carta da qualsiasi punto, anche da un pulsante, e la si trascina su o
  giù. La carta sta sopra tutte; le altre lasciano un varco sul **gradino più vicino** (`slotAt`). Portata via dalla pila, le
  altre si richiudono in basso; lasciata lì, torna al suo posto. Non si gioca trascinandola: in attacco serve anche la
  statistica. Mentre sale una carta non si prende (un tocco su una statistica sì).
- **L'ordine resta**: il nuovo ordine torna alla mano (`hand.reorder`) e vale anche in difesa e nei turni dopo.
- **La pila nasce già a misura**: `makePile` misura lo spazio vuoto e scrive le carte una volta sola; le proporzioni della
  carta si misurano una volta per sessione (`ratios`). Al tocco `pickPile` misura tutto prima di scrivere e lascia la pila
  dov'è. Le carte scoperte sugli slot hanno solo il fronte (`faceUp` in `fight.js`).

### La statistica attaccata

Si evidenzia su tutte le carte della battaglia, in difesa e in attacco (la carta dell'altro la mostra solo quando è girata),
con una lastrina di vetro intorno al suo quadrato. Il vetro è dipinto, senza `backdrop-filter`: sfocherebbe il simbolo e
peserebbe durante i voli. Sta su `#fight` (`data-hit`, `hit()` in `fight.js`) e non sulle carte, perché la carta giocata
viene ridisegnata nello slot e copiata nel volo verso il mazzo; si spegne al turno dopo.

### Muovere le carte

La fisica è quella di `js/ui/drag.js` ([animazioni.md](animazioni.md#trascinare)). In più:

- **Ogni carta ha una posizione obiettivo** e ci va con un **lerp** a ogni fotogramma (`SPEED` 12 al secondo): gli
  spostamenti sono morbidi e si possono interrompere a metà.
- **Riordinare la mano**: il posto in cui una carta sta per entrare si calcola dalla x del dito. Le altre lasciano un varco lì.
- **Portata via dalla mano** (il centro lontano dalla fila più di circa un terzo della sua altezza): le altre si
  **richiudono al centro**; riavvicinata, il varco si riapre.
- **Lasciata fuori dalla mano e lontana dallo slot**: torna al suo posto.
- **Toccata** (meno di 8 px di movimento) **o lasciata sullo slot**: si solleva verso di te e sbatte nello slot (`flight()` in `ui/hand.js`);
  lasciata mentre si muove, continua per un attimo dove la lanciava il dito. Le carte rimaste si ricompattano al centro in un tempo fisso.
- Si muovono solo `transform` e `opacity`. Le misure si leggono prima di scrivere gli stili e restano in memoria fino alla
  mano successiva (`set()` e `slotNow` in `hand.js`).
- **Mentre si muove non si ridisegna niente**: ogni carta ha dall'inizio due livelli suoi, la faccia e l'ombra
  (`will-change` in `fight.css`); il riflesso aspetta (`.mv`, `.go` quando la pila esce); gli stili uguali non si riscrivono
  (`write` in `drag.js`); la luce sulla molecola Leggendaria cambia a passi larghi (`MOL_STEP`). L'ombra in movimento è
  scritta in un posto solo per mano e pila: `castShade` in `drag.js`.
- **Riduci movimento**: niente inclinazione né sollevamento, gli spostamenti restano ma brevi.
- **La stessa carta due volte in mano**: una sostanza può stare in tutti e due i mazzi, e vincendo la copia dell'avversario ne
  hai due. Mano e pila riconoscono le copie da una chiave loro (`keysOf` in `fight.js`), mai dal numero della carta.

### Misure

- La schermata non deve scorrere: altezze in `dvh`.
- Da provare a **390×844** e **320×568**. A 320 una carta della mano è larga circa 95 px: il nome e le icone delle
  statistiche devono restare leggibili.

## Dove sta nel codice

- Regole: `js/hand.js` (puro: `newHand`, `playHand`, `cpuAttack`, `cpuDefend`, `cardsOf`; i pezzi comuni `rng`,
  `shuffle`, `options`, `winOdds` in `js/battle.js`). Stesso seme e stesse scelte = stessa partita.
- La mano sullo schermo: `js/ui/hand.js` (la geometria pura è testata: `places`, `cardWidth`, `insertAt`). Le carte
  stanno in un livello sopra tutta la battaglia (`.hd`), e le loro posizioni vengono dallo spazio dei pulsanti
  (`#ftAct`), misurato a ogni turno.
- La battaglia: `js/ui/fight.js` (`nextHand`, `choosePile`, `pickPile`, `chooseCard`, `cpuHand`,
  `onArrive`, `reveal`); stili `.pl` e `.hd` in `css/fight.css`.
  Il lancio dalla pila allo slot è `intoSlot` in `ui/flight.js` (puro), con `throwAt` e `throwWay` in comune con la mano; il colpo è `impact`.
- Tra due telefoni: `foeMarks`, `tapMark`, `defStat`, `waitTurn`, `turnFoe`, `defend`, `commit` in `ui/fight.js`; `marked()`
  mette la forma sulle carte della pila e della mano. In `pvp.js`: `MARKS`, `cardOfMark`, `playMove`, e `canAttack` (la forma
  e la statistica dette sono una mossa possibile?), che chi difende chiede prima di girare la carta. La carta già girata sta
  nella partita salvata (`turned`) finché il turno non è giocato o rifatto; finché è coperta, nella pagina c'è solo un dorso.
- Il tutorial: `tipsFor` e `tipsAfter` in `fight.js` (testi `tut.*`), con `cfg.tutorial` dato da `ui/duel.js` per la
  prima battaglia finché `seen.learn` non c'è.
- Il simulatore: `node tools/sim-hand.mjs`.
