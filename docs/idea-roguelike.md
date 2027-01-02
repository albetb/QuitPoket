# La modalità roguelike ("Spedizione")

Una partita a parte dalla Sfida, in cui il mazzo si costruisce giocando. **C'è un prototipo giocabile** (2/1/2027), nascosto: il pulsante
"Spedizione" compare nella tab Sfida solo a chi ha un mazzo chiamato **"admin"** (maiuscole o minuscole). Quando uscirà dal prototipo, le
regole definitive andranno in [decisioni.md](decisioni.md).

Legenda: **[Deciso]** scelto dall'utente · **[Proposta]** di Claude, non confermata · **[Aperto]** da decidere

Per riprendere il lavoro: [A che punto siamo](#a-che-punto-siamo).

## In breve

Parti con le 5 carte di una bustina e una vita. Attraversi 3 piani scegliendo una stanza alla volta, cambi le carte, raccogli
catalizzatori e batti un boss alla fine di ogni piano. Se perdi una battaglia, ricominci da capo.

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
- **[Deciso]** **Una vita sola.** Al massimo un catalizzatore può darne una in più. Scartate le 3 vite.
- **[Deciso]** È **"Vita in più"**: **Epico**, esce **una volta a partita**, salva da una sconfitta e si consuma; poi **si ribatte lo stesso nemico**.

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
- **[Deciso]** 3 piani da 8 stanze, cioè 6 scelte più falò e boss.

| Stanza | Nel mucchio | Cosa dà |
|---|---|---|
| Battaglia | 4 | 1 carta su 3, al posto di una tua, e poche monete |
| Capobranco | 1 | 1 catalizzatore su 3 e monete |
| Tesoro | 1 | 1 catalizzatore a caso e monete |
| Mercante | 1 | vende 3 carte e 3 catalizzatori |
| Falò | 1, più uno prima del boss | potenzia una carta |
| Boss | fuori dal mucchio | 1 catalizzatore **leggendario** su 3, monete e (proposta) 1 carta su 3 |

### Il falò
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
- **[Aperto]** Quali debuff: si scelgono più avanti. **[Proposta]** Nel prototipo, in quest'ordine: dal mercante tutto costa la metà in più; si parte
  con 5 Comuni; dal secondo piano tutti i nemici hanno un potere; i boss hanno un potere in più.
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
- **[Proposta]** Nessun potere nelle battaglie normali, uno al capobranco dal piano 2. I poteri si leggono prima di combattere, e **il boss del piano si vede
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
| 3 | **L'Ultima Boccata** | Ladro: vince tutti i pareggi. Soffitto basso: le tue carte valgono al massimo 4 | 1 |

I poteri a caso, gli stessi dei capibranco: Veleno (dal turno 5 le tue carte hanno -1), Furia (+1 in attacco), Corazza (+1 in difesa), Freno (se vinci
2 turni di fila hai -1 finché vinci).

### I catalizzatori del prototipo

Tutti **[Proposta]**. Fra parentesi quelli che ci sono già nella collezione.

- **Comuni**: (Inalazione), (Dose soglia), (Latenza), **Scintilla** +1 nei primi 2 turni, **Sedimento** +1 dal turno 11, **Tachicardia** Cuore +1 in attacco,
  **Vizio** Dipendenza +1 in attacco, **Mutazione** Riproduzione +1, **Scorza** Comuni +1 in difesa, **Spiccioli** 4 monete in più a battaglia,
  **Tessera fedeltà** mercante -25%.
- **Non comuni**: (Filtro), (Residuo), **Riscatto** +1 dopo un turno perso, **Ultimo fiato** +1 con 3 carte o meno, **Retrogusto** vinci i pareggi in difesa,
  **Brace** carte potenziate +1 in difesa, **Purezza** Non comuni +1 in attacco, **Ciclo** +1 un turno ogni 3, **Setaccio** una carta in più tra cui scegliere,
  **Doppio fondo** nel tesoro scegli fra 3, **Interessi** una moneta ogni 10 a ogni vittoria, al massimo 5.
- **Rari**: (Miscela), (Reazione a catena), **Testardaggine** se pareggi attaccando attacchi ancora, **Antidoto** i -1 nemici non ti toccano, **Risveglio** in difesa
  i tuoi 0 valgono 2, **Concentrato** le statistiche potenziate valgono ancora +1, **Massa critica** con 6 catalizzatori +1 in attacco, **Stagionatura** +1 in
  difesa dopo 4 battaglie vinte con lui, **Mantice** due potenziamenti a ogni falò.
- **Epici**: **Vita in più**, **Insegna al neon** carte neon +1, **Corrosione** dal turno 7 il nemico ha -1, **Tuttofare** +1 alle carte con almeno 3 statistiche,
  **Tiratura limitata** escono Rare al posto delle Non comuni, **Alchimia** ogni carta si potenzia due volte.
- **Leggendari** (solo dai boss): **Corazza** +1 in difesa, **Freno** il nemico che vince 2 turni di fila ha -1, **Miccia corta** +1 nei primi 3 turni, **Clone** in battaglia una
  copia in più della tua carta più forte, **Pietra filosofale** in difesa i tuoi 0 valgono 3, **Nobiltà** Epiche e Leggendarie +1 in attacco, **Spegnimento**
  capibranco e boss hanno un potere in meno.

## I numeri

Da 3000 partite simulate per riga con le regole del prototipo (stesso codice dell'app). Giocano dei programmi, non persone, e **non dicono se è divertente**.

### La partita

| Giocatore (prima ascensione) | Supera il piano 1 | Supera il piano 2 | Finisce | Sconfitte contro un boss |
|---|---|---|---|---|
| Tutto a caso, gioca distratto | 15% | 0,5% | 0% | 72% |
| Mazzo a caso, gioca bene | 46% | 8% | 2% | 69% |
| Prende la carta più rara, gioca distratto | 32% | 8% | 2% | 77% |
| Prende la carta più rara, gioca bene | 67% | 30% | 17% | 76% |
| Sceglie bene, gioca bene | 77% | 46% | 25% | 80% |

- **I boss sono il muro**: chi sceglie bene li batte il 76%, 70% e 56% delle volte; le battaglie normali il 98-100%, i capibranco l'87-100%. Il più duro
  è L'Ultima Boccata (43%).
- **Le ascensioni**, per chi sceglie bene: 25%, 22%, 15%, 13%, 5%. Con i debuff provati, però, dalla terza più di una sconfitta su quattro viene dalle battaglie
  normali (la partenza con 5 Comuni): da tenere d'occhio, perché la regola è che si perda dai boss.
- **Partite diverse tra loro**: due partite finite hanno in comune circa un catalizzatore su quattro.
- **Lunghezza**: 12-13 battaglie, 78 turni. Alla fine: 12 catalizzatori e 4-5 carte potenziate su 5.
- **Catalizzatori che spostano di più** (uno regalato all'inizio): Spegnimento e Pietra filosofale (+22 punti), Testardaggine (+19), Corrosione (+18).
  Non si sentono Alchimia, Scorza, Spiccioli e Tessera fedeltà.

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

Aggiornato il 2/1/2027. Nel prototipo c'è tutto quello che è deciso, **tranne gli eventi** (rimandati) e gli effetti monouso del mercante (forse in futuro).

**Scelte fatte da Claude per poterlo giocare, da confermare**: il nome "Spedizione", il fucsia del pallino, i 4 debuff, i 37 catalizzatori nuovi, i boss con i loro
poteri e disegni, monete e prezzi, il boss visibile da inizio piano, la forza dei nemici sulle stanze. Se la battaglia si lascia a metà, ricomincia con le carte
nello stesso ordine.

**Dopo averlo provato**: decidere se è divertente; gli eventi; animazioni ed effetti delle stanze (adesso sono minimi); ritarare.

**Un caso delle stanze**: quando nel mucchio restano 4 stanze e quasi tutte tranquille, in una scelta ne possono uscire due, perché altro non c'è.

**Da sapere sul codice**
- `js/run.js` le regole (puro), `js/relics.js` catalizzatori e poteri, `RUN` in `js/appsettings.js` i numeri, `js/ui/run.js` le schermate, `js/ui/runart.js` i disegni,
  `css/run.css`. La battaglia è quella della Sfida (`js/ui/fight.js`, con `cfg.run`).
- I catalizzatori della spedizione entrano nel motore con `addEffects()` (`js/catalysts.js`) e si leggono con `effectOf()`. La collezione, i mazzi e il QR usano
  `catalystOf()`, che non li conosce: non si possono comprare né portare nella Sfida. Gli agganci nuovi sono spiegati in cima a `js/catalysts.js`.
- La Sfida non è cambiata: 6000 battaglie a caso con il motore di prima e con quello di adesso sono uguali turno per turno, quindi `PROTO` resta com'è.
- In battaglia ogni carta ha un id suo (numero + 1000 × posto): due copie uguali sono due carte diverse.
- La partita sta in `game.run` (`now`), nel backup; non tocca la collezione. L'unica cosa che esce è la bustina della prima vittoria di ogni ascensione.
