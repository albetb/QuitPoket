# Modalità sfida

Documento di progetto per Claude Code. Descrive la tab **Sfida**: battaglie a carte contro il computer e, più avanti, una sfida tra due giocatori nella stessa stanza, senza server.

**Prima versione: solo battaglie contro il computer.** Il pulsante della sfida tra due giocatori c'è già, ma è disattivato con la scritta **"Prossimamente"**. Tutto quello che riguarda il QR e i due telefoni (da "Architettura scelta" in poi) è per una versione successiva.

Stato: **definita**, nessun codice scritto. Le regole sono in "Decisioni prese".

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
- **Pareggio**: le due carte vanno in un piatto al centro, sceglie di nuovo lo stesso giocatore, e chi vince il turno successivo prende anche il piatto.
- Vince chi prende tutte le carte dell'avversario.

### Decisioni prese

- **Mazzo di 10 carte**, uguale per tutti e due. I mazzi si preparano **prima della partita**, con le carte della propria collezione, e se ne possono **salvare fino a 4**.
- Le carte vinte valgono **solo per la durata della partita**: alla fine le collezioni restano invariate.
- **Fine partita**:
  - vince subito chi prende tutte le carte dell'avversario;
  - altrimenti la partita dura al massimo **50 turni**, e vince chi ha il mazzo più grande;
  - se dopo 50 turni i mazzi sono uguali, si continua e vince **chi fa il punto successivo**.
- **Nuova tab "Sfida"** per preparare i mazzi e iniziare la partita: la quarta, dopo Tracker, Pacchetti e Collezione (la barra in basso passa a 4 colonne).
- Per giocare servono **almeno 10 carte diverse**: prima la tab Sfida mostra solo un messaggio che lo spiega.
- Alla fine dei 50 turni le carte nel **piatto non contano** per nessuno: si confrontano solo i mazzi.
- **Lingue diverse**: due telefoni in lingue diverse possono sfidarsi. Il QR contiene solo numeri e ognuno vede le carte nella propria lingua.
- **Statistiche giocabili: le 5 della carta** (cancro, polmoni, cuore, riproduzione, dipendenza), senza il totale. Scegliere una statistica che ha quasi sempre zero è una scommessa: i pareggi finiscono nel piatto.
- **Mazzo libero**: 10 carte diverse della propria collezione, senza limiti di rarità.
- **Mazzi mescolati** a inizio partita con il seme comune dei due telefoni: nessuno sa quale carta esce.
- **Nessuna ricompensa nella sfida tra due giocatori**: è solo per divertimento (niente polvere né pacchetti, così non si può giocare contro se stessi con due telefoni per accumularli). I premi ci sono solo contro il computer (vedi sotto).
- La sfida tra due giocatori, quando arriverà, sarà **bloccata finché non si vince la prima battaglia contro il computer**. Nella prima versione è solo "Prossimamente".

## Battaglie contro il computer

Stesse regole della sfida tra due giocatori (mazzo di 10, 50 turni, piatto), ma l'avversario è l'app, sullo stesso telefono. Non serve il QR.

### Le 10 battaglie

- **10 battaglie di difficoltà crescente**, da giocare in ordine: la successiva si sblocca vincendo la precedente. Una battaglia persa si può rigiocare subito, quante volte si vuole.
- **Premio: 1 pacchetto** la prima volta che si vince ognuna (10 pacchetti in tutto).
- Le battaglie già vinte (dalla 1 alla 9) **restano giocabili**, ma senza premio.
- **L'ultima battaglia si può rivincere ogni giorno**: dopo averla vinta la prima volta, vincerla di nuovo dà **1 pacchetto al giorno al massimo**. Il giorno si azzera a mezzanotte (ora locale, come il resto dell'app). Le vittorie successive nello stesso giorno non danno niente.
- I pacchetti premio sono **pacchetti extra** (`game.extra`, come quelli della domenica e delle feste): fuori dal limite di 4, non fermano il timer.

### Nella lista delle battaglie

- Accanto al pulsante di ogni battaglia che **deve ancora dare il premio** c'è il simbolo di un **pacchetto** (lo stesso disegno dei pacchetti dell'app, in piccolo).
- Le battaglie già vinte non hanno il simbolo; quelle ancora bloccate hanno un lucchetto.
- **Ultima battaglia, premio del giorno già preso**: al posto del pacchetto colorato c'è un **pacchetto grigio** con un **timer circolare** (tipo spinner, come quello dei pacchetti in arrivo) e sopra le **ore che mancano a mezzanotte**, arrotondate per eccesso (es. "5h"; nell'ultima ora "1h"). A mezzanotte torna il pacchetto colorato.

### Mazzi dei nemici

- **Mazzi fissi, scritti a mano da noi** (in un file di dati, non generati), uno per battaglia, di difficoltà crescente. La prima ha solo carte deboli, così si vince con le carte dei pacchetti di benvenuto.
- **Battaglia finale: tre mazzi** di potenza più o meno uguale. Ognuno ha **3 Leggendarie, 5 Epiche e 2 Rare**: deve essere difficile da battere.
- Ogni giorno la battaglia finale usa **uno dei tre mazzi, scelto a caso ma fisso per tutta la giornata**: la scelta dipende dalla data (per esempio un hash del giorno), così ricaricare l'app o perdere e rigiocare non cambia il mazzo.
- Le Leggendarie sono 5 in tutto: i tre mazzi finali ne condividono alcune, ed è normale (il computer non le "possiede").
- Un test controlla che ogni mazzo abbia 10 carte diverse ed esistenti, e che i tre mazzi finali rispettino 3/5/2.

### Difficoltà

Proposta, da tarare provando. Oltre al mazzo, cresce la **strategia del computer** quando attacca:
  - livelli bassi: sceglie a caso tra le sue statistiche maggiori di 0;
  - livelli medi: sceglie la statistica più alta della sua carta;
  - livelli alti: sceglie la statistica più forte rispetto alle altre carte (per esempio Cuore 3 è forte, perché quasi tutte le carte hanno Cuore 0).
- Il computer non bara: non guarda la carta del giocatore.
- Ogni battaglia ha un nome e un avversario riconoscibile (da definire), per dare il senso di un percorso.

### Il turno contro il computer

- Quando attacca il giocatore: come in attacco nella sfida (barre delle statistiche maggiori di 0).
- Quando attacca il computer: la sua scelta compare da sola (la barra scelta entra con la stessa animazione), poi il confronto. Il giocatore non deve toccare niente, solo "Avanti".
- Niente "Cambia statistica" né codice di controllo: non servono, c'è un solo telefono.

## Primo ingresso e spiegazioni

Come per la tab Pacchetti, ogni spiegazione compare **una volta sola** (si segna nello stato che è stata vista).

1. **Prima apertura della tab Sfida**: un pop-up spiega che per giocare serve un mazzo di 10 carte della propria collezione, e porta a crearne uno. (Se non si hanno ancora 10 carte diverse, la tab mostra solo il messaggio su quante ne mancano.)
2. **Prima apertura dell'editor del mazzo**: una breve spiegazione: stai scegliendo 10 carte, che porti in battaglia; le carte che vinci valgono solo durante la partita e restano sempre tue; puoi salvare fino a 4 mazzi.
3. **Prima battaglia contro il computer**: un **tutorial** guidato, passo per passo, sul primo turno o i primi turni:
   - questa è la tua carta, quella dell'avversario è coperta;
   - scegli una statistica: vince il valore più alto;
   - chi vince prende tutte e due le carte e sceglie al turno dopo;
   - pareggio: le carte vanno nel piatto, le prende chi vince il turno successivo;
   - vince chi prende tutte le carte, o chi ne ha di più dopo 50 turni.
4. **Sfida tra due giocatori**: nella prima versione il pulsante si vede ma è disattivato, con la scritta **"Prossimamente"**. Quando arriverà, resterà bloccata finché non si vince la prima battaglia, con un lucchetto e la scritta "Vinci la prima battaglia per sbloccarla" (o simile).

## Fine partita

- **Schermata di vittoria** curata, nello stile dell'apertura dei pacchetti: titolo, mazzo finale, numero di turni, e il **premio** (il pacchetto, con un pulsante che porta alla tab Pacchetti per aprirlo).
- Se il premio non c'è (battaglia già vinta, premio del giorno già preso, sfida tra due giocatori), la schermata lo dice senza enfasi.
- **Schermata di sconfitta** che non fa sentire in colpa: incoraggia a riprovare, con "Rigioca" e "Cambia mazzo".
- Pareggio impossibile: dopo 50 turni con i mazzi uguali si continua fino al punto successivo.

## Vincoli

- **Nessun server** e nessun backend.
- **Niente da installare**: deve funzionare nel browser del telefono, come pagina statica (per esempio su GitHub Pages).
- Deve funzionare anche senza internet durante la partita.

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
| Nonce | numero casuale del giocatore, usato per decidere i ruoli A e B |
| Seme | seme casuale, se il gioco usa casualità (vedi sotto) |

Mettere le statistiche nel QR, invece di un hash della versione del catalogo, ha due vantaggi:

- i due telefoni calcolano sempre con gli stessi numeri, anche se uno dei due non ha ancora l'ultima versione dell'app;
- una modifica ai testi o alle note delle carte (come la nota della Cumarina) non blocca le partite.

### Ruoli

- Giocatore **A** = chi ha il nonce più basso, giocatore **B** = l'altro. In caso di nonce uguali si rigenera.
- Chi sceglie la statistica: A al primo turno, poi chi ha vinto il turno precedente; in caso di pareggio sceglie di nuovo lo stesso giocatore.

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
3. Sotto il risultato: il codice di controllo (3 simboli), il pulsante **"Cambia statistica"** e il pulsante **"Avanti"**.

### Correggere un errore

- Finché non si preme "Avanti", **tutti e due** possono premere "Cambia statistica": il turno si ricalcola con la nuova scelta.
  - Serve soprattutto alla difesa (tocco sbagliato), ma anche l'attacco può sbagliare.
- Se ci si accorge tardi che i codici non coincidono, resta "Annulla ultimo turno" (vedi sotto).
- Ognuno preme "Avanti" quando vuole: i due telefoni non devono essere allo stesso passo, basta che le mosse siano uguali.

### Grafica

- Deve essere curata: animazioni brevi e fluide, nello stile delle animazioni già presenti (apertura dei pacchetti, carica della Leggendaria).
- Come nella tab Pacchetti, la schermata di partita **non deve scorrere**: altezze in `dvh`, la carta si adatta allo spazio.

## Requisiti di determinismo

Tutti e due i telefoni devono eseguire **la stessa logica sugli stessi dati**. Quindi:

- **Niente `Math.random()` nella logica di gioco.** Se serve casualità (per esempio per mescolare i mazzi a inizio partita), si usa un generatore pseudo-casuale con seme condiviso, combinando i semi dei due giocatori dal QR (per esempio con XOR) e usando un PRNG semplice come mulberry32 o xorshift.
- Le carte vinte vanno in fondo al mazzo del vincitore con una regola fissa: prima la carta del vincitore, poi quella dello sconfitto, poi il piatto.
- La logica di gioco deve essere una **funzione pura**: `nuovoStato = applicaTurno(stato, statisticaScelta)`, come gli altri motori dell'app (`packs.js`, `weekly.js`, `holidays.js`). Così è facile da testare in Node e garantisce la sincronizzazione.

## Codice di controllo e annullamento

- A ogni turno si calcola un hash corto dello stato (mazzi, piatto, turno, chi sceglie) e lo si mostra come **3 simboli o emoji**, uguali sui due telefoni se sono sincronizzati.
- Se i simboli non coincidono, qualcuno ha toccato la statistica sbagliata: un pulsante **"Annulla ultimo turno"** ripristina lo stato precedente. Basta conservare la lista delle mosse e ricalcolare da capo.
- Suggerimento: mostrare la storia delle mosse (turno, statistica, vincitore), così è facile capire dove ci si è separati.

## Note tecniche

- **Generare il QR:** una libreria leggera in JavaScript, per esempio `qrcode-generator`.
- **Leggere il QR:** fotocamera con `getUserMedia` più una libreria come `jsQR`. L'API `BarcodeDetector` non è supportata su iOS Safari, quindi non basta da sola.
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

**Prima versione: fino al punto 3.** Dopo:

4. Sfida tra due giocatori: schermata di attacco e difesa, "Cambia statistica", codice di controllo e annullamento.
5. Generazione e lettura del QR, con controllo della versione del protocollo.
