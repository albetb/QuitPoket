# La "Mano di 3"

Documento di progetto per Claude Code. Descrive le regole della battaglia a carte ([modalita-sfida.md](modalita-sfida.md)):
ogni giocatore ha **3 carte in mano** e sceglie quale giocare, in attacco e in difesa.

Stato: **sono le regole di tutte le battaglie** (dal 23/12/2026). Contro il computer per tutti, con mazzi di 8 carte;
tra due telefoni è aperta a tutti dal 24/12/2026, dopo la prima battaglia vinta. Le regole di prima (mazzi da 10, una carta alla volta, 40 turni) sono state tolte dal codice.
Dove questo documento non dice niente, valgono le decisioni di [modalita-sfida.md](modalita-sfida.md).

Il documento è nato come progetto di una **variante** da provare accanto alle regole di allora: dove parla di
"modalità normale" o "modalità attuale" intende le regole di una carta alla volta, e le parti sulla prova
(l'interruttore "admin", i mazzi da 10 di cui si giocano le prime 8, i nemici `HAND_ENEMIES` accanto a quelli da 10)
sono la storia: ora i mazzi sono di 8 e i nemici da 8 sono `ENEMIES` e `BOSSES`.

## Perché

Con le regole attuali chi difende **non sceglie niente**: guarda la sua carta in cima e spera. Se l'avversario ha carte
forti sceglie sempre una statistica rara con un valore alto, e quasi tutte le carte (soprattutto le comuni) hanno 0
in quella statistica. Con la mano di 3:

- chi difende ha una scelta a ogni turno ("lo blocco o sacrifico la carta peggiore?");
- costruire il mazzo conta di più: conviene coprire tutte le statistiche, non solo avere il totale più alto.

## Regole

| | Modalità attuale | Variante |
|---|---|---|
| Carte nel mazzo | 10 | **8** (le prime 8 del mazzo scelto, vedi sotto) |
| Turni massimi | 40 | **20** |
| Carte in mano | 1 (quella in cima) | **3** |
| Attacco | sceglie la statistica della carta in cima | sceglie **una delle 3 carte** e poi una sua statistica (solo quelle maggiori di 0, come ora) |
| Difesa | nessuna scelta | sceglie **una delle 3 carte**, **vedendo** la carta dell'attaccante (scoperta), quindi la statistica e il valore |
| Pareggio | le carte vanno nel piatto, la scelta passa all'altro | **come ora**: le carte vanno nel piatto, attacca chi difendeva |
| Piatto | sì | sì, lo prende chi vince il turno dopo |

- **La mano**: a inizio partita, dopo il mescolamento, ognuno pesca le prime 3 carte del suo mazzo. Dopo ogni turno
  ognuno ripesca fino a 3 dalla cima del mazzo.
- **Chi vince il turno** mette in fondo al proprio mazzo prima la sua carta, poi quella dell'altro, poi il piatto (come
  ora), e attacca al turno dopo. **A pareggio** le due carte vanno nel piatto e attacca l'altro; se il pareggio mette nel
  piatto le ultime carte di tutti e due, ognuno si riprende le sue (come ora).
- **Meno di 3 carte**: chi ha il mazzo vuoto gioca con le carte che ha in mano (2 o 1).
- **Fine partita**:
  - vince subito chi prende tutte le carte dell'avversario (mazzo e mano vuoti);
  - altrimenti dopo 20 turni vince chi ha **più carte in tutto** (mazzo più mano; il piatto non conta);
  - a pari carte si va allo spareggio: vince chi vince il turno successivo (i pareggi lo allungano, come ora).
- **Le due carte tutte a zero** (Cumarina, Glicole dietilenico): in attacco mostrano solo Cancro con valore 0, come ora.
  Attaccarci perde il turno, o lo pareggia contro un altro 0.
- I numeri (8, 20, 3) vanno in `js/appsettings.js`, accanto a `DECK_SIZE` e `MAX_TURNS`.

### Il pareggio: com'era nella prima prova

*Superato*: nella prima versione il pareggio lo vinceva chi difendeva. Poi è tornato il piatto (vedi in fondo,
"Il pareggio"), per avere una regola sola, la stessa della modalità normale. Il ragionamento di allora:

Con un simulatore (4000 partite per confronto, carte vere, computer "furbo" da tutte e due le parti) la mano di 3 con
il pareggio lasciato all'attaccante **peggiorava** il problema. L'attaccante sceglie tra 3 carte per tutte le loro
statistiche (6–9 combinazioni), chi difende tra 3 carte su una sola statistica. Spesso chi difende non può battere un
5 o un 6, ma può pareggiarlo: se il pareggio lo fa vincere, la difesa ha un obiettivo raggiungibile.

| Mazzo di Rare contro il boss | Attuale | Mano di 3, pareggio all'attaccante | Mano di 3, pareggio nel piatto e scelta all'altro | **Mano di 3, pareggio a chi difende** |
|---|---|---|---|---|
| Don Ciminiera: vittorie | 21% | 3% | 6% | **9%** |
| Baronessa Nicotina: vittorie | 24% | 1% | 7% | **19%** |
| Turni vinti da chi difende | 8–9% | 6–7% | 8–9% | **25–33%** |
| Durata media | ~23 turni | ~10 | ~14 | **~20** |

- Un mazzo che copre tutte le statistiche, contro uno con il totale più alto (stesse rarità): 57% nella modalità attuale,
  52–69% nella variante, secondo la regola del pareggio.
- Tendenza generale: più scelte vogliono dire meno fortuna, quindi il mazzo più forte vince più spesso. Con
  i mazzi deboli contro quelli forti la variante resta più dura della modalità attuale: va tenuto d'occhio provando.
- Il simulatore va rifatto nel repository (`tools/`), con le regole definitive, e serve per scegliere i mazzi dei nemici.

## Accensione, mazzi, progressi

- **Interruttore**: se tra i mazzi del giocatore ce n'è uno chiamato **"admin"** (maiuscole o minuscole non
  contano), **tutte le battaglie contro il computer** si giocano con la variante. Niente altro interruttore: per
  tornare alla modalità normale si rinomina (o si cancella) il mazzo. È lo stesso trucco usato per provare la sfida tra
  due telefoni (`pvpHidden`, commit `98077ce`, tolto in `b2ecbb6`): una funzione pura in `js/duel.js`, con un test.
- **Mazzi**: gli stessi mazzi da 10, di cui si giocano **le prime 8 carte** (nell'ordine del mazzo). Anche il mazzo
  "admin" si può usare per giocare. Lo stato del gioco non cambia struttura: niente `GAME_VERSION` da alzare.
  - Con la variante accesa la potenza dei mazzi nella tab e nel foglio prima della battaglia è calcolata sulle 8 carte
    che si giocano (nell'editor resta sulle 10: si scelgono ancora 10 carte).
- **Progressi e premi**: **gli stessi della modalità attuale** (`duel.won`, una bustina alla prima vittoria di ogni
  battaglia, il boss una volta al giorno). Le battaglie già sbloccate restano sbloccate; quelle nuove si giocano con la
  variante e danno gli stessi premi. Quando la variante sostituirà la modalità attuale, nessuno perde niente.
- **Sfida tra due telefoni**: per ora **resta sulla modalità normale**, anche con il mazzo "admin". La variante a due
  telefoni si costruisce dopo (vedi in fondo).

## Il computer

- **In attacco** sceglie una carta della sua mano e una statistica. Come ora, la strategia cresce con la posizione della
  battaglia:
  - battaglie 1–3 (`rand`): una carta a caso e una sua statistica maggiore di 0 a caso;
  - battaglie 4–6 (`high`): la coppia carta + statistica con il valore più alto;
  - battaglie 7–10 (`smart`): la coppia più difficile da battere (`winOdds`). A parità rischia la carta con il totale
    più basso.
- **In difesa** (nuovo):
  - `rand`: una carta a caso della mano;
  - `high`: la carta con il valore più alto nella statistica attaccata;
  - `smart`: la carta con il totale più basso tra quelle che battono l'attacco; se nessuna, una che lo pareggia (il
    piatto, e l'attacco al computer); se nessuna può, sacrifica la carta con il totale più basso.
- In difesa il computer vede la tua carta, come tu vedi la sua: chi attacca la gioca scoperta.
- *Cambiato dopo la prima prova*: all'inizio chi difendeva conosceva solo la statistica. Chi difende deve vedere che
  cosa sta contrastando, quindi la carta dell'attaccante è scoperta.
- **Mazzi dei nemici da 8** (ora `ENEMIES` e `BOSSES` in `js/enemies.js`; in prova erano `HAND_ENEMIES` e `HAND_BOSSES`,
  accanto a quelli da 10, tolti con il passaggio), scelti con il simulatore (`node tools/sim-hand.mjs`; il suo modo
  `cuts`, che provava tutti i modi di togliere 2 carte dai mazzi da 10, è stato tolto con quei mazzi): a ogni nemico si tolgono le
  **2 carte con il totale più basso**, tranne La Nube (senza Acroleina e Anabasina, così resta più facile dei boss), i Metalli (senza
  36 e 17: con 20 turni erano diventati più facili della Fabbrica) e i
  boss (senza le 2 che li rendono più duri: restano 3 Leggendarie e 5 tra Epiche e Rare). L'ordine delle battaglie
  è quello della modalità normale (tranne 4ª e 5ª, scambiate dopo), quindi anche la strategia per posto. Il test in `tests/hand.test.js` lo
  controlla. Vittorie del giocatore, con le regole attuali (carta scoperta, piatto, 20 turni; media di tre mazzi da 8: Non
  comuni, fino alle Rare, i migliori del gioco):

  | Battaglia | 1–3 | 4 Aldeidi | 5 Nitro | 6 Gruppo 1 | 7 Fabbrica | 8 Metalli | 9 Nube | Boss |
  |---|---|---|---|---|---|---|---|---|
  | Vittorie | ~100% | 72% | 67% | 52% | 45% | 48% | 44% | 21–31% |

  **Questa tabella è di prima di R6.** Dal 31/12/2026 un mazzo vale al massimo 20 punti (i boss 26) e tutti i mazzi
  degli avversari sono stati rifatti: le percentuali nuove, i mazzi e come sono stati scelti sono in
  [modalita-sfida.md](modalita-sfida.md#i-10-nemici). Anche i tre mazzi del giocatore del simulatore ora stanno nei
  punti, quindi non si confrontano con questi numeri.

  (Rifatta il 24/12/2026 con le statistiche 0–5: le Aldeidi sono diventate un po' più facili della Famiglia N, e le due
  battaglie si sono scambiate di posto.) Con il mazzo di sole Non comuni la salita è ripida: 32% alla 4ª, 1% alla 5ª, 0
  dalla 6ª. Con le Rare: 35–57% dalla 6ª alla 9ª, 5–12% contro i boss. Da tenere d'occhio provando.

## La schermata

Parte da quella di adesso (`js/ui/fight.js`, `css/duel.css`): in alto la X e i turni, poi i conteggi, poi i due slot
(il tuo a sinistra, quello dell'avversario a destra), il messaggio e lo spazio dei pulsanti.

- **Conteggi**: le tue carte, il piatto e quelle dell'avversario, come ora. Il numero di ognuno è il
  **totale delle carte, mazzo più mano**, per tutti e due: così si capisce anche quante carte ha in mano chi sta
  finendo il mazzo (con scritto 2, ha 2 carte in mano e 0 nel mazzo), visto che la mano dell'avversario non si vede.
  La carta giocata nello slot conta finché il turno non è finito, e le carte in volo contano solo quando atterrano,
  come ora.
- **La mano dell'avversario non si vede**: si vede solo la sua carta coperta nello slot quando la gioca, come ora.
- **Turni**: su 20.

### La mano

- Sta in basso, nello spazio dei pulsanti. Le carte sono **affiancate, intere** (nessuna sovrapposizione) e ognuna
  occupa **circa un terzo della larghezza**: sono grandi quanto lo spazio permette, in larghezza e in altezza.
- Con 2 o 1 carta restano della **stessa misura**, centrate, con lo spazio vuoto ai lati.
- Le carte in mano hanno **l'ombra**, così sembrano sollevate, ma **stanno ferme**: nessuna animazione di
  galleggiamento (quella resta alle carte negli slot). Sono disegnate da `cardHTML`, senza parallasse.
  Il riflesso di Epiche e Leggendarie c'è solo a mano ferma: mentre una carta si muove sfuma via e poi torna.
- La carta pescata compare alla **fine (a destra)** della mano. L'ordine della mano è solo dell'interfaccia: le regole
  sanno quali carte ci sono, non in che ordine.

### Muovere le carte

La fisica è quella di `js/ui/drag.js`: la carta segue il dito con un po' di
ritardo, si inclina secondo dove la si è presa (il braccio di leva) e si solleva dalla sua ombra. In più:

- **Ogni carta ha una posizione obiettivo** e ci va con un **lerp** a ogni fotogramma
  (`pos += (obiettivo - pos) * min(1, velocità * dt)`), così tutti gli spostamenti sono morbidi e si possono
  interrompere a metà. La velocità della mano è 12, quella di una
  carta trascinata 26 (`TUNE.follow` in `drag.js`, la stessa della bustina) dal 24/12/2026: con 18 restava più
  indietro rispetto al dito (a 1000 px/s circa 55 px invece di 38).
- **Riordinare la mano**: si trascina una carta lungo la mano. Il posto in cui sta per entrare si calcola dalla x del
  dito (il posto di cui il dito è nella metà sinistra). Le altre si spostano e lasciano un varco
  in quel posto. Lasciata, la carta va nel varco.
- **Portata via dalla mano** (il suo centro lontano dalla fila delle carte più di circa un terzo della sua altezza): le
  altre si **richiudono al centro**, perché si veda che è uscita dalla mano; riavvicinata, il varco si riapre dove
  andrà. *Cambiato dopo una prova*: prima il varco restava aperto anche con la carta in alto.
- **Lasciata fuori dalla mano e lontana dallo slot**: torna al suo posto con il lerp.
- Si muovono solo `transform` e `opacity` (regola di [CLAUDE.md](../CLAUDE.md) e [animazioni.md](animazioni.md)).
  Le misure si leggono prima di scrivere gli stili, non a ogni fotogramma dopo averli scritti. Il rettangolo del
  livello della mano si misura quando la mano si mostra (`set()` in `hand.js`), quello dello slot la prima volta che
  serve (`slotNow`), poi restano in memoria fino alla mano successiva; prima si rileggevano a ogni fotogramma.
  Misurato con CPU 4×, trascinando una carta: i ricalcoli forzati dello stile da 121 a 0 ogni 2 s, il JS dei
  fotogrammi dimezzato.
- **Mentre si muove non si ridisegna niente** (dal 24/12/2026, mano e pila): ogni carta ha dall'inizio due livelli
  suoi, la faccia e l'ombra (`will-change` in `duel.css`), così l'ombra dinamica è sfocata una volta sola e poi solo
  spostata; il riflesso aspetta (`.mv` sul contenitore finché qualcosa si muove, `.go` quando la pila esce); gli stili
  uguali non si riscrivono (`write` in `drag.js`); la luce sulla molecola Leggendaria cambia a passi più larghi
  (`MOL_STEP`). L'ombra in movimento è scritta in un posto solo per mano e pila: `castShade` in `drag.js`.
- Mentre si trascina, la tab non deve scorrere né far scorrere niente: lo schermo della battaglia è già fisso.
- **Riduci movimento**: niente inclinazione né sollevamento (come nel carosello), gli spostamenti restano ma brevi.

### Giocare una carta

- Due modi: **toccarla**, sotto gli 8 px di movimento come nel carosello, oppure **trascinarla fino allo slot** e
  lasciarla lì.
  - **Toccata**: vola nello slot in alto a sinistra **ingrandendosi mentre vola**, come le carte che volano nei mazzi
    (`js/ui/flight.js`).
  - **Trascinata**: lasciata sopra lo slot (o abbastanza vicino), ci entra con il lerp, ingrandendosi alla misura dello
    slot.
- Appena una carta lascia la mano, le altre si **ricompattano centrate** con il lerp.
- **In attacco: la pila** (*cambiato dopo la prima prova*: con la mano le barre delle statistiche erano troppo piccole
  da leggere, e scegliere carta e poi statistica erano due passi). Le tue carte stanno **una sopra l'altra in
  verticale**, la prima davanti e intera, e delle altre si vedono sotto di lei il nome, la famiglia e le statistiche.
  Le carte sono grandi quanto lo spazio permette (a 390×844 larghe circa 265 px, a 320×568 circa 155 px): mentre scegli
  gli slot sono nascosti e la pila prende tutto lo spazio sotto il messaggio ("Scegli una statistica").
  - Ogni statistica è un **pulsante**, grande esattamente quanto il quadrato della carta: **un tocco sceglie carta e
    statistica insieme**. Lo dice solo una **lastrina di vetro** trasparente intorno al
    quadrato (la stessa della statistica attaccata), leggera apposta; il dito ha un po' di spazio in più intorno.
    Le statistiche a 0 sono spente, senza vetro (una carta tutta a 0 gioca Cancro, come ora).
  - La pila **sale dal basso**, una carta dopo l'altra; parte due fotogrammi dopo essere stata disegnata (il primo è
    lungo, e un'animazione già partita ne saltava l'inizio: sembrava uno scatto). Toccata una statistica, il volo
    **parte con il tocco** (prima aspettava 160 ms): la carta **vola nello slot rimpicciolendosi**, su una linea
    **quasi dritta** (un arco appena accennato e una piccola inclinazione, con la testa verso dove va: la curva del volo
    dalla mano qui sembrava innaturale; fino al 24/12/2026 si inclinava dalla parte opposta, e sembrava entrare nello
    slot sgommando). **I pulsanti non si vedono sparire** (dal 24/12/2026): la carta della pila e quella nello slot hanno
    le stesse misure, e l'unica differenza, il vetro dei pulsanti non scelti, sparisce in un fotogramma a metà del volo, dove la carta va più veloce
    (`.plain`). Il pulsante scelto tiene il suo vetro, che resta nello slot. Le altre carte escono con il loro vetro. Prima i riquadri sparivano al tocco e a metà volo le statistiche cambiavano misura,
    mentre le altre **scendono sotto lo schermo**. Ognuna resta al suo posto nell'ordine della pila: quelle davanti
    alla carta scelta le passano davanti mentre cadono (portarla davanti di colpo sembrava un salto). Gli slot tornano
    e sotto c'è la **barra stile Persona** della statistica scelta, fissata dov'è: "Tocca per continuare" compare sotto
    di lei e si scopre quando la barra esce. Il computer difende vedendo la tua carta.
  - **Riordinare la pila** (`ui/pile.js`): si prende una carta da qualsiasi punto, anche da un pulsante, e la si
    trascina su o giù. Come nella mano: se il dito si muove di più di 8 px è un trascinamento (e la statistica sotto
    il dito non si gioca), altrimenti è un tocco. La carta segue il dito con la stessa fisica della mano (si inclina e
    si solleva) e sta sopra tutte; le altre lasciano un varco dove andrà: il **gradino più vicino** al bordo alto
    della carta (`slotAt`: nella pila le carte sono tutte alla stessa distanza, la striscia di nome e statistiche).
    Portata via dalla pila (in alto o di lato), le altre si richiudono in basso; lasciata lì, torna al suo posto.
    Lasciata nel varco, prende subito la sua altezza nell'ordine della pila (è vicina al suo posto: si vede appena).
    Non si gioca trascinandola: in attacco serve anche la statistica, e la sceglie solo il tocco.
    Mentre una carta si muove (trascinata o verso il suo posto) la sua ombra e quella della molecola Leggendaria
    seguono il sole da dove sta la carta, come nella mano (`draw` in `pile.js`, da `ray()`; l'ombra si allontana e
    si schiarisce mentre la carta è sollevata); ferme, tornano al CSS (`light`). Fino al 23/12/2026 restavano come
    a riposo durante il trascinamento e scattavano al loro posto quando la carta si fermava.
    Le carte della pila hanno un livello loro (`will-change` su `.pl-c`, come le carte della mano): senza, ogni
    fotogramma del trascinamento ridisegnava le carte intere con la loro ombra (`drop-shadow`), e sul telefono il
    movimento era lento e pesante. Misurato su 2,5 s di trascinamento: il disegno è passato da 150 a 6 ms.
    **La pila nasce già a misura** (dal 23/12/2026): `makePile` misura lo spazio vuoto e scrive le carte una volta
    sola, con larghezza e posto; le proporzioni della carta (altezza e striscia visibile, in rapporto alla larghezza)
    si misurano una volta per sessione su una carta di 100 px (`ratios` in `pile.js`). Prima ogni pila era impaginata
    tre volte mentre saliva. Al tocco su una statistica `pickPile` misura tutto prima di scrivere e lascia la pila
    fissata dov'è, invece di spostarla nel livello dei voli (che la ricostruiva). Le carte scoperte sugli slot sono
    piatte (solo il fronte, `faceUp` in `fight.js`): il retro non si vede mai. Misurato con CPU 4×: la pila che sale
    da un compito di 223 ms a 40, il tocco su una statistica da 83 a circa 50 ms.
  - **L'ordine resta**: la pila mostra le carte nell'ordine della mano, e il nuovo ordine torna alla mano
    (`hand.reorder`): vale anche in difesa e nei turni dopo; la carta pescata arriva in fondo. Il motore non cambia.
    Mentre sale, una carta non si prende (un tocco su una statistica sì).
  - Non si torna indietro, come contro il computer nella modalità normale.
- **La stessa carta due volte in mano**: una sostanza può stare in tutti e due i mazzi, e vincendo la copia
  dell'avversario ne hai due. Il motore lo regge (cerca le carte per posizione); l'interfaccia no, finché le
  riconosceva per numero: la mano della difesa ne mostrava una sola (una mano di 2 con il mazzo pieno) e la pila
  faceva volare tutte e due le copie, con il confronto giocato due volte. Ora la mano dà a ogni copia una chiave sua
  (`keysOf` in `fight.js`), e anche la pila le riconosce per chiave.
- **Gli ultimi turni**: la scritta del turno diventa **arancione** nei 4 turni prima dell'ultimo e **rossa, con un
  leggero lampeggio**, nell'ultimo (anche nella modalità normale), perché la fine non arrivi di sorpresa.
  - In `js/ui/fight.js`: `choosePile`, `layPile`, `pickPile`; stili `.pl` in `css/duel.css`. La mano di `ui/hand.js`
    resta per la difesa (le sue funzioni per riprendere una carta dallo slot sono state tolte).
- **In difesa**: il computer ha già giocato la sua carta **scoperta** nello slot di destra, e sotto il messaggio
  ("Il Gruppo 1 sceglie", poi "Scegli una carta") arriva la sua **barra rossa** con la statistica e il valore, come
  nella modalità normale, in alto nello spazio dei pulsanti; la mano sta in fondo, sotto la barra. Scegli una carta: **appena arriva nello slot parte il confronto**,
  senza conferma e senza poterci ripensare.
  - **La statistica attaccata si evidenzia** su tutte le carte della battaglia, in difesa (dal 24/12/2026) e in attacco
    (dal 30/12/2026; la carta dell'altro la mostra solo quando è girata), in modo leggero: una
    lastrina di vetro trasparente intorno al suo quadrato; le altre restano come sono. Il vetro è dipinto (velo, bordo
    lucido, riflesso, ombra), senza `backdrop-filter`: sfocherebbe il simbolo e peserebbe durante i voli. Sta su `#fight` (`data-hit`, `hit()` in `fight.js`) e non
    sulle carte, perché la carta giocata viene ridisegnata nello slot e copiata nel volo verso il mazzo, e deve restare
    uguale; si spegne al turno dopo, quando non c'è più nessuna carta (e se tra due telefoni si riprende la carta
    dallo slot o si annulla il turno).
  - **Il valore sopra ogni carta**: con 3 carte affiancate le icone e i numeri delle statistiche sono troppo piccoli,
    quindi sopra ogni carta della mano compare un **numero grande**: il suo valore nella statistica scelta
    dall'attaccante (con l'icona di quella statistica). È un'etichetta che sta sopra la carta, non dentro:
    non cambia l'HTML della carta. Compare quando arriva la statistica, va via quando la carta parte, e si sposta con
    la carta se la trascini. È la pillola dei valori sotto le carte giocate: **verde** se la carta vince il turno
    (valore più alto di quello dell'attaccante), **grigia** se lo pareggia (il piatto) e **rossa** se lo perde.
- **Confronto e carte al vincitore**: come ora (`flight.js`). Le due carte volano nel mazzo di chi vince; i conteggi
  contano le carte in volo solo quando atterrano.
- **Il turno dopo**: quando tocca di nuovo a te difendere, la mano **risale dal basso già con la carta nuova** (la
  terza), senza un'animazione di pesca a parte; in attacco la pila ha già la carta nuova.
- **Tenere premuto** contro il computer (i turni vanno avanti da soli): si ferma a ogni scelta, quindi a ogni turno,
  perché nella variante scegli anche in difesa.

### Misure da controllare

- La schermata non deve scorrere: altezze in `dvh`, come ora. Gli slot hanno la stessa misura della modalità normale:
  la mano (con la barra rossa sopra) chiede meno spazio delle cinque barre.
- Il volo dalla mano allo slot e ritorno è come quello nei mazzi: su un arco, la carta si gira lungo la sua strada e
  si inclina in 3D, poi si raddrizza arrivando. Le carte rimaste scivolano giù (in un tempo fisso, non con il lerp:
  partirebbe troppo veloce) mentre la carta vola.
  Verso lo slot l'arco è basso (23/12/2026): la carta sale già un po' verso lo slot invece che dritta in su, più diretta.
  Abbassato ancora il 24/12/2026, di circa un terzo (`flight()` in `ui/hand.js`: più sono vicine le due frazioni di `p[1]`, più è dritto).
- A riposo la mano è un ventaglio leggero (23/12/2026): carte più grandi con gli stessi margini ai lati, ognuna sopra
  quella alla sua sinistra solo per il bordo colorato (il valore sopra resta ben visibile), quelle ai lati girate di
  1,8° verso l'esterno e un po' più in basso (`OVERLAP`, `TILT`, `DROP` in `ui/hand.js`).
- In difesa la barra rossa sta a metà tra il messaggio e le carte della mano.
- Da provare a **390×844** e **320×568**. A 320 una carta della mano è larga circa 95 px: il nome e le icone delle
  statistiche devono restare leggibili (eventualmente con una versione più semplice della carta, come `mode: 'flat'`).

## Da decidere più avanti

- **Il pareggio** (*deciso*: piatto, e attacca l'altro). Il confronto del simulatore con la carta scoperta (1500
  partite, computer furbo da tutte e due le parti), vittorie del giocatore:

  | Mazzo contro | Pareggio a chi difende | Piatto, chi attacca riattacca | Piatto, attacca l'altro |
  |---|---|---|---|
  | Rare contro Fabbrica | 45% | 100% | 27% |
  | Rare contro Nicotina | 5% | 0% | 1% |
  | Migliori contro Nicotina | 50% | 84% | 58% |
  | Solo carte con un 6 contro Nicotina | 52% | 100% | 58% |
  | Solo carte con un 6 contro Migliori | 48% | 96% | 58% |
  | Turni vinti da chi difende | 13–40% | 0–20% | 0–19% |

  Con il pareggio a chi difende un 6 si ferma con un altro 6, e un mazzo fatto solo di carte con un 6 (ce ne sono 10,
  quasi tutte Epiche e Leggendarie) non vince sempre. Con il piatto, e chi attacca che riattacca, quel mazzo vince quasi
  sempre. Con il piatto e la scelta all'altro (come nella modalità normale) è a metà, ma la difesa non vince quasi mai.
  Scelta quest'ultima: una regola sola per tutto il gioco, e una regola fissa (il pareggio non vince mai, a qualunque
  valore). In difesa il pareggio serve a prendersi l'attacco.

- **Tutorial e spiegazioni** (*fatto*): durante la prova niente tutorial per la variante; ora i fumetti della prima
  battaglia sono quelli della mano (vedi [modalita-sfida.md](modalita-sfida.md#primo-ingresso-e-spiegazioni)). La spiegazione del pareggio (`seen.tie`) vale
  già anche per la variante, e compare la prima volta che si pareggia.
- **Testi**: anche quelli della prova vanno in `locales/it.js`, `en.js` ed `es.js` (lo richiede `npm run i18n`).
- **Sfida tra due telefoni con la variante** (dopo la prova contro il computer):
  - le mani si ricalcolano su tutti e due i telefoni dal seme comune e dalle mosse, come ora la carta in cima.
    Nessuno dei due telefoni mostra la mano dell'altro;
  - ogni carta della mano ha una **forma**: cerchio, triangolo o quadrato (basta, la mano è di 3; niente colori). Chi
    attacca dice la forma e poi la statistica ("triangolo, cancerogeno"), chi difende dice solo la sua forma
    ("quadrato"), e ognuno tocca sul suo telefono la carta coperta dell'altro con quella forma;
  - la forma è della carta, non del posto sullo schermo: se riordini la mano, ogni carta tiene la sua. La carta
    pescata prende la forma di quella appena giocata, così le tre forme sono sempre tutte diverse;
  - la mossa diventa carta + statistica dell'attaccante e carta del difensore. Si alza `PROTO` in `pvp.js`, così un
    telefono con le regole vecchie rifiuta il QR. Il QR porta 8 carte invece di 10;
  - il codice di controllo e "Annulla ultimo turno" restano come ora.
- **Se la variante sostituisce la modalità attuale** (*fatto* il 23/12/2026; il codice delle regole vecchie è stato tolto
  dopo, quando anche la sfida tra due telefoni ha avuto la mano): tolto l'interruttore "admin", i mazzi passano a 8 carte
  (l'editor ne chiede 8), aggiornati [modalita-sfida.md](modalita-sfida.md), [decisioni.md](decisioni.md) e
  [CLAUDE.md](../CLAUDE.md).

## Da fare (dopo il passaggio del 23/12/2026)

Fatto il 23/12/2026 (non ancora in un commit al momento di scrivere):
- la Mano di 3 è il gioco base contro il computer, con i mazzi da 8;
- le fasce della potenza sono 24/40/60/80 (15/30/45/60 dal 24/12/2026, con le statistiche 0–5);
- il tutorial è la prima battaglia;
- il messaggio e la bustina in più per chi aveva già vinto la Griglia;
- "Sfida un amico" mostrava "Prossimamente", tranne per il mazzo "admin" (tolto il 24/12/2026: ora è aperta a tutti).

I dettagli sono in [modalita-sfida.md](modalita-sfida.md).

Resta questo, in ordine.

### 1. Sfida un amico con la Mano di 3

**Costruita il 23/12/2026** (provata su due schede del browser, non ancora su due telefoni veri). Decisioni prese con
l'utente:

- **Il turno**: chi attacca sceglie dalla pila, come contro il computer, e dice «forma, statistica». Chi difende tocca
  quella forma fra le 3 carte coperte dell'altro e la carta va nel suo posto, **ancora coperta**. Poi tocca la
  statistica, fra **tutte e 5**, sempre uguali e senza valori. Scelte tutte e due, dopo un secondo la carta si gira, e
  chi difende gioca una sua carta dalla mano. Infine dice la forma della sua carta, che chi attacca tocca. Ogni
  telefono mostra il risultato appena sa tutto.
- **Le forme**: la mano usa cerchio, triangolo e quadrato, contornati in un tondo. Il codice di controllo ora usa altre
  forme, piene e colorate: stella, rombo, croce, cuore, luna e goccia.
- **Non si sbircia** (dal 30/12/2026; prima la carta si girava appena toccata la forma, comparivano solo le sue
  statistiche e se ne poteva provare un'altra): chi difende può cambiare forma e statistica solo **prima** che la carta si
  giri (ogni cambio fa ripartire il secondo di attesa, `TURN_WAIT`); dopo no, nemmeno ricaricando la pagina. Finché è
  coperta, nella pagina c'è solo un dorso, uguale per tutte.
- **La mossa impossibile**: se la carta scelta non può giocare quella statistica (vale 0) non si gira e compare "Non torna:
  ricontrolla con l'altro giocatore". La statistica si toglie, la forma resta, e si corregge quella sbagliata.
- **Gli errori**: girata la carta, chi difende corregge solo con "Rifai il turno". Dopo il risultato c'è "Rifai il turno" (l'ex "Cambia statistica"), e a inizio turno
  "Annulla ultimo turno". Per chi attacca, il tocco sulla forma dell'altro risolve subito il turno: se sbaglia, usa
  "Rifai il turno".

Nel codice:

- `pvp.js`: `MARKS`, `cardOfMark`, `playMove`; `replay` usa `newHand`. Una mossa è `[forma di chi attacca, statistica,
  forma di chi difende]`, cioè quello che si dice a voce, uguale sui due telefoni. Il codice di controllo comprende le
  mani e le loro forme. `PROTO` è 7 (6 prima delle statistiche 0–5), e una partita salvata ha `proto`: quelle delle regole vecchie vengono scartate
  (`playable` in `ui/pvp.js`).
- `pvp.js`, `canAttack`: la forma e la statistica dette sono una mossa possibile? Lo chiede chi difende prima di girare
  la carta. La carta già girata sta nella partita salvata (`turned`: forma e statistica) finché il turno non è giocato o rifatto.
- `ui/fight.js`: `foeMarks`, `tapMark`, `defStat`, `waitTurn`, `turnFoe`, `defend`, `commit`; `marked()` mette la forma sulle carte della
  pila e della mano (`face` di `makeHand`).
- I testi sono `pvp.*` (sayAtt, tapFoe, defendStat, wrong, play, sayDef, restat, foeHand, mark.*) e la spiegazione
  `pvp.introP2`.

**Resta**:

- provarla su due telefoni veri, anche in lingue diverse.

"Prossimamente" è stato tolto il 24/12/2026: `pvpHTML` in `ui/duel.js` la blocca solo finché non si vince la prima
battaglia.

### 2. Togliere le regole vecchie (*fatto* il 23/12/2026)

- `js/battle.js` tiene solo `rng`, `shuffle`, `options` e `winOdds` (tolti `newBattle`, `playTurn`, `cpuPick`); è
  rimasto un modulo a sé, senza spostarli in `hand.js`. Tolto `MAX_TURNS` da `appsettings.js`.
- `js/ui/fight.js`: tolto il ramo di una carta alla volta (`showBars`, `showDefence`, `pickStat`, `cpuTurn`, il ramo
  `else` di `reveal`, `onField`, `maxTurns()`) e `cfg.hand`, che ora è sempre vero (non si passa più a `start`).
- `js/ui/hand.js`: tolte `pull`, `pullOut`, `fromOf` e il volo di ritorno nella mano.
- `css/duel.css`: tolti `.ft-bars.all` e `.sb.out` (con `sbout`); le altre `.ft-bars` servono ancora (barra stile
  Persona, barra rossa, statistiche in difesa tra due telefoni).
- `tests/battle.test.js`: tolti i test delle regole vecchie; restano `rng`, `shuffle`, `options`, `winOdds`, i nemici
  e il boss del giorno.
- Testi: tolto `pvp.say`, l'unico che non usava più nessuno.
- Documenti: [modalita-sfida.md](modalita-sfida.md) riscritto con le regole di adesso, aggiornati
  [decisioni.md](decisioni.md) e [CLAUDE.md](../CLAUDE.md), e questo documento ha un titolo nuovo (il nome del file
  resta, per non rompere i collegamenti).
- `sw.js`: `CACHE` alzato.

### 3. Da tenere d'occhio provando

- **I testi dei fumetti del tutorial** (`tut.*`) e del messaggio del cambio (`redo.*`): l'utente li deve ancora
  rileggere sul telefono.
- **La difficoltà con i mazzi da 8**:
  - chi ha solo Comuni e Non comuni sale ripido (vedi la tabella sopra, in "Il computer");
  - si possono rivedere i nemici con `node tools/sim-hand.mjs`.
- **Il passaggio sui telefoni veri**: un gioco vecchio ripreso da un backup passa da `duelOf` e viene tagliato anche
  lui (manca `duel.v`). Controllare che il messaggio compaia una volta sola anche dopo un ripristino.

## Dove sta nel codice

- Regole: `js/hand.js` (puro: `newHand`, `playHand`, `cpuAttack`, `cpuDefend`, `cardsOf`; i pezzi comuni `rng`,
  `shuffle`, `options`, `winOdds` in `js/battle.js`), numeri in `js/appsettings.js`
  (`DECK_SIZE`, `HAND_TURNS`, `HAND_SIZE`).
- La mano sullo schermo: `js/ui/hand.js` (la geometria pura è testata: `places`, `cardWidth`, `insertAt`). Le carte
  stanno in un livello sopra tutta la battaglia (`.hd`), e le loro posizioni vengono dallo spazio dei pulsanti
  (`#ftAct`), misurato a ogni turno.
- La battaglia: `js/ui/fight.js` (le funzioni `nextHand`, `choosePile`, `pickPile`, `chooseCard`, `cpuHand`,
  `onArrive`, `reveal`); confronto, voli nei mazzi, fine partita e "tieni premuto" erano gli stessi della modalità normale.
- Il tutorial: `tipsFor` e `tipsAfter` in `fight.js` (testi `tut.*`), con `cfg.tutorial` dato da `ui/duel.js` per la
  prima battaglia finché `seen.learn` non c'è.

## Ordine di lavoro (fatto)

1. **Motore puro della variante, con i test** (accanto a `js/battle.js`, che resta per la modalità normale): mani,
   pesca, scelta di carta e statistica, pareggio a chi difende, fine partita a 20 turni con le carte in tutto,
   difesa del computer. Stesso seme e stesse scelte = stessa partita.
2. **Simulatore in `tools/`** e **mazzi dei nemici da 8**: scelti, ordinati per difficoltà, con il test.
3. **Interruttore "admin"** in `js/duel.js` (puro, con test), e le prime 8 carte del mazzo.
4. **Schermata**: la mano (misure, ombra, lerp, riordino, varco), il gioco con tocco e trascinamento, il volo nello
   slot, la mano che scende e risale, le barre, il ripensamento, la difesa, i conteggi senza piatto.
5. Testi in tre lingue, `sw.js` (`CACHE` e i file nuovi in `APP`), `modulepreload` in `index.html` per i moduli nuovi,
   prova nel browser a 390×844 e 320×568.
