# Modalità sfida

Documento di progetto per Claude Code. Descrive la tab **Sfida**: battaglie a carte contro il computer e, più avanti, una sfida tra due giocatori nella stessa stanza, senza server.

> **Dal 23/12/2026 le battaglie contro il computer hanno le regole della "Mano di 3"**: mazzi di 8 carte, 3 in mano,
> si sceglie la carta anche in difesa, 20 turni. Le regole, la schermata e i nemici da 8 sono in
> [variante-mano.md](variante-mano.md), che vale dove questo documento dice altro (10 carte, 40 turni, una carta alla
> volta, la simulazione dei nemici da 10). Le regole vecchie restano solo nella sfida tra due telefoni, finché non
> viene rifatta con la mano (vedi "Sbloccata solo per chi prova" più sotto); per ora è "Prossimamente" per tutti.
>
> - **Mazzi da 8**: ai mazzi già salvati si tolgono le ultime 2 carte (`duelOf` in `duel.js`, una volta sola:
>   `duel.v = 2`). La potenza è sulle 8 carte, con le fasce `POWER_TIERS` 24/40/60/80.
> - **Il tutorial nuovo è la prima battaglia** (la Griglia): i fumetti (`seen.learn`) compaiono finché non la si
>   gioca fino alla fine una volta. Prima del primo attacco: le 3 carte in mano e la pila (tocca una statistica,
>   trascina per riordinare); prima della prima difesa: la carta scoperta dell'avversario e i valori sopra le tue
>   carte; dopo il primo turno vinto: chi vince attacca; poi lo scopo (le carte in tutto dopo 20 turni); il consiglio
>   sulle statistiche rare dal 4° turno; il pareggio la prima volta che capita (`seen.tie`, come prima).
> - **Chi aveva già vinto la prima battaglia** (`duel.won` > 0 nei giochi di prima) ha `duel.redo`: la Griglia
>   torna a dare il suo pacchetto, una volta sola (`rewardState` la dà come `'first'`, `winBattle` toglie `redo`
>   senza toccare `won`). La prima volta che apre la tab dopo il cambio, un messaggio (`redoDlg`, `seen.redo`, una
>   volta sola) spiega che le regole sono cambiate e che rigiocando la prima battaglia riceve un altro pacchetto:
>   "Gioca" apre il foglio della Griglia (senza mazzo, quello chiede di crearne uno), "Più tardi" chiude e il
>   pacchetto resta lì. Alla fine della battaglia rivinta non compare "sbloccato" (non si apre niente di nuovo).
> - **Sbloccata solo per chi prova**: "Sfida un amico" è disattivata con "Prossimamente", tranne per chi ha un
>   mazzo chiamato "admin" (maiuscole o minuscole non contano: `tester` in `duel.js`), per cui vale come prima
>   (sbloccata dalla prima vittoria). Con i mazzi da 8 il QR porta 8 carte: `PROTO` è passato a 5.

**Prima versione: solo battaglie contro il computer.** Il pulsante della sfida tra due giocatori c'è già, ma è disattivato con la scritta **"Prossimamente"**. Tutto quello che riguarda il QR e i due telefoni (da "Sfida tra due giocatori: decisioni" in poi) è la seconda versione.

Stato: **prima versione costruita** (battaglie contro il computer); **seconda versione (sfida tra due giocatori) costruita, da provare su due telefoni veri**.

Codice: `js/battle.js` (regole, puro), `js/enemies.js` (nemici e boss del giorno), `js/duel.js` (mazzi, progressi, premi), `js/pvp.js` (sfida tra due giocatori: QR, ruoli, partita dalle mosse, codice di controllo; puro), `js/ui/duel.js` (tab, mazzi), `js/ui/fight.js` (battaglia, contro il computer e tra due giocatori), `js/ui/pvp.js` (schermata del QR e fotocamera), `js/vendor/` (librerie del QR); test in `tests/battle.test.js`, `tests/duel.test.js` e `tests/pvp.test.js`. Numeri da tarare in `js/appsettings.js`.

## Contesto

- L'app è una collezione di **111 carte**: ogni carta è una sostanza della lista FDA dei componenti dannosi del tabacco e del suo fumo (HPHC).
- Ogni carta ha **5 statistiche, ciascuna da 0 a 6**, calcolate solo da classificazioni ufficiali (FDA, IARC, CLP) con le regole del README. Non si inventano punteggi. Il **totale** (somma delle 5) decide la rarità.

| Statistica | Carte a 0 | Valori diversi da 0 |
|---|---|---|
| Cancro | 29 su 111 | 1–6, ben distribuiti |
| Polmoni | 69 | 3–6 |
| Cuore | 97 | 3–5 |
| Riproduzione | 91 | 1–6 |
| Dipendenza | 106 | 1–6 (nicotina 6) |
| Totale | 2 | 1–14 |

- Nessuna carta ha più di 3 statistiche sopra lo zero. Due carte hanno tutto a zero (Cumarina, Glicole dietilenico).
- La collezione conta le copie, ma ogni copia oltre la prima diventa polvere: in pratica **di ogni carta se ne ha una sola**.
- Le carte **non si scambiano e non si vendono**. Il gioco si fida dell'utente e non prevede controlli anti-imbroglio.

## Obiettivo

Una partita in stile "Top Trumps" (in Italia "Top Quartetto") tra due amici vicini, ciascuno con il proprio telefono e il proprio mazzo.

### Regole di Top Quartetto (base)

- Ogni giocatore tiene il mazzo coperto e guarda solo la carta in cima.
- Chi è di turno sceglie una statistica della propria carta e la dice ad alta voce; si confrontano le due carte in cima.
- Vince la carta con il valore più alto: chi vince prende **tutte e due le carte** e le mette in fondo al proprio mazzo, e sceglie anche al turno successivo.
- **Pareggio**: le due carte vanno in un piatto al centro, chi vince il turno successivo prende anche il piatto, e **la scelta passa all'altro giocatore**. Così una partita non è mai fatta solo delle scelte di uno (le scie di turni vinti da chi sceglie sempre statistiche che l'altro non ha), e vale nei due sensi.
- Vince chi prende tutte le carte dell'avversario.

### Decisioni prese

- **Mazzo di 10 carte**, uguale per tutti e due. I mazzi si preparano **prima della partita**, con le carte della propria collezione, e se ne possono **salvare fino a 4**.
  - **Potenza del mazzo**: la somma di tutte le statistiche delle sue 10 carte (`deckPower` in `duel.js`). Si vede in un piccolo esagono accanto ai rombi delle rarità, nel riquadro del mazzo (lista, prima della battaglia, sfida tra due telefoni), e più grande nell'editor, dove cambia mentre scegli le carte. Va da circa 20 a 128 (le 10 carte più forti); i nemici da 21 a 87, i boss del giorno da 103 a 107. L'esagono e il numero prendono il **colore di una rarità** secondo la fascia (`POWER_TIERS` in `appsettings.js`, all'incirca la potenza di un mazzo tutto di quella rarità): grigio fino a 29, verde da 30, teal da 50, viola da 75, arancione da 100 (i boss). Prima della battaglia, in alto a destra, c'è lo stesso esagono con la **potenza del nemico**, calcolata dal suo mazzo (`deckPower(en.cards)`, mai scritta a mano: se i mazzi o i boss cambiano, il numero segue).
  - Nella lista dei mazzi, con **esattamente 2 mazzi** "Nuovo mazzo" è un pulsante basso largo quanto la riga; con 1 o 3 mazzi è un riquadro tratteggiato come gli altri; senza mazzi è lo stesso riquadro, alto come un mazzo e largo quanto la riga.
- Le carte vinte valgono **solo per la durata della partita**: alla fine le collezioni restano invariate.
- **Fine partita**:
  - vince subito chi prende tutte le carte dell'avversario;
  - altrimenti la partita dura al massimo **40 turni**, e vince chi ha il mazzo più grande, anche se il 40° turno
    finisce pari;
  - se dopo 40 turni i mazzi sono uguali c'è lo **spareggio**: vince **chi vince la mano successiva** (a ogni
    pareggio, come sempre, la scelta passa all'altro).
- **Nuova tab "Sfida"** per preparare i mazzi e iniziare la partita: la quarta, dopo Tracker, Pacchetti e Collezione (la barra in basso passa a 4 colonne).
- Per giocare servono **almeno 10 carte diverse**: prima la **tab Sfida è disattivata** (grigia nella barra in basso). Toccandola non succede niente (nessun avviso), e un link o un segnalibro a `#sfida` riporta al Tracker. Così nessuno ci entra prima di aver aperto i pacchetti di benvenuto.
- Alla fine dei 40 turni le carte nel **piatto non contano** per nessuno: si confrontano solo i mazzi.
- **Lingue diverse**: due telefoni in lingue diverse possono sfidarsi. Il QR contiene solo numeri e ognuno vede le carte nella propria lingua.
- **Statistiche giocabili: le 5 della carta** (cancro, polmoni, cuore, riproduzione, dipendenza), senza il totale. Scegliere una statistica che ha quasi sempre zero è una scommessa: i pareggi finiscono nel piatto.
- **Mazzo libero**: 10 carte diverse della propria collezione, senza limiti di rarità.
- **Mazzi mescolati** a inizio partita con il seme comune dei due telefoni: nessuno sa quale carta esce.
- **Nessuna ricompensa nella sfida tra due giocatori**: è solo per divertimento (niente polvere né pacchetti, così non si può giocare contro se stessi con due telefoni per accumularli). I premi ci sono solo contro il computer (vedi sotto).
- La sfida tra due giocatori, quando arriverà, sarà **bloccata finché non si vince la prima battaglia contro il computer**. Nella prima versione è solo "Prossimamente".

## Battaglie contro il computer

Stesse regole della sfida tra due giocatori (mazzo di 10, 40 turni, piatto), ma l'avversario è l'app, sullo stesso telefono. Non serve il QR.

### Le 10 battaglie

- **10 battaglie di difficoltà crescente**, da giocare in ordine: la successiva si sblocca vincendo la precedente. Una battaglia persa si può rigiocare subito, quante volte si vuole.
- **Premio: 1 pacchetto** la prima volta che si vince ognuna (10 pacchetti in tutto).
- Le battaglie già vinte (dalla 1 alla 9) **restano giocabili**, ma senza premio.
- **L'ultima battaglia si può rivincere ogni giorno**: dopo averla vinta la prima volta, vincerla di nuovo dà **1 pacchetto al giorno al massimo**. Il giorno si azzera a mezzanotte (ora locale, come il resto dell'app). Le vittorie successive nello stesso giorno non danno niente.
- I pacchetti premio sono **pacchetti extra** (`game.extra`, come quelli della domenica e delle feste): fuori dal limite di 4, non fermano il timer.

### Nella lista delle battaglie

- **Ordine**: in alto le battaglie sbloccate, dalla più difficile alla più facile (così la più difficile, alla fine il boss, è sempre in cima senza scorrere); sotto una linea quelle ancora bloccate, dalla prossima da sbloccare all'ultima. La linea c'è solo se ci sono tutti e due i gruppi.
- Accanto al pulsante di ogni battaglia che **deve ancora dare il premio** c'è il simbolo di un **pacchetto** (lo stesso disegno dei pacchetti dell'app, in piccolo).
- Le battaglie già vinte non hanno il simbolo; quelle ancora bloccate hanno un lucchetto.
- **Ultima battaglia, premio del giorno già preso**: al posto del pacchetto colorato c'è un **pacchetto grigio** con un **timer circolare** (tipo spinner, come quello dei pacchetti in arrivo) che si riempie fino a mezzanotte, senza numeri sopra (le ore che mancano sono solo nel title). A mezzanotte torna il pacchetto colorato.
- **Prima di combattere il boss, con il premio di oggi già preso**: nel riquadro del premio c'è il tempo che manca a mezzanotte, solo nell'unità più grande e arrotondato per difetto: "5H" da un'ora in su, "59M" sotto l'ora, "59S" sotto il minuto (`leftUnit` in `util.js`). Conta alla rovescia ogni secondo finché il riquadro è aperto; a mezzanotte torna il pacchetto.
- **Senza mazzi**, nello stesso riquadro a sinistra c'è comunque il riquadro del mazzo, grigio, con "Nessun mazzo"; il pulsante a destra è "Crea mazzo" (corto, per stare su una riga anche a 320px).
- Il **nome del nemico** in quel riquadro sta sempre su una riga: se non ci sta, il carattere si rimpicciolisce (fino a 15px).
- In battaglia, **accanto al punteggio**, il nome del nemico non si taglia con i puntini: se intero non ci sta, si usa la sua forma corta (`enemy.<id>.short`: il titolo per i boss, "Lord"; il nome della famiglia senza articolo e senza aggettivo, "Metalli", "Famiglia N"), e se non ci sta neanche quella il carattere si rimpicciolisce (fino a 11px). Nei messaggi e altrove resta intero.

### Mazzi dei nemici

- **Mazzi fissi, scritti a mano da noi** (in un file di dati, non generati), uno per battaglia, di difficoltà crescente. La prima ha solo carte deboli, così si vince con le carte dei pacchetti di benvenuto.
- **Battaglia finale: tre mazzi** di potenza più o meno uguale. Ognuno ha **3 Leggendarie, 5 Epiche e 2 Rare**: deve essere difficile da battere.
- Ogni giorno la battaglia finale usa **uno dei tre boss, a turno**: Don Ciminiera, poi Baronessa Nicotina, poi Lord Posacenere, e di nuovo da capo. Così il giorno dopo c'è **sempre un boss diverso**.
  - Il boss dipende **solo dalla data del calendario**: tutti quelli che giocano nello stesso giorno trovano lo stesso boss, e ricaricare l'app o perdere e rigiocare non lo cambia.
  - Calcolo: numero di giorni tra una data fissa di partenza e la data di oggi (giorno locale, come il resto dell'app), modulo 3. Si contano i giorni di calendario, non le ore, così l'ora legale non sposta il conto.
- Le Leggendarie sono 5 in tutto: i tre mazzi finali ne condividono alcune, ed è normale (il computer non le "possiede").
- Un test controlla che ogni mazzo abbia 10 carte diverse ed esistenti, e che i tre mazzi finali rispettino 3/5/2.

### Difficoltà

Proposta, da tarare provando. Oltre al mazzo, cresce la **strategia del computer** quando attacca:
  - livelli bassi: sceglie a caso tra le sue statistiche maggiori di 0;
  - livelli medi: sceglie la statistica più alta della sua carta;
  - livelli alti: sceglie la statistica più forte rispetto alle altre carte (per esempio Cuore 3 è forte, perché quasi tutte le carte hanno Cuore 0).
- Il computer non bara: non guarda la carta del giocatore.
### I 10 nemici (proposta)

In ordine di **difficoltà vera**, dalla simulazione qui sotto: la percentuale di vittorie, in media sui tre mazzi del giocatore, scende da una battaglia all'altra (al più due sono quasi pari: un test lo controlla). Non in ordine di potenza (21, 46, 30, 31, 59, 74, 61, 81, 87; i boss 103–107): la potenza è una somma e non sa quali statistiche sono rare. La strategia del computer segue la posizione, non il nemico. I progressi sono solo quante battaglie hai vinto, quindi riordinarle lascia sbloccate le stesse n.

Ogni nemico è una **famiglia di sostanze** che stanno davvero insieme (stessa classe chimica o stessa origine): giocando si impara anche da dove vengono. I nomi vanno nei testi (`locales/it.js`, `en.js`, `es.js`), i mazzi in un file di dati.

| # | Nemico | Famiglia | Carte | Rarità C/NC/R/E/L |
|---|---|---|---|---|
| 1 | **La Griglia** | ammine che si formano anche cuocendo la carne alla brace | IQ, PhIP, Glu-P-1, Glu-P-2, Trp-P-1, Trp-P-2, A-α-C, MeA-α-C, Acetammide, Acido caffeico | 9/1/0/0/0 |
| 2 | **Il Catrame** | idrocarburi policiclici aromatici | Benz[a]antracene, Benzo[b]fluorantene, Benzo[k]fluorantene, Crisene, Dibenz[a,h]antracene, Dibenzo[a,l]pirene, Ciclopenta[cd]pirene, Dibenzo[a,h]pirene, Dibenzo[a,i]pirene, Naftalene | 0/5/5/0/0 |
| 3 | **I Profumieri** | aromi e solventi dal profumo dolce | Acetato di etile, di isoamile, di isobutile, di metile, di benzile, Acido acetico, Acetoina, Acetone, Glicerolo, Glicole propilenico | 0/10/0/0/0 |
| 4 | **La Famiglia N** | nitrosammine, le più tipiche del tabacco | NDMA, NDEA, NDELA, NMOR, NMEA, NPIP, NPYR, NSAR, NNK, NNN | 7/1/2/0/0 |
| 5 | **Le Aldeidi** | si formano bruciando gli zuccheri del tabacco | Formaldeide, Acetaldeide, Propionaldeide, Butirraldeide, Crotonaldeide, Furfurale, Diacetile, 2,3-Pentandione, Furano, Ammoniaca | 0/3/5/2/0 |
| 6 | **Il Gruppo 1** | cancerogeni certi (IARC gruppo 1) e quasi certi | 4-Amminobifenile, 2-Naftilammina, o-Toluidina, Benzo[a]pirene, Aflatossina B1, Diossine, Uretano, Glicidolo, Acrilonitrile, Benzene | 0/0/7/2/1 |
| 7 | **La Fabbrica** | solventi e materie plastiche | Toluene, Stirene, Fenolo, Glicole etilenico, Ossido di propilene, Acetato di vinile, Cloruro di vinile, Acrilammide, Nitrobenzene, Cresoli | 0/0/6/4/0 |
| 8 | **I Metalli Pesanti** | metalli assorbiti dalla pianta del tabacco | Cromo, Piombo, Nichel, Cobalto, Mercurio, Selenio, Arsenico, Berillio, Polonio-210, Uranio-238 | 0/1/2/7/0 |
| 9 | **La Nube** | i gas e i vapori del fumo | Monossido di carbonio, Acido cianidrico, Ossido di etilene, 1,3-Butadiene, Acroleina, Isoprene, Idrazina, Uranio-235, 2-Nitropropano, Anabasina | 0/2/1/5/2 |
| 10 | **Il boss del giorno** | il meglio di tutto: tre boss, uno al giorno | vedi sotto | 0/0/2/5/3 |

**Il boss del giorno**: tre boss diversi, ognuno con il suo nome e il suo mazzo (3 Leggendarie, 5 Epiche, 2 Rare). Nella lista delle battaglie la decima mostra il nome del boss di oggi. Ogni nome ha un titolo nobiliare diverso, così si capisce che sono tre versioni dello stesso scontro finale.

| Boss | Perché il nome | EN / ES | Leggendarie | Epiche | Rare |
|---|---|---|---|---|---|
| **Don Ciminiera** | "fumare come una ciminiera"; ha i gas del fumo | Don Chimney / Don Chimenea | Acroleina, Benzene, Cadmio | Ossido di etilene, Monossido di carbonio, Cobalto, Benzo[a]pirene, Idrazina | 4-Amminobifenile, Ammoniaca |
| **Baronessa Nicotina** | l'unico dei tre con la Nicotina, più l'Acetaldeide che ne rafforza l'effetto | Baroness Nicotine / Baronesa Nicotina | 1,3-Butadiene, Nicotina, Acroleina | Acetaldeide, Acrilonitrile, Arsenico, Nichel, Acido cianidrico | 2-Naftilammina, Ammoniaca |
| **Lord Posacenere** | il più "pesante": Cadmio, Cromo, Piombo, Benzene | Lord Ashtray / Lord Cenicero | Benzene, 1,3-Butadiene, Cadmio | Formaldeide, Cromo, Piombo, Nitrobenzene, Monossido di carbonio | o-Toluidina, Glicole etilenico |

Nota (23/12/2026): con le nuove rarità il Fenolo è diventato Epico, e in Don Ciminiera l'ha sostituito l'Ammoniaca (anche nella variante "Mano di 3"), per tenere 3 Leggendarie, 5 Epiche e 2 Rare.

Scartato: "King del bong" (il bong si usa per la cannabis: fuori tema per un'app sul tabacco).

### Verifica con una simulazione

Nota: nella prima versione l'Uranio-235 di Lord Posacenere è stato sostituito dal Monossido di carbonio: con il giocatore che attacca sempre per primo, il mazzo era più facile degli altri due (90% di vittorie con le carte migliori, ora 74%, come gli altri boss). Le strategie del computer seguono la posizione: battaglie 1–3 a caso, 4–6 la più alta, 7–10 la più rara.

Simulazione di 2000 partite per nemico, con le regole di questo documento (anche il pareggio che passa la scelta) e le strategie del computer descritte sopra (livelli 1–3 a caso, 4–6 la più alta, 7–10 la più rara). Percentuale di vittorie del giocatore, che sceglie la statistica più rara della sua carta:

| Mazzo del giocatore | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 (Don / Baronessa / Lord) |
|---|---|---|---|---|---|---|---|---|---|---|
| Le 10 migliori tra Comuni e Non comuni | 100% | 86% | 84% | 84% | 31% | 36% | 21% | 9% | 7% | 8/7/6% |
| Le 10 migliori fino alle Rare | 100% | 92% | 100% | 100% | 90% | 82% | 70% | 54% | 35% | 25/28/20% |
| Le 10 carte migliori del gioco | 100% | 100% | 100% | 100% | 96% | 98% | 97% | 93% | 74% | 69/63/64% |

- Con il pareggio che passa la scelta (prima la ripeteva chi aveva scelto) le partite contro i nemici forti durano qualche turno in più (contro i boss da 15–20 a 21–25 turni), circa una su quattro arriva al 40° turno (prima una su dieci), e contro i boss il giocatore vince circa 10 punti in meno. Le scie si accorciano ma non spariscono: vengono soprattutto da "chi vince sceglie ancora".
- Se il giocatore sceglie semplicemente il valore più alto (senza pensare a quanto è raro), vince molto meno dalla 5 in poi: con le 10 carte migliori, circa 25–30% contro i boss del giorno.
- Le prime 4 sono quasi regalate: servono a imparare e a ricevere i primi pacchetti.
- I boss del giorno sono difficili anche con le carte migliori, come voluto; i tre mazzi hanno più o meno la stessa forza.
- Il mazzo 6 (Il Gruppo 1) è forte sul Cancro: si batte scegliendo le altre statistiche.
- L'ordine viene da tutte le possibili disposizioni dei 9 nemici (con la strategia della loro posizione): quella in cui la percentuale di vittorie risale il meno possibile. Restano due coppie quasi pari: Il Catrame e I Profumieri, Le Aldeidi e Il Gruppo 1.
- Da ritoccare provando dal vivo.

### Il turno contro il computer

- Quando attacca il giocatore: come in attacco nella sfida (barre delle statistiche maggiori di 0).
- Quando attacca il computer: la sua scelta compare da sola (la barra scelta entra con la stessa animazione), poi il confronto. Il giocatore non deve scegliere niente. Per andare avanti si tocca lo schermo: non c'è un pulsante "Avanti", tutto lo schermo lo è (tranne la X per uscire), con la scritta "Tocca per continuare". **Tenendo premuto** lo schermo, contro il computer, i turni vanno avanti da soli (ogni risultato resta a schermo un momento) e si fermano quando tocca al giocatore scegliere, a un fumetto del tutorial o alla fine; il tocco con cui si lascia non conta. Tra due telefoni no: ogni risultato va controllato a voce. Nessun testo lo spiega.
- Niente "Cambia statistica" né codice di controllo: non servono, c'è un solo telefono.

## Primo ingresso e spiegazioni

Come per la tab Pacchetti, ogni spiegazione compare **una volta sola** (si segna nello stato che è stata vista).

1. **Prima apertura della tab Sfida**: un pop-up spiega le battaglie e porta a creare il primo mazzo. Non parla delle 10 carte: la tab si apre solo con 10 carte diverse (prima è disattivata), quindi chi la apre le ha già, e il contatore dell'editor mostra quante ne servono.
2. **Prima apertura dell'editor del mazzo**: una breve spiegazione: stai scegliendo le carte che porti in battaglia; le carte che vinci valgono solo durante la partita e restano sempre tue; puoi salvare fino a 4 mazzi.
3. **Prima battaglia contro il computer**: un **tutorial** guidato, passo per passo, sul primo turno o i primi turni:
   - questa è la tua carta, quella dell'avversario è coperta;
   - scegli una statistica: vince il valore più alto;
   - chi vince prende tutte e due le carte e sceglie al turno dopo;
   - pareggio: le carte vanno nel piatto, le prende chi vince il turno successivo, e la prossima statistica la sceglie l'altro;
   - vince chi prende tutte le carte, o chi ne ha di più dopo 40 turni.
   La spiegazione del pareggio (piatto e scelta all'altro) non aspetta il tutorial: compare **la prima volta che capita un pareggio contro il computer**, anche in una battaglia successiva (si segna in `seen.tie`), così la vede anche chi ha finito il tutorial senza pareggi o con la regola di prima.
4. **Sfida tra due giocatori**: nella prima versione il pulsante si vede ma è disattivato, con la scritta **"Prossimamente"**. Quando arriverà, il pulsante **"Sfida un amico" resterà disattivato finché non si vince la prima battaglia contro il computer**, con un lucchetto e, **dentro il pulsante, sotto il titolo** (dove oggi c'è "Prossimamente"), la riga piccola che spiega perché: "Vinci la prima battaglia per sbloccarla" (o simile). La prima volta che la si apre, un **pop-up** (una volta sola) spiega come funziona: inquadrate a vicenda i QR, chi attacca dice la statistica ad alta voce, tutti e due la toccano, controllate che i simboli siano uguali.

## Fine partita

- **Schermata di vittoria**: titolo dorato con raggi lenti e coriandoli, "Hai battuto <nemico>", il **tabellone**
  (carte tue e del nemico, una barra divisa tra i due colori, i turni), il **premio** in un riquadro (il pacchetto,
  "+1 pacchetto!", pulsante Pacchetti) e, alla prima vittoria, la pillola della battaglia sbloccata. Niente medaglie
  o altri disegni sopra il titolo.
- Se il premio non c'è, lo stesso riquadro col pacchetto grigio e una spunta, "Già preso", e la frase dipende dal
  motivo: **il boss** ("Premio di oggi": un pacchetto al giorno, torna domani), **le altre battaglie** (nessuna frase: solo
  "Già preso"). Un solo pulsante, Battaglie. Nella sfida tra due
  giocatori una riga dice che non ci sono premi.
- **Schermata di sconfitta** che non fa sentire in colpa: titolo argento, "Questa volta ha vinto <nemico>", lo stesso
  tabellone, e solo **Battaglie** e **Riprova** (niente "Cambia mazzo" né consigli: il mazzo si cambia da Battaglie).
- Pareggio impossibile: dopo 40 turni con i mazzi uguali si va allo spareggio, fino alla prossima mano vinta.

## Vincoli

- **Nessun server** e nessun backend.
- **Niente da installare**: deve funzionare nel browser del telefono, come pagina statica (per esempio su GitHub Pages).
- Deve funzionare anche senza internet durante la partita.

## Sfida tra due giocatori: decisioni

Prese prima di costruire la seconda versione; dove il resto del documento dice altro, vale questa sezione.

| Tema | Decisione |
|---|---|
| Collegamento | **Solo QR**, nella stessa stanza: ognuno inquadra il QR dell'altro, poi a ogni turno tutti e due toccano la statistica detta a voce. Niente link da mandare né codice da digitare. |
| Mazzo | Quello selezionato nella tab, mostrato in un foglio prima della partita (come per le battaglie), da cui si può cambiare. |
| Nome dell'avversario | Il **nome del suo mazzo**, che viaggia nel QR. Se il mazzo ha il nome predefinito ("Mazzo N"), si vede **"Avversario"**: "Mazzo 1" detto dell'altro confonderebbe. |
| Codice di controllo | **3 simboli SVG colorati** (forma e colore diversi), uguali sui due telefoni se sono allineati. Niente emoji (vietate nell'app). |
| Andare avanti | Come contro il computer: **si tocca lo schermo**, niente pulsante "Avanti". Subito sotto la scritta del risultato c'è una **pillola** con il codice di controllo e, in fondo, **"Cambia statistica"** come sola freccia indietro (il nome resta per i lettori di schermo); resta la X per uscire. |
| Correzioni | **Solo "Annulla ultimo turno"** (si torna indietro un turno alla volta), senza la storia delle mosse. |
| Rivincita | **Senza rifare i QR**: a fine partita tutti e due toccano "Rivincita"; stessi mazzi, nuovo mescolamento ricavato dai dati già scambiati (per esempio il seme comune più il numero della partita), e comincia l'altro giocatore. Per cambiare mazzo si rifanno i QR. |
| Spiegazione | Un pop-up la prima volta (vedi "Primo ingresso e spiegazioni", punto 4). |
| Fotocamera assente o permesso negato | **Solo un messaggio** che spiega come dare il permesso: servono tutti e due i QR, quindi senza fotocamera non si gioca. |
| Lettura del QR | Con il lettore integrato del browser (`BarcodeDetector`) dove c'è, altrimenti con una libreria copiata nel repository (su iPhone serve sempre). |
| Sblocco | Il pulsante "Sfida un amico" è **disattivato finché non si vince la prima battaglia** contro il computer; dentro il pulsante, sotto il titolo, una riga piccola dice perché ("Vinci la prima battaglia per sbloccarla"). |
| Premi, regole | Come sopra: nessun premio, mazzo di 10 e 40 turni. La partita in corso si salva nel telefono e sopravvive a una ricarica. |

## Architettura scelta: QR iniziale + lockstep deterministico

L'idea è che i due telefoni non si scambino lo stato della partita, ma solo **i dati di partenza** (con un QR) e **le mosse** (a voce, con un tocco).

1. **Scambio iniziale.** Ogni telefono mostra un QR con il proprio mazzo per la partita. L'altro lo inquadra con la fotocamera. Alla fine tutti e due i telefoni hanno entrambi i mazzi.
2. **Turno.** Chi deve scegliere dice ad alta voce la statistica, e **tutti e due** i giocatori la toccano sul proprio telefono.
3. **Calcolo locale.** Ogni telefono calcola da solo chi ha vinto e sposta le carte. Visto che i dati di partenza e le mosse sono gli stessi, i due telefoni arrivano sempre allo stesso stato.
4. **Controllo.** A ogni turno entrambi i telefoni mostrano un piccolo codice di controllo. Se i codici non coincidono, i giocatori se ne accorgono subito (vedi sotto).

Durante la partita non c'è nessuna comunicazione tra i dispositivi: niente rete, niente messaggi persi.

Nota: ogni telefono conosce anche il mazzo dell'avversario, quindi la carta coperta dell'altro resta nascosta solo perché l'app non la mostra prima del confronto.

### Contenuto del QR

Proposta (da rifinire), codificata in modo compatto, per esempio in binario e poi in base45 o base64:

| Campo | Descrizione |
|---|---|
| Versione protocollo | per rifiutare partite tra versioni incompatibili dell'app |
| Mazzo | 10 ID di carte (1 byte ciascuno, 1-111) |
| Statistiche delle 10 carte | 5 valori da 0 a 6 per carta (3 bit ciascuno, circa 19 byte in tutto) |
| Nome del mazzo | il nome scelto dal giocatore (vuoto = nome predefinito: l'altro vede "Avversario") |
| Nonce | numero casuale del giocatore (32 bit): decide i ruoli A e B e, con quello dell'altro, il seme del mescolamento |

Mettere le statistiche nel QR, invece di un hash della versione del catalogo, ha due vantaggi:

- i due telefoni calcolano sempre con gli stessi numeri, anche se uno dei due non ha ancora l'ultima versione dell'app;
- una modifica ai testi o alle note delle carte (come la nota della Cumarina) non blocca le partite.

#### Come è fatto (seconda versione)

- **Testo del QR**: `QP` seguito dai byte in **base45** (RFC 9285), che il QR salva in modalità alfanumerica. Byte: versione del protocollo (`PROTO` in `pvp.js`), nonce (4 byte), i 10 ID, le 50 statistiche da 3 bit (19 byte), la lunghezza del nome e il nome in UTF-8. Con un nome corto sono circa 65 caratteri: un QR piccolo, che si legge in fretta. Se cambia il formato o una regola della partita (i due telefoni la ricalcolano dalle mosse), si alza `PROTO`: un telefono rifiuta il QR di un'altra versione con un messaggio ("aggiornate tutte e due").
- **Il QR si rifiuta** se non è dell'app, se è danneggiato, se ha una carta che il telefono non conosce (catalogo più nuovo: stesso messaggio della versione), o se è **il proprio** (stesso nonce, per esempio la foto del proprio schermo).
- **Ognuno gioca dal proprio lato**: in `battle.js` il proprio mazzo è sempre `p`, quello dell'altro `e` (le regole sono simmetriche). Gli ID delle carte dell'altro sono spostati di 1000, così la stessa carta può stare in tutti e due i mazzi. Le carte dell'altro si disegnano dal proprio catalogo (nella propria lingua), con le statistiche del QR.
- **La partita è la lista delle mosse**: lo stato si ricalcola da capo (`replay`). "Cambia statistica" e "Annulla ultimo turno" tolgono l'ultima mossa; la rivincita aumenta il numero della partita (nuovo seme) e cambia chi comincia.
- **Salvataggio**: la partita in corso sta in `localStorage` (`qp-pvp`), fuori dallo stato e dal backup, e si cancella con gli altri dati. Dopo una ricarica, il pulsante "Sfida un amico" dice "Partita in corso" e la riprende. Uscire (X o "Esci") la cancella.
- **Il codice di controllo** è un hash dello stato scritto come giocatore A e B (non "io" e "l'altro"), quindi uguale sui due telefoni: 3 simboli da 24 (6 forme per 4 colori), due telefoni fuori passo hanno lo stesso codice 1 volta su 13824.
- **Librerie** in `js/vendor/`, caricate solo dalla schermata del QR: `qrcode.js` (qrcode-generator 1.4.4, MIT, licenza nell'intestazione) per disegnare il QR, `jsQR.min.js` (jsQR 1.4.0, Apache 2.0, licenza in `LICENSE-jsQR.txt`) per leggerlo dove il browser non ha `BarcodeDetector`.

## Ruoli

- Giocatore **A** = chi ha il nonce più basso, giocatore **B** = l'altro. In caso di nonce uguali si rigenera.
- Chi sceglie la statistica: A al primo turno, poi chi ha vinto il turno precedente; in caso di pareggio sceglie l'altro giocatore.

## Il turno, sullo schermo

Ogni telefono è in uno di due ruoli: **attacco** (sceglie la statistica) o **difesa** (ripete la scelta dell'altro).

### Attacco

- Si vede la propria carta in cima al mazzo, e accanto escono le **barre delle statistiche**: solo quelle **maggiori di 0** della propria carta.
- Stile "Persona 5", ma con la grafica dell'app:
  - barre inclinate (parallelogrammi), una sotto l'altra e leggermente sfalsate;
  - entrano di lato una dopo l'altra, con un piccolo ritardo tra l'una e l'altra;
  - ogni barra ha l'icona, il nome e il valore della statistica (le stesse icone delle carte);
  - colori e ombre dell'app (turchese, carta chiara o scura secondo il tema), angoli arrotondati.
- Le due carte con tutto a zero (Cumarina, Glicole dietilenico) mostrano **solo Cancro**, con valore 0: l'attaccante deve comunque scegliere qualcosa, e al massimo pareggia.

### Difesa

- Si vede la propria carta, e le barre di **tutte e 5 le statistiche**, anche quelle a 0: la statistica detta dall'altro può essere zero sulla propria carta.
- Il telefono conosce la carta dell'attaccante, ma non la usa per filtrare le barre: altrimenti rivelerebbe quali statistiche ha.

### Risultato

1. Al tocco, la barra scelta si illumina e si allunga, le altre escono, e parte una breve animazione di confronto: le due carte affiancate, la statistica scelta in evidenza, il vincitore che "prende" la carta dell'altro (o le due carte che vanno nel piatto).
2. **In attacco l'animazione dura di più** (per esempio circa 2 s contro circa 0,8 s in difesa), perché la difesa tocca dopo aver sentito la statistica: così il risultato arriva sui due telefoni più o meno insieme.
3. Subito sotto la scritta del risultato, una pillola: "Controllo", i 3 simboli SVG colorati e, in fondo, **"Cambia statistica"** come freccia indietro. Per andare avanti si tocca lo schermo, come contro il computer.

### Correggere un errore

- Finché non si tocca lo schermo per andare avanti, **tutti e due** possono premere "Cambia statistica": il turno si ricalcola con la nuova scelta.
  - Serve soprattutto alla difesa (tocco sbagliato), ma anche l'attacco può sbagliare.
- Se ci si accorge tardi che i codici non coincidono, resta "Annulla ultimo turno" (vedi sotto).
- Ognuno va avanti quando vuole: i due telefoni non devono essere allo stesso passo, basta che le mosse siano uguali.

### Grafica

- Deve essere curata: animazioni brevi e fluide, nello stile delle animazioni già presenti (apertura dei pacchetti, carica della Leggendaria).
- Le carte entrano dai lati, galleggiano sopra la loro ombra e volano nel mazzo di chi vince: vedi [decisioni.md](decisioni.md#sfida) e `js/ui/flight.js`.
- Come nella tab Pacchetti, la schermata di partita **non deve scorrere**: altezze in `dvh`, la carta si adatta allo spazio.

## Requisiti di determinismo

Tutti e due i telefoni devono eseguire **la stessa logica sugli stessi dati**. Quindi:

- **Niente `Math.random()` nella logica di gioco.** Se serve casualità (per esempio per mescolare i mazzi a inizio partita), si usa un generatore pseudo-casuale con seme condiviso, combinando i semi dei due giocatori dal QR (per esempio con XOR) e usando un PRNG semplice come mulberry32 o xorshift.
- Le carte vinte vanno in fondo al mazzo del vincitore con una regola fissa: prima la carta del vincitore, poi quella dello sconfitto, poi il piatto.
- La logica di gioco deve essere una **funzione pura**: `nuovoStato = applicaTurno(stato, statisticaScelta)`, come gli altri motori dell'app (`packs.js`, `weekly.js`, `holidays.js`). Così è facile da testare in Node e garantisce la sincronizzazione.

## Codice di controllo e annullamento

- A ogni turno si calcola un hash corto dello stato (mazzi, piatto, turno, chi sceglie) e lo si mostra come **3 simboli SVG colorati** (niente emoji), uguali sui due telefoni se sono sincronizzati.
- Se i simboli non coincidono, qualcuno ha toccato la statistica sbagliata: un pulsante **"Annulla ultimo turno"** ripristina lo stato precedente. Basta conservare la lista delle mosse e ricalcolare da capo.
- Niente storia delle mosse nella seconda versione: si annulla un turno alla volta finché i simboli tornano uguali.

## Note tecniche

- **Generare il QR:** una libreria leggera in JavaScript, per esempio `qrcode-generator`.
- **Leggere il QR:** fotocamera con `getUserMedia`; `BarcodeDetector` dove c'è, altrimenti una libreria come `jsQR`. L'API `BarcodeDetector` non è supportata su iOS Safari, quindi non basta da sola.
- Prima di copiare le librerie si controlla che la licenza permetta di distribuirle (MIT o simile).
- Oggi l'app non ha **nessuna dipendenza**. Deciso: le due librerie si copiano nel repository (per esempio in `js/vendor/`), aggiunte alla lista `APP` di `sw.js` per l'offline, e caricate solo quando si apre la sfida.
- La fotocamera richiede **HTTPS** (GitHub Pages lo fornisce).
- I dati di un mazzo occupano circa 35 byte: il QR resta piccolo e si legge in fretta.
- La partita in corso (dati di partenza + lista delle mosse) va salvata nel telefono, così sopravvive a un blocco dello schermo o a una ricarica della pagina.

## Alternative valutate e scartate

| Alternativa | Perché scartata |
|---|---|
| **Dati via suono** (frequenze audio, per esempio ggwave) | Fattibile, ma lenta, sensibile al rumore, richiede il microfono sempre acceso e un protocollo con conferme e ritrasmissioni. Con il lockstep non serve comunicare durante la partita. |
| **WebRTC peer-to-peer** | Serve uno scambio iniziale dei dati di connessione (fattibile con due QR) ed è più complesso. Utile solo se un giorno servirà il tempo reale. |
| **Artefatto di Claude con "room"** | Multiplayer in tempo reale senza server proprio, ma l'amico deve aprirlo da Claude con un account e i permessi giusti. |
| **Server / Firebase** | Escluso dal vincolo "nessun server". |

## Ordine di lavoro suggerito

1. Logica di gioco pura (`applicaTurno`), con test sul determinismo: due simulazioni con gli stessi input devono dare lo stesso stato.
2. Tab Sfida e mazzi: preparazione, salvataggio (fino a 4), con le carte della collezione; spiegazioni del primo ingresso; pulsante della sfida tra due giocatori disattivato ("Prossimamente").
3. Battaglie contro il computer: mazzi dei nemici (anche i tre finali) e strategie dei 10 livelli (puri, testati), lista delle battaglie con pacchetti e timer, schermata di partita, tutorial, vittoria e premi.

**Prima versione: fino al punto 3.** Seconda versione, costruita (dal punto 4 al 7):

4. Logica pura della sfida tra due giocatori, con test: ruoli A e B, seme comune, codifica e lettura dei dati del QR (con la versione del protocollo), codice di controllo, annullamento, rivincita.
5. Schermata della partita: attacco e difesa, "Cambia statistica", i 3 simboli, "Annulla ultimo turno", salvataggio della partita in corso, fine partita con "Rivincita".
6. Generazione e lettura del QR con la fotocamera, e i messaggi di errore (permesso negato, QR non valido o di un'altra versione).
7. Sblocco dopo la prima vittoria, pop-up della prima volta, testi in it/en/es, `sw.js` e `index.html`, prova nel browser.
