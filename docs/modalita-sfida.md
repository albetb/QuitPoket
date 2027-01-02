# Modalità sfida

La tab **Sfida**: battaglie a carte contro il computer e una sfida tra due giocatori nella stessa stanza, senza server.
Qui ci sono la tab, i mazzi, i nemici, i premi, le spiegazioni e la sfida tra due telefoni; le regole nel dettaglio e la
schermata della battaglia (la pila dell'attacco, la mano della difesa) sono in [variante-mano.md](variante-mano.md).

Codice: `js/hand.js` (regole, puro), `js/battle.js` (i pezzi comuni, puri: `rng`, `shuffle`, `options`, `winOdds`), `js/enemies.js` (nemici e boss del giorno), `js/duel.js` (mazzi, progressi, premi), `js/pvp.js` (sfida tra due giocatori: QR, ruoli, forme delle carte in mano, partita dalle mosse, codice di controllo; puro), `js/ui/duel.js` (tab, foglio prima della battaglia), `js/ui/deck.js` (riquadro di un mazzo ed editor), `js/ui/fight.js` (battaglia, contro il computer e tra due giocatori), `js/ui/fightend.js` (schermata finale), `js/ui/marks.js` (forme delle carte e codice di controllo), `js/ui/hand.js` e `js/ui/pile.js` (la mano e la pila), `js/ui/pvp.js` (schermata del QR e fotocamera), `js/vendor/` (librerie del QR); simulatore in `tools/sim-hand.mjs`; test in `tests/hand.test.js`, `tests/battle.test.js`, `tests/duel.test.js` e `tests/pvp.test.js`. Numeri da tarare in `js/appsettings.js`.

## Contesto

- L'app è una collezione di **111 carte**: ogni carta è una sostanza della lista FDA dei componenti dannosi del tabacco e del suo fumo (HPHC).
- Ogni carta ha **5 statistiche, ciascuna da 0 a 5**, calcolate solo da classificazioni ufficiali (FDA, IARC, CLP, OEHHA) con le regole del README. Non si inventano punteggi.

| Statistica | Carte a 0 | Valori diversi da 0 |
|---|---|---|
| Cancro | 29 su 111 | 1–5, ben distribuiti |
| Polmoni | 69 | 2–5 |
| Cuore | 97 | 2–4 |
| Riproduzione | 91 | 1–4 |
| Dipendenza | 107 | 2, e 5 la nicotina |
| Totale | 2 | 1–12 |

- Nessuna carta ha più di 3 statistiche sopra lo zero. Due carte hanno tutto a zero (Cumarina, Glicole dietilenico).
- La collezione conta le copie, ma ogni copia oltre la prima diventa polvere: in pratica **di ogni carta se ne ha una sola**.
- Le carte **non si scambiano e non si vendono**. Il gioco si fida dell'utente e non prevede controlli anti-imbroglio.

## Obiettivo

Una partita a confronto di statistiche contro il computer o tra due amici vicini, ciascuno con il proprio telefono e il proprio mazzo.

### Le regole in breve

Si confronta una statistica e il valore più alto prende le carte, con una mano di 3 carte
(dettagli in [variante-mano.md](variante-mano.md#regole)):

- A inizio partita i mazzi si mescolano e ognuno pesca 3 carte; dopo ogni turno ognuno ripesca fino a 3.
- **Chi attacca** sceglie una delle sue 3 carte e una sua statistica sopra 0, e la gioca scoperta.
- **Chi difende** la vede e sceglie una delle sue 3 carte: si confrontano i valori di quella statistica.
- Vince il valore più alto: chi vince prende le due carte e il piatto, e attacca al turno dopo.
- **Pareggio**: le due carte vanno nel piatto e **attacca l'altro giocatore**. Così una partita non è mai fatta solo delle scelte di uno.

### Decisioni prese

- **Mazzo di 8 carte** (`DECK_SIZE`), uguale per tutti e due. I mazzi si preparano **prima della partita**, con le carte della propria collezione, e se ne possono **salvare fino a 4**.
  - **Punti del mazzo**: le Comuni sono gratis, le altre carte costano i punti della loro rarità (`RARITY_COST`: Non
    comune 1, Rara 2, Epica 3, Leggendaria 4; le versioni costano come la carta normale) e il mazzo non può superare
    `DECK_POINTS` = **16 punti**. Un mazzo di sole Comuni costa 0, uno di sole Rare
    16; quattro Leggendarie più quattro Comuni fanno esattamente 16, cinque Leggendarie non ci stanno. Nell'editor i punti usati stanno in una
    pillola accanto al numero di carte (9/16) e le carte che non ci stanno più sono spente e scolorite: **non si
    possono mettere**, e toccandole lampeggia la pillola dei punti, come con il mazzo pieno. Una
    Comune ci sta sempre, finché c'è posto. La **spunta** mostra solo le carte del mazzo e quelle che ci stanno ancora (a mazzo pieno, solo il mazzo).
  - **Mazzi salvati con regole vecchie**: si sistemano una volta sola. Quelli da 10 carte perdono le ultime 2 (`duelOf` in
    `duel.js`, `duel.v = 2`); quelli oltre i punti perdono le carte più care, a parità l'ultima della lista (`fitDecks`,
    chiamata da `main.js` quando il catalogo è arrivato, `duel.v = 3`). Un mazzo di meno di 8 carte non entra in battaglia e
    si ricompone nell'editor, come quando un mazzo non c'è (il foglio prima della battaglia dice "Crea mazzo").
  - **Potenza del mazzo**: la somma di tutte le statistiche delle sue 8 carte (`deckPower` in `duel.js`). È in un piccolo esagono nella scelta del mazzo (sotto le barrette) e nel riquadro del mazzo prima della battaglia, più grande nell'editor (a destra della pill di carte e punti), dove cambia mentre scegli le carte. Con 16 punti va fino a 56; i nemici da 14 a 45, i boss da 47 a 52. L'esagono e il numero prendono il **colore di una rarità** secondo la fascia (`POWER_TIERS` in `appsettings.js`): grigio fino a 15, verde da 16, blu da 26, viola da 36, oro da 46, cioè di 10 in 10 a partire dalla potenza di un mazzo di 8 buone Comuni. Prima della battaglia, in alto a destra, c'è lo stesso esagono con la **potenza del nemico**, calcolata dal suo mazzo (`deckPower(en.cards)`, mai scritta a mano: se i mazzi o i boss cambiano, il numero segue).
  - **Scelta del mazzo nella tab** (`pickerHTML` in `js/ui/deck.js`): un ritratto dritto per mazzo (alto com'è, inclinato lo era troppo), con cinque barrette, la potenza sotto e la molecola dietro, grande, tenue e tagliata a destra come i simboli delle battaglie, e sotto, unito a quello in uso, il suo banner con nome, catalizzatori e le otto carte (il colore e il simbolo della rarità; un posto tratteggiato per ogni carta che manca). Toccare un ritratto sceglie il mazzo, toccare la matita del banner apre l'editor, toccare i catalizzatori mostra cosa fanno, come in battaglia (`readIn` in `js/ui/catalysts.js`).
    - **Le barrette** dicono di cosa è fatto il mazzo (`deckBars` in `duel.js`): una per statistica, nell'ordine delle carte, con cinque lunghezze. Un gradino ogni 5 punti di quella statistica, sommando le carte del mazzo (`DECK_BAR_STEP` in `appsettings.js`), cinque da 21 in su; il posto vuoto se non c'è. Sono del colore d'accento, bianche nel mazzo in uso, in rilievo come i giorni del calendario.
    - **La molecola** è quella della carta più rara; tra carte della stessa rarità, la prima che hai scelto nell'editor (`byRarity` in `duel.js`: i mazzi sono salvati nell'ordine in cui tocchi le carte).
    - **Giocare con le carte del banner** (`js/ui/minis.js`; solo per bellezza, solo nella tab, non nei riquadri piccoli né nella schermata del QR): toccata, una carta si gira e mostra una carta semplificata (`backHTML`: la molecola e le statistiche come barre, a zero un pallino chiaro; le Epiche, le Leggendarie, le neon e la segreta con la cornice e lo stile della loro carta vera; scura nel tema scuro, come le carte vere), e toccata di nuovo torna com'era; trascinata, le altre le fanno posto come nella mano della battaglia; lasciata lontano dalla fila torna da dove era partita. Non si salva niente: le carte tornano come prima cambiando mazzo, cambiando tab, aprendo l'editor o una partita. L'editor si apre toccando il resto del banner.
    - I posti liberi sono un solo riquadro tratteggiato "Nuovo mazzo", largo quanto i posti che restano (con un posto solo c'è solo il più); senza mazzi è largo quanto la riga.
    - **Nella schermata del QR** la scelta è la stessa, in cima, prima del QR che ne dipende, ma serve solo a scegliere: niente matita né "Nuovo mazzo". Con un mazzo solo non c'è.
  - **Il nome del mazzo** si cambia toccandolo nell'editor: diventa il campo dove scriverlo; Invio o un tocco fuori lo confermano. Nessun pulsante a parte.
  - **Il riquadro piccolo** (`deckCard`: prima della battaglia, a destra del premio, sopra "Combatti": è l'ultima cosa da controllare, e i due riquadri del colore d'accento stanno dalla stessa parte, 2/1/2027) è inclinato: nome, carte una sull'altra, potenza nell'esagono e catalizzatori. Ha lo sfondo del colore d'accento.
- Le carte vinte valgono **solo per la durata della partita**: alla fine le collezioni restano invariate.
- **Fine partita**:
  - vince subito chi prende tutte le carte dell'avversario (mazzo e mano);
  - altrimenti la partita dura al massimo **20 turni** (`HAND_TURNS`), e vince chi ha **più carte in tutto** (mazzo più mano), anche se il 20° turno finisce pari;
  - se dopo 20 turni le carte sono tante quante c'è lo **spareggio**: vince **chi vince il turno successivo** (i pareggi lo allungano).
- **Tab "Sfida"** per preparare i mazzi e iniziare la partita: la quarta, dopo Tracker, Bustine e Collezione.
- Per giocare servono **almeno 8 carte diverse**: prima la **tab Sfida è disattivata** (grigia nella barra in basso). Toccandola non succede niente (nessun avviso), e un link o un segnalibro a `#sfida` riporta al Tracker. Così nessuno ci entra prima di aver aperto le bustine di benvenuto.
- Alla fine dei 20 turni le carte nel **piatto non contano** per nessuno.
- **Lingue diverse**: due telefoni in lingue diverse possono sfidarsi. Il QR contiene solo numeri e ognuno vede le carte nella propria lingua.
- **Statistiche giocabili: le 5 della carta** (cancro, polmoni, cuore, riproduzione, dipendenza), senza il totale, e solo quelle sopra 0 (le carte tutte a zero: solo Cancro, con valore 0).
- **Mazzo a punti**: 8 carte diverse della propria collezione, senza limiti di rarità ma entro i 16 punti (sopra).
- **Mazzi mescolati** a inizio partita (tra due telefoni con il seme comune): nessuno sa quale carta esce.
- **Nessuna ricompensa nella sfida tra due giocatori**: è solo per divertimento (niente polvere né bustine, così non si può giocare contro se stessi con due telefoni per accumularli). I premi ci sono solo contro il computer (vedi sotto).
- La sfida tra due giocatori è **bloccata finché non si vince la prima battaglia contro il computer** (vedi "Sblocco").

## Battaglie contro il computer

Stesse regole della sfida tra due giocatori (mazzo di 8, mano di 3, 20 turni, piatto), ma l'avversario è l'app, sullo stesso telefono. Non serve il QR.

### Le 10 battaglie

- **10 battaglie di difficoltà crescente**, da giocare in ordine: la successiva si sblocca vincendo la precedente. Una battaglia persa si può rigiocare subito, quante volte si vuole.
- **Premio: 1 bustina** la prima volta che si vince ognuna (10 bustine in tutto).
- Le battaglie già vinte (dalla 1 alla 9) **restano giocabili**, ma senza premio.
- **L'ultima battaglia si può rivincere ogni giorno**: dopo averla vinta la prima volta, vincerla di nuovo dà **1 bustina al giorno al massimo**. Il giorno si azzera a mezzanotte (`DAY_START_HOUR`, ora locale, come il resto dell'app). Le vittorie successive nello stesso giorno non danno niente.
- Le bustine premio sono **bustine extra** (`game.extra`, come quelle della domenica e delle feste): fuori dal limite di 4, non fermano il timer.
- **Chi aveva vinto la prima battaglia con le regole di prima** (una carta alla volta) ha `duel.redo`: la Griglia torna a dare la sua bustina, una volta sola (`rewardState` la dà come `'first'`, `winBattle` toglie `redo` senza toccare `won`). Un messaggio (`redoDlg`, `seen.redo`, una volta sola) lo propone: "Gioca" apre il foglio della Griglia, "Più tardi" chiude e la bustina resta lì. Alla fine della battaglia rivinta non compare "sbloccato" (non si apre niente di nuovo).

### Nella lista delle battaglie

- **Aspetto**: ogni avversario è uno striscione inclinato con il numero, il nome e il suo simbolo, grande e tagliato, sullo sfondo (`foeSign` in `js/ui/foes.js`). Il colore è uno solo, l'accento: pieno se la battaglia deve ancora dare la bustina, tenue se è già vinta, grigio se è bloccata. Solo il boss è dorato (oro spento finché è bloccato).
- **La battaglia più difficile tra le sbloccate** (quella da giocare; alla fine il boss) è più grande delle altre, con la frase sulla famiglia sotto il nome ("Il boss di oggi" per il boss). Finché ha una bustina da dare, la bustina ondeggia e ogni tanto passa un riflesso. Nelle altre c'è solo il nome: la frase è nel foglio prima della battaglia.
- **"Sfida un amico"** è un pulsante inclinato del colore delle schede, con il nome a sinistra e due persone, una dietro l'altra e più tenue, grandi e tagliate sullo sfondo come i simboli degli avversari; se è bloccata sono grigie, con il lucchetto a destra; una riga piccola sotto il nome c'è solo quando serve (bloccata, senza mazzo, partita da riprendere).
- **Ordine**: in alto le battaglie sbloccate, dalla più difficile alla più facile (così la più difficile, alla fine il boss, è sempre in cima senza scorrere); sotto quelle ancora bloccate, dalla prossima da sbloccare all'ultima. Le separano il colore e un po' di spazio in più (21px invece di 9), senza una linea.
- Accanto al pulsante di ogni battaglia che **deve ancora dare il premio** c'è il simbolo di una **bustina** (lo stesso disegno delle bustine dell'app, in piccolo).
- Le battaglie già vinte hanno una spunta bianca in un dischetto in rilievo del colore d'accento (lo stesso stile del pallino della media; scartato l'esagono, che vuol dire potenza); quelle ancora bloccate un lucchetto.
- **Ultima battaglia, premio del giorno già preso**: al posto della bustina colorata c'è una **bustina grigia**, senza timer né numeri (le ore che mancano sono solo nel title). A mezzanotte, quando finisce la giornata, torna la bustina colorata.
- **Prima di combattere il boss, con il premio di oggi già preso**: nel riquadro del premio c'è il tempo che manca alla fine della giornata (mezzanotte), solo nell'unità più grande e arrotondato per difetto: "5H" da un'ora in su, "59M" sotto l'ora, e "1M" anche nell'ultimo minuto, mai i secondi (`leftUnit` in `util.js`). Si aggiorna ogni 30 secondi finché il riquadro è aperto (non serve che sia preciso); dopo mezzanotte torna la bustina.
- **Senza mazzi**, nello stesso riquadro a sinistra c'è comunque il riquadro del mazzo, grigio, con "Nessun mazzo"; il pulsante a destra è "Crea mazzo" (corto, per stare su una riga anche a 320px).
- Il **nome del nemico** in quel riquadro sta sempre su una riga: se non ci sta, il carattere si rimpicciolisce (fino a 15px).
- In battaglia, **accanto al punteggio**, il nome del nemico non si taglia con i puntini: se intero non ci sta, si usa la sua forma corta (`enemy.<id>.short`: il titolo per i boss, "Lord"; il nome della famiglia senza articolo e senza aggettivo, "Metalli", "Famiglia N"), e se non ci sta neanche quella il carattere si rimpicciolisce (fino a 11px). Nei messaggi e altrove resta intero.

### Mazzi dei nemici

- **Mazzi fissi, scelti da noi** (in `js/enemies.js`, non generati), uno per battaglia, di difficoltà crescente. La prima ha solo carte deboli, così si vince con le carte delle bustine di benvenuto.
- **Punti**: i 9 nemici stanno nei **16 punti** del giocatore, i boss arrivano a **22** (`BOSS_POINTS`). I mazzi si cercano con il simulatore (`node tools/sim-hand.mjs pick`, che prova tutti i mazzi della famiglia entro i punti).
- **Battaglia finale: quattro mazzi** di difficoltà più o meno uguale, con **1 o 2 Leggendarie** e accanto carte deboli che le fanno entrare. Deve restare difficile da battere.
- Ogni giorno la battaglia finale usa **uno dei quattro boss, a turno**: Don Ciminiera, poi Baronessa Nicotina, poi Lord Posacenere, poi il Conte di Montecicco, e di nuovo da capo. Così il giorno dopo c'è **sempre un boss diverso**.
  - Il boss dipende **solo dal giorno** (che finisce a mezzanotte): tutti quelli che giocano nello stesso giorno trovano lo stesso boss, e ricaricare l'app o perdere e rigiocare non lo cambia.
  - Calcolo: numero di giorni tra una data fissa di partenza e la data di oggi (giorno locale, come il resto dell'app), modulo il numero dei boss. Si contano i giorni di calendario, non le ore, così l'ora legale non sposta il conto.
  - Il premio del giorno dipende **dalla data, non dal boss** (`duel.daily`): aggiungere un boss cambia chi si incontra oggi, ma la bustina non si prende due volte e non si perde.
  - **A cavallo della mezzanotte**: si combatte il boss mostrato nel foglio aperto o già in battaglia; quello nuovo arriva riaprendo il foglio (anche con Riprova). La bustina conta per il giorno in cui si vince.
- Le Leggendarie sono 8 in tutto: i quattro mazzi finali ne condividono qualcuna, ed è normale (il computer non le "possiede").
- Un test controlla che ogni mazzo abbia 8 carte diverse ed esistenti, che stia nei punti (16 i nemici, 22 i boss) e che ogni boss abbia almeno una Leggendaria.

### Il computer

La strategia cresce con la posizione della battaglia, non con il nemico (dettagli in [variante-mano.md](variante-mano.md#il-computer)):

- battaglie 1–3 (`rand`): in attacco una carta e una statistica a caso, in difesa una carta a caso;
- battaglie 4–6 (`high`): in attacco il valore più alto, in difesa la carta con il valore più alto nella statistica attaccata;
- battaglie 7–10 (`smart`): in attacco la coppia carta e statistica più difficile da battere (per esempio Cuore 2 è forte, perché quasi tutte le carte hanno Cuore 0), in difesa la carta più debole tra quelle che vincono, o che pareggiano, o sacrifica la più debole.
- Il computer non bara: in difesa vede la carta dell'attaccante, giocata scoperta come la vede il giocatore, ma mai la mano dell'altro.

### I 10 nemici

In ordine di **difficoltà vera**, dalla simulazione (`node tools/sim-hand.mjs`; un test lo controlla): la percentuale di vittorie del giocatore scende da una battaglia all'altra. Non in ordine di potenza (14, 31, 16, 30, 24, 33, 34, 45, 34; i boss 47–52, tutti nella fascia oro: un test lo controlla): la potenza è una somma e non sa quali statistiche sono rare. I progressi sono solo quante battaglie hai vinto, quindi riordinarle lascia sbloccate le stesse n.

Ogni nemico è una **famiglia di sostanze** che stanno davvero insieme (stessa classe chimica o stessa origine): giocando si impara anche da dove vengono. I nomi sono nei testi (`locales/it.js`, `en.js`, `es.js`), i mazzi in `js/enemies.js`.

| # | Nemico | Famiglia | Carte | C/NC/R/E/L | Punti | Vittorie |
|---|---|---|---|---|---|---|
| 1 | **La Griglia** | ammine che si formano anche cuocendo la carne alla brace | IQ, Glu-P-2, Trp-P-1, Trp-P-2, A-α-C, MeA-α-C, Acetammide, Acido caffeico | 7/1/0/0/0 | 1 | 100% |
| 2 | **Il Catrame** | idrocarburi policiclici aromatici | Benz[a]antracene, Benzo[b]fluorantene, Benzo[k]fluorantene, Crisene, Dibenz[a,h]antracene, Dibenzo[a,l]pirene, Dibenzo[a,i]pirene, Naftalene | 0/5/3/0/0 | 11 | 97% |
| 3 | **I Profumieri** | aromi e solventi dal profumo dolce | Acetato di isobutile, di metile, di benzile, Acido acetico, Acetoina, Acetone, Glicerolo, Glicole propilenico | 0/8/0/0/0 | 8 | 100% |
| 4 | **Le Aldeidi** | si formano bruciando gli zuccheri del tabacco | Formaldeide, Acetaldeide, Propionaldeide, Crotonaldeide, Furfurale, 2,3-Pentandione, Furano, Acetoina | 2/2/3/0/1 | 12 | 81% |
| 5 | **La Famiglia N** | nitrosammine, le più tipiche del tabacco | NDMA, NDEA, NDELA, NMOR, NPYR, NSAR, NNK, NNN | 2/3/3/0/0 | 9 | 67% |
| 6 | **Il Gruppo 1** | cancerogeni certi (IARC gruppo 1) e quasi certi | Benzene, Diossine, o-Toluidina, Aflatossina B1, Stirene, Polonio-210, Catecolo, Chinolina | 2/2/2/2/0 | 12 | 66% |
| 7 | **La Fabbrica** | solventi e materie plastiche | Toluene, Acetato di vinile, Acrilammide, Nitrobenzene, Cresoli, Ossido di etilene, Etilbenzene, Glicole dietilenico | 2/1/4/1/0 | 12 | 52% |
| 8 | **I Metalli Pesanti** | metalli assorbiti dalla pianta del tabacco, con due nitrosammine del concime nitrico | Cromo, Cobalto, Berillio, Polonio-210, Uranio-238, Uranio-235, NSAR, NPYR | 2/1/1/3/1 | 16 | 45% |
| 9 | **La Nube** | i gas e i vapori del fumo | Acido cianidrico, Isoprene, Idrazina, 2-Nitropropano, Ammoniaca, Formaldeide, Nitrometano, Furano | 4/0/1/2/1 | 12 | 42% |
| 10 | **Il boss del giorno** | il meglio di tutto: quattro boss, uno al giorno | vedi sotto | — | 19–20 | 4–16% |

Vittorie: media dei tre mazzi del giocatore di `tools/sim-hand.mjs` (solo Comuni e Non comuni, fino alle Rare, il
meglio del gioco, tutti entro i 16 punti), 10.000 partite per battaglia, errore ±1%. Con i 16 mazzi veri di
`tools/sim-catalysts.mjs` (`battles`, giocatori che sanno giocare) le prime sei battaglie sono quasi regalate
(95–100%) e la discesa comincia dalla 7ª: 77%, 68%, 60%, boss 36–52%. Con i giocatori che ragionano (±4): 82%, 73%,
74%. Le tabelle complete sono in
[catalizzatori.md](catalizzatori.md#catalizzatori-degli-avversari).

**Il boss del giorno**: quattro boss diversi, ognuno con il suo nome e il suo mazzo. Nella lista delle battaglie la decima mostra il nome del boss di oggi. Ogni nome ha un titolo nobiliare diverso, così si capisce che sono quattro versioni dello stesso scontro finale.

| Boss | Perché il nome | EN / ES | Mazzo (C/NC/R/E/L, punti) | Vittorie |
|---|---|---|---|---|
| **Don Ciminiera** | "fumare come una ciminiera"; ha i gas del fumo | Don Chimney / Don Chimenea | Monossido di carbonio, Acroleina (L), Benzene, Idrazina (E), Ammoniaca (R), 2-Nitropropano, Isoprene, Acido cianidrico (E) — 2/0/1/3/2, 19 | 10% |
| **Baronessa Nicotina** | l'unico dei quattro con la Nicotina, con gli altri due alcaloidi del tabacco e con l'Ammoniaca e l'Acetaldeide, spesso collegate al suo effetto | Baroness Nicotine / Baronesa Nicotina | Nicotina (L), Anabasina, Nornicotina, 1,3-Butadiene, Acido cianidrico (E), Ammoniaca, Acetaldeide (R), Monossido di carbonio (L) — 0/2/2/2/2, 20 | 4% |
| **Lord Posacenere** | il più "pesante": Cadmio, Piombo, Benzene | Lord Ashtray / Lord Cenicero | Cadmio, Formaldeide (L), Piombo, Benzene (E), Nitrobenzene, Selenio (R), Polonio-210 (NC), Catecolo — 1/1/2/2/2, 19 | 13% |
| **Conte di Montecicco** | il conte di Montecristo e una "cicca". Il mazzo racconta il romanzo: i veleni lenti della vendetta (Arsenico, Piombo, Mercurio, Acido cianidrico), le monete del tesoro (Nichel, Cobalto), la muffa della cella (Aflatossina B1 e la Cumarina del fieno ammuffito) | Count of Monte Cigristo / Conde de Montecolilla | Arsenico (L), Piombo, Mercurio, Nichel, Acido cianidrico (E), Aflatossina B1, Cobalto (R), Cumarina — 1/0/2/4/1, 20 | 16% |

I boss sono i più duri di tutti su tutti e due i panel di mazzi del giocatore, ma non sempre i mazzi di **potenza**
più alta: la potenza è una somma. Dall'1/1/2027 però stanno tutti nella fascia oro (da 46), perché l'esagono è quello che si vede: prima Ciminiera (42) e
Nicotina (43) erano viola, quasi come i Metalli (45). Nomi scartati: "Count of Monte Butto", "Count of Monte Cigsto" (in inglese "Cigristo" tiene dentro sia *cig* sia *Cristo*); "Conde de Montepitillo" ("colilla" è proprio la cicca).

**Il disegno**: ogni boss ha il suo copricapo, una forma semplice che si riconosce dal contorno (`js/ui/foes.js`): Don Ciminiera un borsalino, Baronessa Nicotina un diadema a tre punte, Lord Posacenere un cilindro, il Conte un cappello con la piuma (ridisegnati il 2/1/2027: due o tre pezzi pieni, la tesa staccata; scartati la bombetta, poco da lord, la corona con le perle, e i dettagli come fasce e gemme, troppo complicati); nella lista sta al posto del 10 (da sbloccato, grande sullo sfondo), e nel tabellone di fine partita, grande e tenue sullo sfondo, dalla sua parte. In battaglia non c'è. Gli altri avversari hanno un simbolo della loro famiglia sullo sfondo della lista e, in rosso (l'oro è solo dei boss), del tabellone di fine partita, e tengono il numero: fiamma (Griglia), colata che gocciola (Catrame; una goccia sola sembrava acqua), boccetta con lo spruzzo (Profumieri), caramella (Aldeidi, dagli zuccheri bruciati), molecola con l'azoto al centro (Famiglia N), segnale di pericolo (Gruppo 1), fabbrica, incudine (Metalli), nuvola di fumo (Nube). Tutti i disegni sono una forma piatta di un colore solo, ad angoli morbidi; i dettagli sono buchi o stacchi, non un secondo colore, perché dietro c'è una sfumatura. Quello che li fa riconoscere sta al centro: nella lista sopra e sotto sono tagliati.

Scartato: "King del bong" (il bong si usa per la cannabis: fuori tema per un'app sul tabacco).

### Difficoltà

Le prime tre battaglie sono quasi regalate (servono a imparare e a ricevere le prime bustine), poi la percentuale scende
fino ai boss, difficili anche con le carte migliori, come voluto. Con le sole Comuni e Non comuni la salita è ripida (0%
dalla 5ª in poi): da tenere d'occhio provando. Quanto spostano i catalizzatori degli avversari è in
[catalizzatori.md](catalizzatori.md#catalizzatori-degli-avversari).

### Il turno contro il computer

- **In attacco**: le tue 3 carte sono una **pila**, una sopra l'altra; ogni statistica sopra 0 è un pulsante, e un tocco sceglie carta e statistica insieme. La carta sbatte nel tuo slot e il computer risponde con la sua, scoperta: al suo colpo si vede il risultato.
- **In difesa**: il computer gioca la sua carta scoperta e la sua statistica arriva come barra rossa; sopra ognuna delle tue 3 carte c'è il suo valore (verde se vince, grigio se pareggia, rosso se perde). Giochi una carta toccandola o trascinandola nello slot, e parte il confronto.
- Dopo il confronto si tocca lo schermo per andare avanti: non c'è un pulsante "Avanti", tutto lo schermo lo è (tranne la X per uscire), con la scritta "Tocca per continuare". **Tenendo premuto** lo schermo, contro il computer, i turni vanno avanti da soli (ogni risultato resta a schermo un momento) e si fermano quando tocca al giocatore scegliere, a un fumetto del tutorial o alla fine; il tocco con cui si lascia non conta. Tra due telefoni no: ogni risultato va controllato a voce. Nessun testo lo spiega.
- Niente "Rifai il turno" né codice di controllo: non servono, c'è un solo telefono.
- La schermata nel dettaglio (misure, animazioni, riordino della mano e della pila): [variante-mano.md](variante-mano.md#la-schermata).

## Primo ingresso e spiegazioni

Come per la tab Bustine, ogni spiegazione compare **una volta sola** (si segna nello stato che è stata vista).

1. **Prima apertura della tab Sfida**: un pop-up spiega le battaglie e porta a creare il primo mazzo. Non parla del numero di carte: la tab si apre solo con 8 carte diverse (prima è disattivata), quindi chi la apre le ha già, e il contatore dell'editor mostra quante ne servono.
2. **Prima apertura dell'editor del mazzo**: una breve spiegazione: stai scegliendo le carte che porti in battaglia; le carte che vinci valgono solo durante la partita e restano sempre tue; le Comuni sono gratis, le altre costano punti; cosa fa la spunta; puoi salvare fino a 4 mazzi.
3. **Il tutorial è la prima battaglia** (la Griglia): i fumetti (`seen.learn`, testi `tut.*`) compaiono finché non la si gioca fino alla fine una volta:
   - prima del primo attacco: le 3 carte in mano e la pila (tocca una statistica, trascina per riordinare);
   - prima della prima difesa: la carta scoperta dell'avversario e i valori sopra le tue carte;
   - dopo il primo turno vinto: chi vince attacca;
   - poi lo scopo: le carte in tutto dopo 20 turni;
   - il consiglio sulle statistiche rare dal 4° turno.
   La spiegazione del pareggio (piatto e attacco all'altro) non aspetta il tutorial: compare **la prima volta che capita un pareggio contro il computer**, anche in una battaglia successiva (si segna in `seen.tie`), così la vede anche chi ha finito il tutorial senza pareggi.
4. **Sfida tra due giocatori**: il pulsante **"Sfida un amico" resta disattivato finché non si vince la prima battaglia contro il computer**, con un lucchetto e, **dentro il pulsante, sotto il titolo**, la riga piccola che spiega perché ("Vinci la prima battaglia per sbloccarla"). La prima volta che la si apre, un **pop-up** (una volta sola, `pvp.introP2`) spiega come funziona: inquadrate a vicenda i QR, chi attacca dice la forma e la statistica ad alta voce, chi difende dice la forma della sua carta, controllate che i simboli siano uguali.

## Fine partita

- **Schermata di vittoria**: titolo dorato con raggi lenti e coriandoli, "Hai battuto <nemico>", il **tabellone**
  (carte tue e del nemico, una barra divisa tra i due colori, i turni), il **premio** in un riquadro (la bustina,
  "+1 bustina!", pulsante Bustine) e, alla prima vittoria, il riquadro della battaglia sbloccata, con il lucchetto intarsiato. Niente medaglie
  o altri disegni sopra il titolo.
- Se il premio non c'è, lo stesso riquadro con la bustina grigia e una spunta, "Già preso", e la frase dipende dal
  motivo: **il boss** ("Premio di oggi": una bustina al giorno, torna domani), **le altre battaglie** (nessuna frase: solo
  "Già preso"). Un solo pulsante, Battaglie. Nella sfida tra due
  giocatori, al posto del premio, un riquadro con il simbolo dei due amici dice che non ci sono premi.
- I riquadri sono inclinati come quelli della battaglia ed entrano uno dopo l'altro: il tabellone da sinistra, il premio da destra (la
  bustina un attimo dopo), la battaglia sbloccata da sinistra, poi i pulsanti. Il tabellone prende il colore di chi ha vinto, dal
  suo lato. Da ferma la bustina non copre mai le scritte.
- **Schermata di sconfitta** che non fa sentire in colpa: titolo argento, "Questa volta ha vinto <nemico>", lo stesso
  tabellone, e solo **Battaglie** e **Riprova** (niente "Cambia mazzo" né consigli: il mazzo si cambia da Battaglie).
- Pareggio impossibile: dopo 20 turni con le stesse carte si va allo spareggio, fino al prossimo turno vinto.

## Vincoli

- **Nessun server** e nessun backend.
- **Niente da installare**: deve funzionare nel browser del telefono, come pagina statica (per esempio su GitHub Pages).
- Deve funzionare anche senza internet durante la partita.

## Sfida tra due giocatori: decisioni

Dove il resto del documento dice altro, vale questa sezione.

| Tema | Decisione |
|---|---|
| Collegamento | **Solo QR**, nella stessa stanza: ognuno inquadra il QR dell'altro, poi a ogni turno le scelte si dicono a voce e si toccano sui due telefoni. Niente link da mandare né codice da digitare. |
| Mazzo | Quello selezionato nella tab, mostrato in un foglio prima della partita (come per le battaglie), da cui si può cambiare. |
| Nome dell'avversario | Il **nome del suo mazzo**, che viaggia nel QR. Se il mazzo ha il nome predefinito ("Mazzo N"), si vede **"Avversario"**: "Mazzo 1" detto dell'altro confonderebbe. |
| Le forme delle carte in mano | Ogni carta in mano ha una **forma**: cerchio, triangolo o quadrato, contornati in un tondo (niente colori). È della carta, non del posto sullo schermo: riordinando la mano ogni carta tiene la sua; la carta pescata prende la forma di quella appena giocata, così le tre forme sono sempre diverse. |
| Codice di controllo | **3 simboli SVG pieni e colorati** (stella, rombo, croce, cuore, luna, goccia; 4 colori), uguali sui due telefoni se sono allineati. Nessuno è una forma delle carte in mano. Niente emoji (vietate nell'app). |
| Andare avanti | Come contro il computer: **si tocca lo schermo**, niente pulsante "Avanti". Subito sotto la scritta del risultato c'è una **pillola** con il codice di controllo e, in fondo, **"Rifai il turno"** come sola freccia indietro (il nome resta per i lettori di schermo); resta la X per uscire. |
| Correzioni | "Rifai il turno" dopo il risultato e **"Annulla ultimo turno"** a inizio turno (si torna indietro un turno alla volta), senza la storia delle mosse. |
| Rivincita | **Senza rifare i QR**: a fine partita tutti e due toccano "Rivincita"; stessi mazzi, nuovo mescolamento ricavato dai dati già scambiati (il seme comune più il numero della partita), e comincia l'altro giocatore. Per cambiare mazzo si rifanno i QR. |
| Spiegazione | Un pop-up la prima volta (vedi "Primo ingresso e spiegazioni", punto 4). |
| Fotocamera assente o permesso negato | **Solo un messaggio** che spiega come dare il permesso: servono tutti e due i QR, quindi senza fotocamera non si gioca. |
| Lettura del QR | Con il lettore integrato del browser (`BarcodeDetector`) dove c'è, altrimenti con una libreria copiata nel repository (su iPhone serve sempre). |
| Sblocco | Il pulsante "Sfida un amico" è **disattivato finché non si vince la prima battaglia** contro il computer; dentro il pulsante, sotto il titolo, una riga piccola dice perché ("Vinci la prima battaglia per sbloccarla"). |
| Premi, regole | Come sopra: nessun premio, mazzo di 8, mano di 3 e 20 turni. La partita in corso si salva nel telefono e sopravvive a una ricarica. |

## Architettura scelta: QR iniziale + lockstep deterministico

L'idea è che i due telefoni non si scambino lo stato della partita, ma solo **i dati di partenza** (con un QR) e **le mosse** (a voce, con un tocco).

1. **Scambio iniziale.** Ogni telefono mostra un QR con il proprio mazzo per la partita. L'altro lo inquadra con la fotocamera. Alla fine tutti e due i telefoni hanno entrambi i mazzi.
2. **Turno.** Chi attacca dice ad alta voce la forma della sua carta e la statistica, chi difende la forma della sua; ognuno tocca sul proprio telefono quello che dice l'altro.
3. **Calcolo locale.** Ogni telefono calcola da solo chi ha vinto e sposta le carte. Visto che i dati di partenza e le mosse sono gli stessi, i due telefoni arrivano sempre allo stesso stato, mani comprese.
4. **Controllo.** A ogni turno entrambi i telefoni mostrano un piccolo codice di controllo. Se i codici non coincidono, i giocatori se ne accorgono subito (vedi sotto).

Durante la partita non c'è nessuna comunicazione tra i dispositivi: niente rete, niente messaggi persi.

Nota: ogni telefono conosce anche il mazzo e la mano dell'avversario, quindi le carte dell'altro restano nascoste solo perché l'app non le mostra prima del confronto.

### Contenuto del QR

| Campo | Descrizione |
|---|---|
| Versione protocollo | per rifiutare partite tra versioni incompatibili dell'app |
| Mazzo | 8 ID di carte (1 byte ciascuno, 1-111) |
| Statistiche delle 8 carte | 5 valori da 0 a 5 per carta (3 bit ciascuno, 15 byte in tutto) |
| Nome del mazzo | il nome scelto dal giocatore (vuoto = nome predefinito: l'altro vede "Avversario") |
| Nonce | numero casuale del giocatore (32 bit): decide i ruoli A e B e, con quello dell'altro, il seme del mescolamento |

Mettere le statistiche nel QR, invece di un hash della versione del catalogo, ha due vantaggi:

- i due telefoni calcolano sempre con gli stessi numeri, anche se uno dei due non ha ancora l'ultima versione dell'app;
- una modifica ai testi o alle note delle carte (come la nota della Cumarina) non blocca le partite.

#### Come è fatto

- **Testo del QR**: `QP` seguito dai byte in **base45** (RFC 9285), che il QR salva in modalità alfanumerica. Byte: versione del protocollo (`PROTO` in `pvp.js`, ora 13 con i catalizzatori accesi, 11 senza; i catalizzatori aggiungono 3 byte prima del nome), nonce (4 byte), gli 8 numeri di carta, la loro versione (2 bit l'una: normale, neon o segreta), le 40 statistiche da 3 bit (15 byte), la lunghezza del nome e il nome in UTF-8. Con un nome corto sono circa 50 caratteri: un QR piccolo, che si legge in fretta. Se cambia il formato o una regola della partita (i due telefoni la ricalcolano dalle mosse), si alza `PROTO`: un telefono rifiuta il QR di un'altra versione con un messaggio ("aggiornate tutte e due"), e una partita salvata con un altro `proto` viene scartata (`playable` in `ui/pvp.js`).
- **Il QR si rifiuta** se non è dell'app, se è danneggiato, se ha una carta che il telefono non conosce (catalogo più nuovo: stesso messaggio della versione), se il mazzo supera i **16 punti** (con lo stesso `PROTO` non può succedere: solo un QR manomesso), o se è **il proprio** (stesso nonce, per esempio la foto del proprio schermo).
- **Ognuno gioca dal proprio lato**: in `hand.js` il proprio mazzo è sempre `p`, quello dell'altro `e` (le regole sono simmetriche). Gli ID delle carte dell'altro sono spostati di 10000 (`FOE`: sopra gli ID di ogni versione, vedi `VERSION` in `cards.js`), così la stessa carta può stare in tutti e due i mazzi. La versione di ogni carta viaggia nel QR: l'altro la vede com'è, ed entra nel codice di controllo. Le carte dell'altro si disegnano dal proprio catalogo (nella propria lingua), con le statistiche del QR.
- **La partita è la lista delle mosse**: lo stato si ricalcola da capo (`replay`, con `newHand`). Una mossa è `[forma di chi attacca, statistica, forma di chi difende]`, cioè quello che si dice a voce, uguale sui due telefoni (`playMove`, `cardOfMark`, `MARKS` in `pvp.js`). "Rifai il turno" e "Annulla ultimo turno" tolgono l'ultima mossa; la rivincita aumenta il numero della partita (nuovo seme) e cambia chi comincia.
- **Salvataggio**: la partita in corso sta in `localStorage` (`qp-pvp`), fuori dallo stato e dal backup, e si cancella con gli altri dati. Dopo una ricarica, il pulsante "Sfida un amico" dice "Partita in corso" e la riprende. Uscire (X o "Esci") la cancella.
- **Il codice di controllo** è un hash dello stato (mazzi, mani e loro forme, piatto, turno, chi attacca) scritto come giocatore A e B (non "io" e "l'altro"), quindi uguale sui due telefoni: 3 simboli da 24 (6 forme per 4 colori), due telefoni fuori passo hanno lo stesso codice 1 volta su 13824.
- **Librerie** in `js/vendor/`, caricate solo dalla schermata del QR: `qrcode.js` (qrcode-generator 1.4.4, MIT, licenza nell'intestazione) per disegnare il QR, `jsQR.min.js` (jsQR 1.4.0, Apache 2.0, licenza in `LICENSE-jsQR.txt`) per leggerlo dove il browser non ha `BarcodeDetector`.

## Ruoli

- Giocatore **A** = chi ha il nonce più basso, giocatore **B** = l'altro. In caso di nonce uguali si rigenera.
- Chi attacca: A al primo turno, poi chi ha vinto il turno precedente; in caso di pareggio attacca l'altro giocatore.

## Il turno, sullo schermo

Ogni telefono è in uno di due ruoli: **attacco** o **difesa**. Le forme si vedono sulle tue carte (nella pila e nella mano, in fondo alla riga della famiglia) e sui dorsi delle 3 carte coperte dell'altro.

### Attacco

- Si sceglie dalla **pila**, come contro il computer: un tocco su una statistica sceglie carta e statistica. Le statistiche a 0 sono spente; le due carte tutte a zero (Cumarina, Glicole dietilenico) mostrano **solo Cancro**, con valore 0.
- La carta vola nello slot e sotto compare la barra della statistica con la grafica dell'app (parallelogramma inclinato, icona, nome e valore). Il messaggio dice cosa dire ad alta voce: «forma, statistica» (per esempio "triangolo, cancerogeno").
- Sotto, le 3 carte coperte dell'altro, con le loro forme: quando l'altro dice la forma della carta con cui difende, la si tocca, e il turno si risolve subito. Fino a quel momento si può toccare la propria carta nello slot per riprenderla: torna la pila e si sceglie un'altra carta o statistica. Se si tocca la forma sbagliata, si usa "Rifai il turno".

### Difesa

- Si tocca la forma detta dall'altro fra le sue 3 carte coperte: la carta va nel suo slot, **ancora coperta**. Poi si tocca la statistica: ci sono sempre **tutte e 5**, senza valori, così non dicono niente della carta. Le barre sono rosse e dal lato dell'altro, perché la scelta è sua. All'inizio le 3 carte sono sole, un po' più in alto del centro; toccata una, salgono gradualmente per fare posto alle barre, che entrano da sinistra.
- Scelte forma e statistica, dopo un secondo la carta **si gira**. Fino ad allora si possono cambiare tutte e due (il secondo riparte); dopo no: si corregge solo con "Rifai il turno". Anche ricaricando la pagina la carta resta girata.
- Se la carta non può giocare quella statistica (vale 0) la mossa è impossibile: resta coperta e compare "Non torna: ricontrolla con l'altro giocatore".
- Arriva la barra rossa con la statistica e il valore, e la mano sale con il valore sopra ogni carta (verde, grigio, rosso), come contro il computer. Si gioca una carta, e il messaggio dice la sua forma da dire ad alta voce. Le due carte in campo tengono la loro forma anche con il risultato, fino a "Tocca per continuare", così chi difende può rileggerle.

### Risultato

1. Ogni telefono mostra il risultato appena sa tutto: le due carte affiancate, il valore della statistica sotto ognuna, il vincitore che "prende" la carta dell'altro (o le due carte che vanno nel piatto).
2. **Chi difende aspetta un po' di più** (circa 1,4 s) dopo aver giocato la sua carta, perché l'altro tocca la forma dopo averla sentita: così il risultato arriva sui due telefoni più o meno insieme.
3. Subito sotto la scritta del risultato, una pillola: "Controllo", i 3 simboli SVG colorati e, in fondo, **"Rifai il turno"** come freccia indietro. Per andare avanti si tocca lo schermo, come contro il computer.

### Correggere un errore

- Finché non si tocca lo schermo per andare avanti, **tutti e due** possono premere "Rifai il turno": si torna all'inizio del turno, con le stesse carte, e lo si gioca di nuovo.
- A inizio turno c'è **"Annulla ultimo turno"** (in alto a destra), se ci si accorge tardi che i codici non coincidono (vedi sotto).
- Ognuno va avanti quando vuole: i due telefoni non devono essere allo stesso passo, basta che le mosse siano uguali.

### Grafica

- Deve essere curata: animazioni brevi e fluide, nello stile delle animazioni già presenti (apertura delle bustine, carica della Leggendaria).
- Le carte sbattono sul campo, galleggiano sopra la loro ombra e volano nel mazzo di chi vince: vedi [decisioni.md](decisioni.md#sfida) e `js/ui/flight.js`.
- Come nella tab Bustine, la schermata di partita **non deve scorrere**: altezze in `dvh`, la carta si adatta allo spazio.

## Requisiti di determinismo

Tutti e due i telefoni devono eseguire **la stessa logica sugli stessi dati**. Quindi:

- **Niente `Math.random()` nella logica di gioco.** Per mescolare i mazzi a inizio partita si usa un generatore pseudo-casuale con seme condiviso, combinando i semi dei due giocatori dal QR (mulberry32, `rng` in `battle.js`).
- Le carte vinte vanno in fondo al mazzo del vincitore con una regola fissa: prima la carta del vincitore, poi quella dello sconfitto, poi il piatto. La carta pescata va in fondo alla mano.
- La logica di gioco è una **funzione pura** (`playHand` in `hand.js`, `playMove` in `pvp.js`), come gli altri motori dell'app (`packs.js`, `weekly.js`, `holidays.js`). Così è facile da testare in Node e garantisce la sincronizzazione.

## Codice di controllo e annullamento

- A ogni turno si calcola un hash corto dello stato e lo si mostra come **3 simboli SVG colorati** (niente emoji), uguali sui due telefoni se sono sincronizzati.
- Se i simboli non coincidono, qualcuno ha toccato la forma o la statistica sbagliata: **"Annulla ultimo turno"** ripristina lo stato precedente. Basta conservare la lista delle mosse e ricalcolare da capo.
- Niente storia delle mosse: si annulla un turno alla volta finché i simboli tornano uguali.

## Note tecniche

- **Generare il QR:** una libreria leggera in JavaScript, `qrcode-generator`.
- **Leggere il QR:** fotocamera con `getUserMedia`; `BarcodeDetector` dove c'è, altrimenti `jsQR`. L'API `BarcodeDetector` non è supportata su iOS Safari, quindi non basta da sola.
- Prima di copiare le librerie si controlla che la licenza permetta di distribuirle (MIT o simile).
- L'app non ha altre **dipendenze**: le due librerie sono copiate nel repository (`js/vendor/`), nella lista `APP` di `sw.js` per l'offline, e caricate solo quando si apre la sfida.
- La fotocamera richiede **HTTPS** (GitHub Pages lo fornisce).
- La partita in corso (dati di partenza + lista delle mosse) è salvata nel telefono, così sopravvive a un blocco dello schermo o a una ricarica della pagina.

## Alternative valutate e scartate

| Alternativa | Perché scartata |
|---|---|
| **Dati via suono** (frequenze audio, per esempio ggwave) | Fattibile, ma lenta, sensibile al rumore, richiede il microfono sempre acceso e un protocollo con conferme e ritrasmissioni. Con il lockstep non serve comunicare durante la partita. |
| **WebRTC peer-to-peer** | Serve uno scambio iniziale dei dati di connessione (fattibile con due QR) ed è più complesso. Utile solo se un giorno servirà il tempo reale. |
| **Artefatto di Claude con "room"** | Multiplayer in tempo reale senza server proprio, ma l'amico deve aprirlo da Claude con un account e i permessi giusti. |
| **Server / Firebase** | Escluso dal vincolo "nessun server". |
