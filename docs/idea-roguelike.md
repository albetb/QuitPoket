# La modalità roguelike ("Spedizione")

Una partita a parte dalla Sfida, in cui il mazzo si costruisce giocando. **C'è un prototipo giocabile, online** dal 2/1/2027 ma nascosto: il pulsante
"Spedizione" compare nella tab Sfida solo a chi ha un mazzo chiamato **"admin"** (maiuscole o minuscole). Quando uscirà dal prototipo, le
regole definitive andranno in [decisioni.md](decisioni.md).

Legenda: **[Deciso]** scelto dall'utente · **[Proposta]** di Claude, non confermata · **[Aperto]** da decidere

Per riprendere il lavoro: [A che punto siamo](#a-che-punto-siamo).

## In breve

Parti con le 5 carte di una bustina e una vita. Attraversi 3 piani scegliendo una stanza alla volta, cambi le carte, raccogli
catalizzatori e batti un boss alla fine di ogni piano. Se perdi una battaglia perdi la vita e riprovi; se perdi di nuovo senza averla
ripresa, ricominci da capo.

## Regole

### La modalità
- **[Deciso]** È parallela al resto del gioco. Sta **nella tab Sfida** e **si sblocca vincendo la prima battaglia**, come la sfida tra due
  telefoni. Nessun altro sblocco.
- **[Deciso]** Carte e catalizzatori trovati **non entrano nella collezione**, e possono essere carte che non hai.
- **[Deciso]** **Deve essere difficile da vincere.**
- **[Deciso]** Le uniche bustine sono quelle delle [ascensioni](#le-ascensioni-e-le-bustine): nessun premio da ripetere all'infinito, niente polvere,
  nessun premio giornaliero. Restano i record e i boss battuti.
- **[Deciso]** La partita si salva tra una stanza e l'altra. Chiudendo l'app a metà di una battaglia, **si ricomincia quella battaglia**.
  **[Proposta]** Con lo stesso mescolamento, così riaprire l'app non serve a cercare carte migliori.
- **[Deciso]** La carta segreta non compare mai.

### La battaglia
- **[Deciso]** Si prova con **5 carte** nel mazzo (l'idea di partenza era 4, vedi [I numeri](#4-o-5-carte)).
- **[Deciso]** Attacca **sempre per primo il giocatore**, e chi vince il turno continua ad attaccare, come nella Sfida.
  Scartati: chi inizia a caso, e un turno a testa.
- Il resto è come nella ["Mano di 3"](variante-mano.md): 3 carte in mano, 20 turni al massimo.

### Le vite
- **[Deciso]** (2/1/2027) **Una vita, che si può riprendere**: al **falò**, al posto del potenziamento, e da sola **dopo ogni boss battuto**. Prima la sconfitta chiudeva
  subito la partita. Scartate le 3 vite.
- **[Proposta]** Chi perde con la vita la perde e **riaffronta lo stesso nemico**, con le carte rimescolate; chi perde senza ha finito. È la regola già decisa per "Vita in più".
- **[Deciso]** **"Vita in più"** resta: **Epico**, esce **una volta a partita**, e si consuma quando perdi e la vita non c'è già più.

### I piani
- **[Deciso]** La **scelta delle stanze**:
  - ogni piano è un mucchio di stanze: ne escono 3, ne scegli una, le altre tornano nel mucchio;
  - la prima scelta è sempre fra 3 battaglie normali;
  - al massimo una stanza tranquilla per volta;
  - il capobranco esce solo dalla metà del piano; la sua carta è larga: di lato ne copre una, in mezzo è obbligatorio;
  - si va avanti finché restano 3 stanze; l'ultima scelta è fra quelle, tutte scoperte, e le 2 non scelte si perdono;
  - poi il falò e il boss.
- **[Deciso]** **Ogni piano ha sempre le stesse stanze**, nello stesso numero. Quindi in ogni piano c'è **un mercante garantito**: prima o poi esce, sta al
  giocatore sceglierlo.
- **[Deciso]** 3 piani da 8 stanze, cioè 6 scelte più falò e boss. I falò di un piano sono **due**: uno nel mucchio e uno sempre prima del boss.

| Stanza | Nel mucchio | Cosa dà |
|---|---|---|
| Battaglia | 4 | 1 carta su 3, al posto di una tua, e poche monete |
| Capobranco | 1 | 1 catalizzatore su 3 e monete |
| Tesoro | 1 | 1 catalizzatore a caso e monete |
| Mercante | 1 | vende 3 carte e 3 catalizzatori |
| Falò | 1, più uno prima del boss | potenzia una carta, **oppure** ridà la vita |
| Boss | fuori dal mucchio | 1 catalizzatore **leggendario** su 3, monete, la vita se l'avevi persa e (proposta) 1 carta su 3 |

### Il falò
- **[Deciso]** (2/1/2027) Si sceglie: **riprendere la vita** (solo se l'hai persa) **o potenziare**. Con Mantice il falò vale due volte, quindi si possono fare tutte e due.
- **[Deciso]** Potenzia una carta: **+1 a una caratteristica a tua scelta** fino alla fine della partita, **anche a una che la carta non aveva**
  (da 0 a 1).
- **[Deciso]** Una carta si potenzia **una volta sola**, salvo effetti particolari (eventi, catalizzatori).
- **[Deciso]** Sulla caratteristica potenziata compare il pallino, **di un colore diverso dal verde**. **[Proposta]** Nel prototipo è
  **fucsia**, lontano dal rosso e dai colori delle rarità: da confermare guardandolo.
- **[Deciso]** Una carta potenziata **Epica o Leggendaria diventa la sua versione neon**. Le altre rarità non hanno la neon: solo il pallino.
- **[Deciso]** Non si supera 5. Se la carta viene sostituita, **il potenziamento si perde** con lei.
- Da tenere d'occhio: con 2 falò per piano sono fino a 6 potenziamenti per 5 carte, quindi il mazzo può finire tutto potenziato.

### Le monete
- **[Deciso]** Le danno il tesoro e **tutte le battaglie**, di più capobranco e boss. Si spendono dal mercante.
- **[Proposta]** Valgono solo in quella partita e non sono polvere. Alla fine si perdono.
- **[Proposta]** Nel prototipo si chiamano "monete"; quantità e prezzi sono sotto, nei [numeri](#la-partita).

### Il mercante
- **[Deciso]** Per adesso vende solo le 3 carte e i 3 catalizzatori.
- **[Aperto]** In futuro, forse, anche **effetti monouso**, comprati e usati una volta sola.

### Gli eventi
- **[Deciso]** L'idea piace, ma vanno fatti **belli e divertenti**: meglio pochi e curati. **[Deciso]** Fuori dal primo prototipo.
- **[Proposta]** Ogni evento è una scena breve con una scelta rischiosa, e il rischio si capisce prima. Prime idee:
  - **Lo specchio**: combatti contro una copia del tuo mazzo. Se vinci, potenzi una carta anche se l'avevi già potenziata.
  - **Il vecchio alambicco**: ci metti una carta e ne esce un'altra a caso, di una rarità più alta o più bassa.
  - **La macchinetta inceppata**: hai pagato e non scende niente. Le dai un calcio (un catalizzatore a caso, o perdi altre monete) o te ne vai?
  - **Due provette senza etichetta**: una ha un catalizzatore forte, l'altra un effetto cattivo fino al prossimo boss. Puoi pagare per leggerne una.
  - **Il professore distratto**: ti potenzia una carta, ma la caratteristica la sceglie lui.

### Le ascensioni e le bustine
- **[Deciso]** **5 ascensioni** (livelli di difficoltà): **la prima è la partita normale**, le altre 4 aggiungono ognuna un debuff, e i debuff
  **si sommano** (alla quinta ci sono tutti e 4).
- **[Deciso]** **1 bustina per ognuna, solo la prima volta che la batti**: 5 in tutto. Essendo un numero finito non si può giocare all'infinito per averne.
- **[Aperto]** Quali debuff: si scelgono più avanti. **[Proposta]** Nel prototipo, in quest'ordine: dal mercante tutto costa la metà in più; **la vita persa
  non torna più**; dal secondo piano i nemici normali hanno un potere in più; i boss hanno un potere in più.
- Tolto (2/1/2027) "si parte con 5 Comuni": ora che anche il nemico più debole ha 2 Non comuni, la prima battaglia si vincerebbe il 31% delle volte. Provato e
  scartato "i boss non ridanno la vita": non cambia niente, perché la si riprende al falò dopo.
- **[Deciso]** Battere un livello apre il successivo.

### Il mazzo
- **[Deciso]** È **sempre di 5 carte esatte**: una carta nuova ne sostituisce una, oppure si rifiutano tutte e tre.
- **[Deciso]** **Il mazzo iniziale è una bustina**, aperta con le probabilità normali. Le versioni alternative e la segreta contano come carta normale.
- **[Deciso]** Le **3 carte tra cui scegliere** escono ognuna con le probabilità della **quinta carta di una bustina**: Non comune 43%, Rara 40%,
  Epica 14%, Leggendaria 3%. Non cambiano da un piano all'altro, e una Comune non esce mai.
- **[Deciso]** I **doppioni possono capitare**, nella bustina e tra le carte offerte. Le **due carte con tutte le statistiche a 0** non escono mai.
- Le statistiche si potenziano solo al falò e solo per quella partita: la carta della collezione resta com'è, con i valori ufficiali.

### I catalizzatori del giocatore
- **[Deciso]** Si trovano durante la partita, hanno la forza di quelli del gioco normale e possono essercene di nuovi, fatti apposta.
- **[Deciso]** **Nessun limite**: si tengono tutti. Si trovano solo dal mercante, nel tesoro e dal capobranco, più quelli dei boss.
- **[Deciso]** **Cinque rarità, come le carte**. **[Proposta]** Probabilità: Comune 50%, Non comune 32%, Rara 14%, Epica 4%.
- **[Deciso]** I **Leggendari** li danno **solo i boss**, a scelta **1 su 3**: pezzi unici, 2 a partita (dopo l'ultimo boss non servono).
- **[Deciso]** Cosa possono fare, tutte e quattro le cose:
  - **cambiare la battaglia**, come quelli di oggi;
  - **cambiare la partita**: più monete, sconti, una carta in più tra cui scegliere, due potenziamenti al falò;
  - **guardare rarità e neon**, per esempio +1 alle Comuni o alle carte potenziate (nella Sfida è vietato, qui no);
  - **crescere nel tempo**: più forti a ogni battaglia vinta, o per ogni catalizzatore che hai.
- **[Deciso]** **Uno 0 resta 0**, tranne quando il catalizzatore dice il contrario nel suo testo.
- **[Deciso]** Ne serviranno **più di 30**. **[Proposta]** Nel prototipo sono 44: 7 della collezione e 37 nuovi, [elencati sotto](#i-catalizzatori-del-prototipo).
- **[Proposta]** Combustione e Bioaccumulo qui non ci sono: con 5 carte durerebbero mezza partita, o non arriverebbero mai. Al loro posto Scintilla
  (primi 2 turni) e Sedimento (dal turno 11).

### I nemici
- **[Deciso]** Hanno catalizzatori diversi da quelli del giocatore: **pochi, ma molto forti**.
- **[Deciso]** Alcuni servono apposta a fermare le serie di vittorie.
- **[Deciso]** I boss hanno **poteri unici**, solo loro e anche fortissimi, e possono averne **più d'uno insieme**.
- **[Deciso]** **Quasi sempre si deve perdere contro un boss**, non nelle battaglie normali o contro il capobranco.
- **[Deciso]** (2/1/2027) Ogni nemico ha **almeno le carte di una bustina normale**: 3 Comuni e 2 Non comuni, o meglio.
- **[Deciso]** (2/1/2027) **Tutti giocano con l'intelligenza migliore.** Prima nel primo piano sceglievano a caso.
- **[Proposta]** Poteri: nessuno nelle battaglie normali dei primi due piani, **uno in quelle del terzo**; uno al capobranco del piano 2, **due a quello del piano 3**. I poteri si leggono prima di combattere, e **il boss del piano si vede
  dall'inizio del piano**, con i suoi poteri, così ci si può preparare.
- **[Proposta]** Ogni battaglia normale mostra il nemico e la forza del suo mazzo: anche la prima scelta, che è fra tre battaglie, è una scelta vera.
- **[Proposta]** I nemici normali sono le famiglie della Sfida, tre per piano. I boss sono sei, due per piano, e ne esce uno a caso:

| Piano | Boss | Poteri suoi | Altri, a caso |
|---|---|---|---|
| 1 | **Madama Brace** | Vampata: +2 nei primi 3 turni | nessuno |
| 1 | **Mastro Cenere** | Scorta: combatte con 6 carte | nessuno |
| 2 | **Contessa Catramina** | Laccio: ogni 2 turni che vinci di fila, attacca lei | 1 |
| 2 | **Dottor Condensa** | Abitudine: se riattacchi con la stessa statistica, hai -1 | 1 |
| 3 | **Re Mozzicone** | Valanga: +1 per ogni turno vinto di fila, fino a +3. Ruggine: le tue carte potenziate hanno -1 | 2 |
| 3 | **L'Ultima Boccata** | Ladro: vince tutti i pareggi. Soffitto basso: le tue carte valgono al massimo 4 | nessuno |

**[Proposta]** (2/1/2027) I mazzi dei nemici si regolano sulla **forza**, la somma delle statistiche delle carte: è il numero che si legge sulle stanze. I nemici normali diventano un po' più forti **a ogni
scelta del piano**, con un 10% di differenza in più o in meno tra l'uno e l'altro. Il tuo mazzo parte in media da 12.

| Piano | Normali, dalla prima alla sesta scelta | Capobranco | Boss |
|---|---|---|---|
| 1 | da 7 a 13 | 14 | Madama Brace 21, Mastro Cenere 32 con 6 carte |
| 2 | da 20 a 29 | 23 e un potere | Contessa Catramina 42, Dottor Condensa 44 |
| 3 | da 31 a 40, e un potere | 40 e due poteri | Re Mozzicone 49, L'Ultima Boccata 38 |

Prima si regolavano sui punti di rarità, troppo grossolani: due mazzi con gli stessi punti potevano valere uno il doppio dell'altro.

Cosa fanno, uno per uno, e quelli a caso: [Gli effetti dei nemici](#gli-effetti-dei-nemici).

### I catalizzatori del prototipo

Tutti **[Proposta]**, con il testo che si legge nell'app: 44, di cui 7 già nella collezione (segnati con *). **Da solo**: quanto vince chi ha solo quello, tra due mazzi a
caso (senza niente: 48%). Un trattino: non si può misurare così, perché cambia la partita e non la battaglia, o serve una carta potenziata o un nemico con un potere.
Massa critica e Stagionatura sono misurate già accese.

**Comuni**

| Nome | Effetto | Da solo |
|---|---|---|
| Mutazione | La tua Riproduzione vale +1. | 54% |
| Scintilla | Le tue carte hanno +1 nei primi 2 turni. | 55% |
| Scorza | In difesa, le tue carte Comuni hanno +1. | 50% |
| Sedimento | Dal turno 11 in poi le tue carte hanno +1. | 58% |
| Spiccioli | Ogni battaglia vinta dà 4 monete in più. | – |
| Tachicardia | In attacco, il tuo Cuore vale +1. | 52% |
| Tessera fedeltà | Dal mercante tutto costa il 25% in meno. | – |
| Vizio | In attacco, la tua Dipendenza vale +1. | 49% |
| Dose soglia * | In attacco, il tuo Cancro e i tuoi Polmoni a 1 o 2 valgono 3. | 54% |
| Inalazione * | In difesa, i tuoi Polmoni valgono +1. | 52% |
| Latenza * | Con Cancro, un punto in meno è un pareggio. | 54% |

**Non comuni**

| Nome | Effetto | Da solo |
|---|---|---|
| Brace | In difesa, le tue carte potenziate hanno +1. | – |
| Ciclo | Un turno ogni 3, le tue carte hanno +1. | 61% |
| Doppio fondo | Nel tesoro scegli tra 3 catalizzatori. | – |
| Interessi | Ogni battaglia vinta dà una moneta ogni 10 che hai, al massimo 5. | – |
| Purezza | In attacco, le tue carte Non comuni hanno +1. | 57% |
| Retrogusto | In difesa, i pareggi li vinci tu. | 54% |
| Riscatto | Dopo un turno perso, le tue carte hanno +1. | 61% |
| Setaccio | Dopo una battaglia scegli tra una carta in più. | – |
| Ultimo fiato | Con 3 carte o meno, le tue carte hanno +1. | 57% |
| Filtro * | In difesa, il Cancro di chi ti attacca vale 1 in meno. | 54% |
| Residuo * | Il primo piatto che perdi ti ridà la tua carta. | 54% |

**Rari**

| Nome | Effetto | Da solo |
|---|---|---|
| Antidoto | I -1 dei nemici non toccano le tue carte. | – |
| Concentrato | Le statistiche che hai potenziato valgono ancora +1. | – |
| Mantice | Ogni falò vale due volte. | – |
| Massa critica | Con almeno 6 catalizzatori, in attacco le tue carte hanno +1. | 71% |
| Risveglio | In difesa, i tuoi 0 valgono 2. | 56% |
| Stagionatura | Dopo 4 battaglie vinte con lui, in difesa le tue carte hanno +1. | 64% |
| Testardaggine | Se pareggi attaccando, attacchi ancora tu. | 66% |
| Miscela * | La prima volta che attacchi con una statistica, +1. | 58% |
| Reazione a catena * | Dopo 2 turni vinti di fila, le tue carte hanno +1 finché vinci. | 59% |

**Epici**

| Nome | Effetto | Da solo |
|---|---|---|
| Alchimia | Ogni carta si può potenziare due volte. | – |
| Corrosione | Dal turno 7 in poi le carte del nemico hanno -1. | 65% |
| Insegna al neon | Le tue carte neon hanno +1. | – |
| Tiratura limitata | Dopo una battaglia, al posto delle Non comuni escono Rare. | – |
| Tuttofare | Le tue carte con almeno 3 statistiche hanno +1. | 55% |
| Vita in più | Se perdi quando sei già senza vita, ti salva e si consuma: riaffronti lo stesso nemico. | – |

**Leggendari (solo dai boss)**

| Nome | Effetto | Da solo |
|---|---|---|
| Clone | In battaglia hai una copia in più della tua carta più forte. | – |
| Corazza | In difesa, le tue carte hanno +1. | 64% |
| Freno | Se il nemico vince 2 turni di fila, ha -1 finché vince. | 60% |
| Miccia corta | Le tue carte hanno +1 nei primi 3 turni. | 61% |
| Nobiltà | In attacco, le tue Epiche e Leggendarie hanno +1. | 53% |
| Pietra filosofale | In difesa, i tuoi 0 valgono 3. | 65% |
| Spegnimento | Capibranco e boss hanno un potere in meno. | – |

### Gli effetti dei nemici

Tutti **[Proposta]**, 12. Il testo è quello che legge chi gioca. **Da solo**: quanto vince il nemico che ha solo quello, tra due mazzi a caso (senza niente: 52%).

| Nome | Effetto | Chi ce l'ha | Da solo |
|---|---|---|---|
| Veleno | Dal turno 5 in poi le tue carte hanno -1. | capibranco e boss, a caso | 72% |
| Furia | In attacco, le sue carte hanno +1. | capibranco e boss, a caso | 68% |
| Corazza | In difesa, le sue carte hanno +1. | capibranco e boss, a caso | 69% |
| Freno | Se vinci 2 turni di fila, hai -1 finché vinci. | capibranco e boss, a caso | 62% |
| Vampata | Le sue carte hanno +2 nei primi 3 turni. | Madama Brace | 67% |
| Scorta | Combatte con 6 carte. | Mastro Cenere | – |
| Abitudine | Se attacchi di nuovo con la stessa statistica, hai -1. | Dottor Condensa | 65% |
| Laccio | Ogni 2 turni che vinci di fila, attacca lui. | Contessa Catramina | 64% |
| Valanga | Ha +1 per ogni turno che vince di fila, fino a +3. | Re Mozzicone | 72% |
| Ruggine | Le tue carte potenziate hanno -1. | Re Mozzicone | – |
| Soffitto basso | Le tue carte valgono al massimo 4. | L’Ultima Boccata | 58% |
| Ladro | I pareggi li vince sempre lui. | L’Ultima Boccata | 70% |

- Quelli "a caso" vanno: ai capibranco, 1 nel secondo piano e 2 nel terzo; ai nemici normali del terzo piano, 1; ai boss oltre ai loro, 1 nel secondo piano e 2 a Re Mozzicone.
  Dalla quarta ascensione ogni nemico normale ne ha uno in più, dal secondo piano. Alla quinta ogni boss ne ha uno in più, anche quello del primo piano.
- Corazza e Freno sono anche catalizzatori Leggendari del giocatore.
- Scorta e Ruggine non sono misurate da sole: la prima cambia il mazzo del nemico, la seconda chiede carte potenziate.

## I numeri

Da 3000 partite simulate per riga con le regole del prototipo (stesso codice dell'app). Giocano dei programmi, non persone, e **non dicono se è divertente**.

### La partita

| Giocatore (prima ascensione) | Supera il piano 1 | Supera il piano 2 | Finisce | Sconfitte contro un boss |
|---|---|---|---|---|
| Tutto a caso, gioca distratto | 5% | 0,1% | 0% | 28% |
| Mazzo a caso, gioca bene | 26% | 7% | 3% | 41% |
| Prende la carta più rara, gioca distratto | 20% | 7% | 3% | 50% |
| Prende la carta più rara, gioca bene | 48% | 28% | 21% | 52% |
| Sceglie bene, gioca bene | 59% | 42% | 30% | 53% |

**La curva**, per chi sceglie bene: quante volte vince ogni singola battaglia.

| | Normali, dalla prima alla sesta scelta | Capobranco | Boss |
|---|---|---|---|
| Piano 1 | 70, 84, 87, 93, 94, 97% | 84% | 57% |
| Piano 2 | 96, 94, 92, 92, 90, 91% | 84% | 61% |
| Piano 3 | 96, 98, 97, 99, 97, 99% | 89% | 56% |
| Prima del 2/1/2027 | 98-100% | 100, 87, 96% | 77, 70, 57% |

- **Il punto più duro fuori dai boss è la prima battaglia** (70%): il nemico è già al minimo permesso, e una bustina può uscire brutta. La vita fa da paracadute. Le sconfitte
  nelle battaglie normali vengono quasi tutte dalle prime due, e per questo quelle contro i boss sono scese dall'80% al 53%.
- **[Aperto]** Un rimedio provato solo nel simulatore: **partire con un catalizzatore Comune, scelto tra 3**. La prima battaglia sale all'83%, le sconfitte contro i boss al 63%, e si
  finisce il 40% delle volte: andrebbero poi induriti i boss.
- **Nel terzo piano la forza delle carte non basta più**: con una decina di catalizzatori si vince quasi sempre anche contro mazzi di Epiche e Leggendarie. Contano i poteri.
- **I boss di uno stesso piano** sono vicini: 54 e 61%, 61 e 62%, 62 e 50%. Il più duro resta L'Ultima Boccata.
- **Le ascensioni**, per chi sceglie bene: 30%, 25%, 22%, 18%, 9%. La quarta, con i poteri ai nemici normali, è quella in cui si perde di più dalle battaglie normali (43%).
- **La vita** si perde circa una volta a partita, metà delle volte contro un boss. Al falò si riprende solo una partita su cinque: chi la perde spesso perde anche la rivincita, e
  dopo il boss torna da sola.
- **Partite diverse tra loro**: due partite finite hanno in comune circa un catalizzatore su quattro.
- **Lunghezza**: 13 battaglie, 97 turni (prima 78: i nemici resistono di più). Alla fine: 12 catalizzatori e 4-5 carte potenziate su 5.
- **Catalizzatori che spostano di più** (uno regalato all'inizio, misurato con i numeri di prima): Spegnimento e Pietra filosofale (+22 punti), Testardaggine (+19),
  Corrosione (+18). Non si sentivano Alchimia, Scorza, Spiccioli e Tessera fedeltà.

**Monete**: battaglia 6, capobranco 15, tesoro 20, boss 25. Prezzi: carte 10 / 20 / 35 / 50 / 70 per rarità, catalizzatori 30 / 45 / 65 / 90. Il giocatore simulato
compra 4 cose a partita, quasi sempre catalizzatori, e ne avanza 69.

### 4 o 5 carte

Mazzi casuali, senza catalizzatori:

| | 4 carte | 5 carte | 8 carte (Sfida) |
|---|---|---|---|
| Durata tipica (mediana) | 4 turni | 9 turni | 20 turni |
| Un'Epica e quattro (tre, sette) Comuni contro tutte Comuni | 96% | 95% | 87% |

Con 4 carte almeno metà delle battaglie finisce senza che uno dei due vinca un turno; con 5 circa una su tre.

## Come si prova

- **Nell'app**: un mazzo chiamato "admin", poi il pulsante Spedizione nella tab Sfida (serve aver vinto la prima battaglia). Per aprirla a tutti: `gate: ''` in `RUN`.
- **Il simulatore**: `node tools/sim-run.mjs runs` (con `--asc=all` tutte le ascensioni), `cats` (ogni catalizzatore e potere da solo), `worth` (quanto sposta
  un catalizzatore in una partita). Usa le stesse regole e gli stessi numeri dell'app: si cambia `RUN` in `js/appsettings.js` e si rilancia.

## A che punto siamo

Aggiornato il 2/1/2027. **Il prototipo è online**, nascosto dietro il mazzo "admin". Ha tutto quello che è deciso, **tranne gli
eventi** (rimandati) e gli effetti monouso del mercante (forse in futuro).

**Prima impressione dell'utente: gli piace molto.** Dopo averlo provato ha chiesto il primo bilanciamento, fatto e online: minimo una bustina ai nemici, intelligenza migliore per
tutti, la vita che si riprende, una curva più liscia. Una partita già iniziata continua, ma i nemici già usciti restano quelli di prima.

**Scelte di Claude ancora da confermare** (piacere nell'insieme non vuol dire averle approvate una per una):
- i nomi "Spedizione" e "monete", il fucsia del pallino, i disegni di stanze e boss;
- i 37 catalizzatori nuovi, con rarità e testi;
- i 6 boss e i loro poteri, e il boss visibile dall'inizio del piano;
- i 4 debuff delle ascensioni, e "la vita persa non torna più" al posto dei 5 Comuni;
- chi perde la vita riaffronta lo stesso nemico;
- il potere ai nemici normali del terzo piano;
- monete, prezzi e forza dei nemici, che si legge già sulle stanze;
- la battaglia lasciata a metà che ricomincia con le carte nello stesso ordine.

**Cosa guardare giocando**
- È divertente scegliere le stanze, o una è sempre la scelta ovvia (per esempio tesoro e mercante prima di tutto)?
- Si perde davvero dai boss? E quando si perde, sembra colpa propria o sfortuna? Soprattutto con L'Ultima Boccata, il più duro.
- La prima battaglia adesso è troppo dura? E la difficoltà cresce senza salti da un piano all'altro?
- Al falò, riprendere la vita è una scelta o è sempre ovvia?
- Ci sono catalizzatori inutili, troppo forti o con un testo poco chiaro? Con 12 insieme si capisce cosa sta succedendo in battaglia?
- Le monete bastano, avanzano? Vale mai la pena comprare una carta?
- Quanto dura una partita vera? Le simulazioni contano i turni (97), non i minuti.
- Le 5 carte in basso si leggono bene sul telefono?

**Non ancora controllato**: su un telefono vero, e con `npm run perf` (la schermata della battaglia è stata toccata; va lanciato solo se l'utente dice di sì).

**I prossimi passi, in ordine**: riprovare con i numeri nuovi; decidere se dare un catalizzatore all'inizio; scegliere i debuff; gli eventi; animazioni ed effetti delle stanze, adesso minimi; infine togliere il blocco "admin" e portare le regole in `decisioni.md`.

**Un caso delle stanze**: quando nel mucchio restano 4 stanze e quasi tutte tranquille, in una scelta ne possono uscire due, perché altro non c'è.

**Da sapere sul codice**
- `js/run.js` le regole (puro), `js/relics.js` catalizzatori e poteri, `RUN` in `js/appsettings.js` i numeri, `js/ui/run.js` le schermate, `js/ui/runart.js` i disegni,
  `css/run.css`. La battaglia è quella della Sfida (`js/ui/fight.js`, con `cfg.run`).
- I catalizzatori della spedizione entrano nel motore con `addEffects()` (`js/catalysts.js`) e si leggono con `effectOf()`. La collezione, i mazzi e il QR usano
  `catalystOf()`, che non li conosce: non si possono comprare né portare nella Sfida. Gli agganci nuovi sono spiegati in cima a `js/catalysts.js`.
- La Sfida non è cambiata: 6000 battaglie a caso con il motore di prima e con quello di adesso sono uguali turno per turno, quindi `PROTO` resta com'è.
- In battaglia ogni carta ha un id suo (numero + 1000 × posto): due copie uguali sono due carte diverse.
- La partita sta in `game.run` (`now`), nel backup; non tocca la collezione. L'unica cosa che esce è la bustina della prima vittoria di ogni ascensione.
