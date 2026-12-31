# Catalizzatori: studio e proposta (N3)

**Rivisto il 31/12/2026: 15 catalizzatori.** Apnea è passata in riserva: entra se un altro effetto non convince; dove compare qui sotto, i numeri sono di quando c'era. **Valori rifatti lo stesso giorno** con le statistiche di R11 e i mazzi nuovi: Inalazione, Combustione, Bioaccumulo, Dose soglia, Reazione a catena e Miscela erano saliti al 61-69% e sono stati indeboliti. Niente effetti basati sulla rarità, e più **regole che valgono per tutti e due**. Dove è scritto, i numeri sono ancora del primo set.

Studio del 31/12/2026. **Nell'app dal 31/12/2026, accesi con l'azzeramento della collezione** (R5).
Schermate proposte: `anteprime/N3-catalizzatori.png`.

**In breve:** 15 catalizzatori: 9 **effetti** (solo per te, da soli portano le vittorie dal 50% al 54-60%) e 6 **regole** (valgono per tutti e due: non danno vittorie da sole, premiano chi ci costruisce il mazzo).

## Deciso il 31/12

1. **Uno 0 resta 0.** Un effetto non alza mai una statistica a 0. Senza questa regola molti effetti arrivano al 63-80%, perché quasi tutti hanno 0 in Cuore, Riproduzione e Dipendenza. In più tra due telefoni non cambia quali statistiche si possono giocare.
2. **Niente effetti basati sulla rarità** (né "le tue Comuni", né "le Leggendarie avversarie"): solo sulla statistica chiave della carta (la più alta) o su tutte le carte. Chi ha già 5 non sale oltre.
3. **Ogni mazzo ha i suoi catalizzatori**, salvati con il mazzo: ogni mazzo può avere una strategia diversa.
4. **Contro il computer** anche gli avversari hanno effetti: battaglie 1-4 nessuno, 5-6 uno, 7-8 due, 9 e boss tre (deciso il 31/12), scelti perché aiutino la strategia di quel bot. Altrimenti chi ne usa tre trova le battaglie troppo facili. **Scelti e simulati con R6** (sotto, "Catalizzatori degli avversari").
5. **Almeno 15 catalizzatori** in questo set.
6. **Nessun limite di regole per mazzo:** tutti e tre i posti possono essere regole. Una regola scelta da tutti e due vale una volta sola.
7. **Assuefazione conta gli attacchi di fila**, ognuno i propri: dopo 2 con la stessa statistica quella è bloccata, e si sblocca attaccando con un'altra. (Prima contava tutta la partita; le prove qui sotto sono state fatte con quella regola.)
8. **Tra due telefoni, se uno dei due non ha effetti si gioca senza per tutti e due.** Altrimenti chi non ne ha perde circa 7 volte su 10. Se li hanno tutti e due, ognuno vede quelli dell'altro prima di iniziare.

## Nel codice (parte 1, 31/12/2026)

- **L'interruttore** è `CATALYSTS_ON` in `js/appsettings.js`, con i prezzi, i 3 posti e i numeri da tarare (`CATALYST_NUM`). Acceso dal 31/12/2026 con l'azzeramento (R5). Le funzioni che lo guardano lo ricevono come ultimo parametro, così i test provano tutti e due i casi.
- **`js/catalysts.js`** (puro): i 15, ognuno con un nome fisso (quello dei salvataggi), un numero fisso (quello del QR) e quello che fa. Nomi e testi nei locales (`catalyst.<id>`, `catalyst.<id>.text`).
- **`js/hand.js`**: `newHand` riceve i catalizzatori dei due lati. Quello che ricordano (`h.mem`: turni vinti di fila, attacchi per statistica, Residuo usato) sta nella partita. Senza catalizzatori la partita è identica a prima.
- **Dati** (`js/duel.js`): `duel.cats` sono quelli comprati, `duel.deckCats` quelli di ogni mazzo. Nascono al primo uso, `GAME_VERSION` non cambia. "Annulla" nell'editor non deve fare niente: il mazzo cambia solo con `saveDeck`, l'acquisto subito.
- **Avversari**: campo `cats` in `js/enemies.js`, da leggere con `catalystsOf()`.
- **Due telefoni** (`js/pvp.js`): 3 byte nel QR e `PROTO` 13 (12 prima che Assuefazione contasse gli attacchi di fila), solo con l'interruttore acceso; spento, il QR è quello di prima (11, con i 24 punti). **Se si cambia un effetto o un numero, `PROTO` va alzato ancora.**
- **Controllo**: i test giocano 3.000 partite con carte e catalizzatori a caso in `js/hand.js` e nel simulatore, e ogni turno deve essere uguale; `node tools/sim-catalysts.mjs check` ne gioca 20.000.
- Uno 0 stampato resta 0, ma Filtro può portare a 0 un Cancro 1: la carta può attaccare lo stesso.

## Le schermate

- **Nella Sfida** non c'è una sezione a parte: ogni mazzo mostra i suoi tre posti, con i simboli dei catalizzatori scelti.
- **Nell'editor del mazzo**, sotto il nome, ci sono i tre posti, con il simbolo a sinistra e il nome a destra. Toccandone uno si apre la lista.
- **La lista** ha i 15 uno per riga, prima quelli comprati e poi gli altri, ogni gruppo dal meno caro al più caro (uno appena comprato sale alla prossima apertura, così non scappa da sotto il dito): simbolo, nome, cosa fa (su due righe: se non ci sta, la scritta si stringe) e un pulsante solo: prezzo, "Usa" o "Togli". Quelli nel mazzo hanno il bordo d'accento, quelli da comprare il simbolo grigio. Così si leggono tutti gli effetti insieme (dal 31/12/2026; prima erano in file da 3 con un riquadro in basso per quello scelto). Non si dice quali sono effetti e quali regole. Scorre solo la lista. Si chiude con la X in alto, a destra della polvere, o trascinandola giù.
- **L'acquisto chiede conferma** (cosa fa, Hai, Costa, Ti resta), come quando si crea una carta.
- **Un catalizzatore si compra una volta** e si può usare in più mazzi insieme.
- **Ogni espansione ha i suoi catalizzatori**, che si comprano solo con la polvere di quell'espansione (`dustIn`, `addDust` in `js/cards.js`). In questa lista il numero in alto è la polvere della prima collezione.
- "Annulla" nell'editor annulla anche il cambio dei catalizzatori, ma non gli acquisti.
- Con tre già scelti, "Usa" resta spento finché non se ne toglie uno (senza scritta sotto: tolta il 31/12/2026).
- **Nella Collezione**, sotto i filtri e sopra le carte (lo stesso ordine dell'editor del mazzo), un pulsante obliquo, con la forma dei riquadri delle statistiche in battaglia, dice quanti ne hai ("4 / 15"). Si riempie del colore d'accento in proporzione alla polvere spesa sul prezzo di tutti quelli della collezione (`catalystShare()` in `js/duel.js`): tutto pieno quando li hai tutti. Apre la stessa lista, solo per comprare: non c'è un mazzo, quindi al posto di "Usa" e "Togli" quelli già presi hanno una spunta e "Comprato". In prova dal 31/12/2026.
- **In battaglia** il simbolo sotto il nome si accende quando il catalizzatore agisce. Restano accesi per tutto il tempo in cui valgono (`lasting()` in `js/hand.js`) Combustione (primi 5 turni), Bioaccumulo (ultimi 5 e spareggio), Reazione a catena (finché vinci) e Assuefazione (finché vieta una statistica a chi attacca). Gli altri dipendono dalla carta, dalla statistica o da chi attacca, e si accendono solo nel turno in cui cambiano qualcosa.
- **Prima di una battaglia** e dopo aver letto il QR si leggono quelli dell'avversario, con parole sue ("Le sue carte hanno +1…", `cats.foe.*`: se cambia un effetto vanno cambiati anche questi).
- **In battaglia** i simboli stanno sotto i due nomi; toccandoli si apre un fumetto che li spiega. Un valore cambiato si vede già finale, con una freccia su o giù ("4 +1" si leggerebbe 5); nella pila è un bollino sulla statistica. La carta non cambia mai. Le statistiche vietate da Assuefazione sono sbarrate. A fine turno i simboli che hanno agito pulsano e i loro nomi stanno sopra "Tocca per continuare".
- Simboli e pezzi comuni in `js/ui/catalysts.js`. Immagini: `anteprime/N3-schermate.png`, `anteprime/N3-battaglia.png`.

## Le 6 regole (valgono per tutti e due)

| Nome (it / en / es) | Testo nell'app | Prezzo | Da capire |
|---|---|---|---|
| **Emivita** / Half-life / Semivida | La partita dura 12 turni. | 100 | facile |
| **Equilibrio** / Equilibrium / Equilibrio | Le parità le vince chi difende. | 150 | facile |
| **Respiro** / Breath / Respiro | Si attacca un turno a testa. | 100 | facile |
| **Saturazione** / Saturation / Saturación | Il Cancro vale al massimo 4. | 150 | facile |
| **Assuefazione** / Tolerance / Tolerancia | Non si attacca con la stessa statistica più di 2 volte di fila. | 200 | media |
| **Ormesi** / Hormesis / Hormesis | Un 1 batte un 5. | 150 | media |

**Servono, se valgono anche per l'altro?** Sì, ma in modo diverso dagli effetti. Tra due mazzi uguali si resta al 50%. Il vantaggio nasce dal mazzo: tu la conosci e ci costruisci sopra, l'altro la subisce.

Quanto vincono 16 mazzi normali contro mazzi che insistono su una cosa sola (giocatori che ragionano, errore ±3):

| Contro un mazzo | Senza regole | Equilibrio | Respiro | Assuefazione | Ormesi |
|---|---|---|---|---|---|
| tutto Dipendenza | 60% | 61% | 61% | 60% | 52% |
| tutto Cancro | 65% | 69% | **76%** | 70% | 70% |
| tutto Polmoni | 52% | 45% | 57% | 51% | 39% |
| tutto Cuore e Riproduzione | 81% | 78% | **55%** | **61%** | **54%** |
| pieno di 5 | 44% | 44% | **51%** | 47% | 50% |
| con i totali più alti | 41% | 43% | 43% | 43% | 36% |

- **Aprono mazzi nuovi** (l'effetto più forte): un mazzo tutto Cuore e Riproduzione oggi vince il 19%; con Respiro, Assuefazione o Ormesi arriva al 39-46%.
- **Sono un rimedio, ma piccolo:** contro il mazzo pieno di 5, il più forte tra quelli "antipatici" insieme ai totali alti, Respiro porta dal 44% al 51%. Contro il mazzo tutto Cancro si guadagna fino a 11 punti.
- **Il mazzo tutto Dipendenza non è un problema** tra chi ragiona. Lo è per chi gioca di fretta: contro il giocatore veloce i mazzi normali vincono solo il 42%, e con Assuefazione il 65%.
- **Assuefazione è quella che premia di più chi si prepara** (giocatore veloce): il miglior mazzo di sempre scende dal 65% al 53%, uno fatto apposta arriva al 69%.
- **Equilibrio** toglie i pareggi e quindi i piatti: serve soprattutto contro chi usa Residuo o Apnea. Se li hai tu, non metterla.
- **Saturazione** quasi annulla Ormesi sul Cancro (i 5 diventano 4). Tra chi ragiona da sola sposta poco: conta nelle combinazioni, per esempio con Dose soglia.
- **Emivita** anticipa Bioaccumulo (gli ultimi 5 turni diventano 8-12) e rende più importante Combustione.
- **Insieme:** provate tutte le coppie, tutte le terne di regole e anche tutte e sei: la partita resta normale (durata, pareggi, statistiche giocate).

**Regole provate e lasciate fuori** (spostano poco, o aiutano i mazzi già forti): 4 carte in mano; 2 carte in mano; partita da 30 turni; niente Cancro nei primi 6 turni; Polmoni +1 per tutti; ogni 4 turni vince il più basso (difficile da seguire).

## I 9 effetti (solo per te)

Vittorie: un solo effetto contro nessun effetto, con due giocatori che ragionano e mazzi da 24 punti (31/12, errore ±1,5). Senza effetti: 50%.

| Nome (it / en / es) | Testo nell'app | Vittorie | Prezzo | Da capire |
|---|---|---|---|---|
| **Inalazione** / Inhalation / Inhalación | In difesa, i tuoi Polmoni valgono +1. | 55% | 50 | facile |
| **Combustione** / Combustion / Combustión | Le tue carte hanno +1 nei primi 5 turni. | 57% | 50 | facile |
| **Bioaccumulo** / Bioaccumulation / Bioacumulación | Le tue carte hanno +1 negli ultimi 5 turni. | 59% | 100 | facile |
| **Filtro** / Filter / Filtro | In difesa, il Cancro di chi ti attacca vale 1 in meno. | 57% | 150 | facile |
| **Dose soglia** / Threshold dose / Dosis umbral | In attacco, il tuo Cancro e i tuoi Polmoni a 1 o 2 valgono 3. | 53% | 100 | facile |
| **Reazione a catena** / Chain reaction / Reacción en cadena | Dopo 2 turni vinti di fila, le tue carte hanno +1 finché vinci. | 56% | 150 | media |
| **Latenza** / Latency / Latencia | Con Cancro, un punto in meno è un pareggio. | 56% | 150 | media |
| **Miscela** / Blend / Mezcla | La prima volta che attacchi con una statistica, +1. | 58% | 200 | media |
| **Residuo** / Residue / Residuo | Il primo piatto che perdi ti ridà la tua carta. | 59% | 200 | media |

Totale con le 6 regole: **2.000** polvere (1.150 gli effetti, 850 le regole; prima 2.250: scontati di 50 Inalazione, Dose soglia, Respiro, Reazione a catena e Ormesi, per averli prima). Nessuno costa più di 200 (deciso il 31/12). Il primo quasi regalato, i più complicati costano di più. Il prezzo segue la difficoltà, non la forza.

**Valori esatti**
- "+1" vale per tutte le statistiche sopra 0, in attacco e in difesa. Mai oltre 5, mai sotto 0.
- Ordine: prima Dose soglia, poi i più, poi i meno dell'avversario, infine il limite 0-5.
- Combustione vale nei turni 1-5: vincendoli tutti e 5 la partita non è ancora finita, all'altro restano 3 carte. Con 6 turni 59%, con 4 circa un punto meno di 5.
- Bioaccumulo vale negli ultimi 5 turni (16-20; con Emivita 8-12) e nello spareggio.
- Inalazione tocca solo la statistica Polmoni, su tutte le tue carte, quando difendi.
- Dose soglia vale solo quando attacchi.
- Assuefazione: ognuno conta i propri attacchi di fila (quelli dell'altro in mezzo non contano); attaccare con un'altra statistica sblocca quella vietata. Se nessuna carta in mano ha una statistica permessa, per quel turno la regola non vale.
- Ormesi: solo 1 contro 5, con i valori già cambiati dagli effetti.
- Respiro: dopo ogni turno attacca l'altro, anche se hai vinto.
- Residuo: torna in fondo al mazzo la tua carta del primo pareggio di quel piatto. Una volta per partita.
- Reazione a catena: serve aver vinto gli ultimi 2 turni o più, in attacco o in difesa. Un pareggio o una sconfitta azzera il conto.
- Equilibrio fa vincere a chi difende anche i pareggi creati da Apnea e Latenza.
- Saturazione si applica per ultima, dopo tutti i +1.
- Emivita: dopo 12 turni vince chi ha più carte; a pari carte decide il turno vinto dopo, come oggi.
- Miscela: vale una volta per ognuna delle 5 statistiche, solo in attacco, anche al primo attacco della partita.

**Il set non è bilanciato tra le statistiche:** Inalazione solo Polmoni, Filtro solo Cancro, Apnea solo Polmoni, Latenza solo Cancro, Dose soglia entrambi. Nessuno usa rarità, famiglie o forma della carta.

**Divisi:** la vecchia Apnea è diventata Apnea (Polmoni) e Latenza (Cancro). Dose soglia resta unita: i soli Polmoni non danno niente (50,8%).

**Tolti:** Antidoto (Leggendarie) e Reagente (Comuni e Non comuni), perché basati sulla rarità; il vecchio Equilibrio, che lascia il nome alla regola; Inerzia, che con Respiro non ha senso.

**In riserva:** Apnea / Apnea / Apnea, "Con Polmoni, un punto in meno è un pareggio" (53,5%, prezzo 150), la prima a entrare. Fusa con Latenza è troppo forte: con i mazzi nuovi 69,8%, solo in difesa 63,5%, solo in attacco 58,4%. Inerzia, "Dopo il primo pareggio attacchi tu" (54,5%). Vecchio Equilibrio, "In difesa vinci le parità di Cancro" (56,0%). "Dopo un turno perso, la tua prossima carta ha +1" (54,9%): non insieme a Reazione a catena, o il +1 ci sarebbe quasi sempre. "Le carte non Cancro difendono con +1" (55,4%). Raddoppio / Doubling / Duplicación, "Il tuo Cancro a 1 o 2 vale il doppio" (55,1%): è l'effetto mai provato della lista, funziona ma somiglia troppo a Dose soglia.

## Combinazioni

**Set finale (31/12, statistiche di R11, mazzi da 24 punti):** le 84 terne dei 9 effetti contro nessun effetto,
giocatore veloce, errore ±1,1. In media 70%; 13 oltre il 75%, nessuna oltre l'80%. Le più forti: Inalazione +
Bioaccumulo + Residuo 79%, Filtro + Bioaccumulo + Residuo 78,5%, Combustione + Bioaccumulo + Residuo 78%. **Residuo resta in quasi tutte le prime**: se provando è troppo, il correttivo è qui sotto. Le tabelle che
seguono sono dei valori vecchi.

**Tabelle del primo set**, prima di togliere Antidoto, Reagente, Inerzia e il vecchio Equilibrio: servono come ordine di grandezza.

**Set nuovo**: tutte le 560 terne, regole comprese, contro nessun effetto (giocatore veloce, errore ±2). In media 60%; 38 oltre il 70%, 2 appena oltre il 75%, nessuna oltre l'80%. **Non ancora rifatte con giocatori che ragionano.**

| Terna | Vittorie | Sommando i tre |
|---|---|---|
| Apnea + Filtro + Residuo | 75,3% | 77,0% |
| Miscela + Residuo + Respiro | 74,4% | 69,9% |
| Dose soglia + Reazione a catena + Miscela | 73,4% | 65,2% |
| Combustione + Miscela + Respiro | 67,1% | 62,0% |
| Dose soglia + Miscela + Saturazione | 65,9% | 60,4% |
| Miscela + Respiro + Assuefazione | 61,9% | 56,7% |

- **Le regole creano combinazioni vere:** quelle in cui la terna vale più dei tre pezzi sommati. Miscela con Assuefazione è la più naturale: cambiare statistica conviene a te e diventa un obbligo per tutti.
- **Terne che si pestano i piedi** (sotto il 50%): Filtro + Assuefazione + Ormesi, Latenza + Equilibrio + Respiro.
- **Residuo è in quasi tutte le prime venti:** resta il primo da correggere (sotto, "Correttivi").
- Nella tabella qui sotto i nomi Apnea, Inalazione ed Equilibrio sono quelli di prima.


| Terna | Contro nessun effetto | Contro altre terne |
|---|---|---|
| Reazione a catena + Residuo + Reagente | **73,2%** | 56,5% |
| Inalazione + Filtro + Residuo | 71,4% | 51,2% |
| Inalazione + Equilibrio + Residuo | 70,1% | 54,0% |
| Inalazione + Combustione + Residuo | 69,2% | 53,1% |
| Combustione + Reazione a catena + Reagente | 68,6% | 54,0% |
| Apnea + Inerzia + Residuo | 66,7% | 49,6% |
| Inalazione + Dose soglia + Apnea | 65,5% | 48,0% |
| Equilibrio + Filtro + Bioaccumulo | 64,1% | 46,4% |

- **Pareggi:** Apnea + Inerzia + Residuo. Apnea crea i pareggi, gli altri due li sfruttano.
- **Sacrificio:** Reagente + Residuo + Reazione a catena. Perdi una Comune, rispondi con +2, poi con +1. È la più forte.
- **Polmoni:** Inalazione + Dose soglia + Apnea.
- **Muro contro il Cancro:** Filtro + Equilibrio. Bello da capire ma i due effetti si pestano i piedi: è tra le più deboli.

**Attenzione a Residuo.** È in quasi tutte le terne più forti. Con il giocatore veloce, che gioca peggio, 23 terne su 220 passano il 75% e la prima (Inalazione + Equilibrio + Residuo) arriva all'80%.

**Correttivi**
- **Già applicato:** Dose soglia valeva per tutte le statistiche (60,2%) ed era in 8 delle 9 terne sopra il 75% nella prima passata. Ora vale solo per Cancro e Polmoni.
- **Pronto, se provando Residuo è troppo forte:** ti ridà la carta solo se è Rara o meno. Da solo scende dal 57,7% al 54%, la terna più forte dal 73,2% al 69,3% (e dal 56,5% al 51,2% contro le altre).
- **Pronto per Reagente:** +1 invece di +2 (circa 53%).
- **Scartato:** "i bonus non si sommano, conta il più alto". Toglie mezzo punto in media, quindi non serve.

## Catalizzatori degli avversari (scelti il 31/12 con R6)

Stanno in `js/enemies.js` (`cats`), e uguali in `BATTLE_FX` in `tools/sim-catalysts.mjs` (un test
controlla). Quanti: battaglie 1-4 nessuno, 5-6
uno, 7-8 due, 9 e boss tre. Ognuno è scelto perché **aiuti la strategia di quel bot** e il suo mazzo (i mazzi nuovi
sono in [modalita-sfida.md](modalita-sfida.md#i-10-nemici)), e perché si capisca dal nome del nemico.

| # | Avversario | Catalizzatori | Perché proprio quelli |
|---|---|---|---|
| 1-4 | Griglia, Catrame, Profumieri, Aldeidi | nessuno | si impara a giocare |
| 5 | La Famiglia N | **Filtro** | tutte le sue carte sono Cancro e attacca con il valore più alto: in difesa il tuo Cancro vale 1 in meno |
| 6 | Il Gruppo 1 | **Latenza** | cancerogeni certi: con il Cancro un punto in meno è un pareggio, e il suo mazzo è quasi tutto Cancro 4 |
| 7 | La Fabbrica | **Dose soglia + Inalazione** | vapori di solventi: li respiri, e i suoi tanti Polmoni 1-2 diventano 3 quando attacca |
| 8 | I Metalli Pesanti | **Bioaccumulo + Filtro** | i metalli si accumulano nella pianta: +1 negli ultimi 5 turni, e la pianta filtra il tuo Cancro |
| 9 | La Nube | **Inalazione + Dose soglia + Latenza** | il fumo nei polmoni: difende con +1, i suoi 1-2 valgono 3, e il danno arriva dopo |
| B | Don Ciminiera | **Combustione + Inalazione + Filtro** | brucia dalla prima boccata (+1 nei primi 5 turni), ti respira dentro e ha il suo filtro |
| B | Baronessa Nicotina | **Assuefazione + Latenza + Dose soglia** | assuefazione, latenza e dose soglia: il suo mazzo gioca cinque statistiche diverse, il tuo una sola, e la regola vale per tutti e due |
| B | Lord Posacenere | **Filtro + Dose soglia + Latenza** | la cenere filtra, ne basta poca e il danno arriva dopo |
| B | Conte di Montecicco | **Bioaccumulo + Ormesi + Dose soglia** | il veleno lento: si accumula, un 1 batte un 5 (la vendetta a piccole dosi) e una dose minima basta |

**Quanto spostano** (vittorie del giocatore, mazzi da 24 punti; "tutti e due" = anche lui ne ha tre: Bioaccumulo + Filtro
+ Residuo). "3 mazzi" sono quelli di `tools/sim-hand.mjs`, "16 mazzi" quelli di `DECKS`, tutti e due con il giocatore
veloce (±1); "ragiona" sono i 16 mazzi con i giocatori che ragionano (±4).

| # | Avversario | 3 mazzi: niente | 3 mazzi: solo lui | 3 mazzi: tutti e due | 16 mazzi: niente | 16 mazzi: tutti e due | Ragiona: tutti e due |
|---|---|---|---|---|---|---|---|
| 5 | Famiglia N | 66,7 | 66,7 | 80,5 | 99,0 | 100 | |
| 6 | Gruppo 1 | 65,9 | 65,1 | 71,6 | 99,5 | 99,7 | |
| 7 | Fabbrica | 52,1 | 43,1 | 62,7 | 77,2 | 82,8 | 90,8 |
| 8 | Metalli | 44,9 | 33,1 | 65,9 | 67,8 | 78,2 | 73,0 |
| 9 | Nube | 41,5 | 32,3 | 54,1 | 60,2 | 69,3 | 77,0 |
| B | Ciminiera | 12,2 | 4,9 | 24,5 | 51,0 | 49,6 | 48,0 |
| B | Nicotina | 16,9 | 20,8 | 46,9 | 46,7 | 64,6 | 57,4 |
| B | Posacenere | 18,8 | 18,8 | 46,7 | 48,7 | 66,8 | 51,6 |
| B | Conte | 16,4 | 5,6 | 16,9 | 51,7 | 52,8 | 55,9 |

- **La difficoltà sale fino ai boss** in tutte le colonne, con Metalli e Nube quasi pari per chi ragiona.
- **Scartata per la Nube, Respiro**: le toglie i turni di fila e la rende più facile (61% invece di 42%).
- **Un giocatore con Latenza batte quasi sempre la Famiglia N e il Gruppo 1**, che attaccano quasi solo con il Cancro:
  è il modo giusto di usarla.

## Tra due telefoni

I giocatori continuano a dire solo forma e statistica: **i conti li fanno i telefoni**, uguali, dalle stesse mosse. A voce non c'è niente da calcolare. Lo schermo deve però mostrare il valore già cambiato (il valore finale con una freccia).

Cosa va cambiato rispetto a oggi (tutto fatto nella parte 1, tranne le schermate):
- **Regole:** quelle dei due mazzi vanno mostrate prima di iniziare e restare visibili durante la partita, perché cambiano cosa può fare anche l'altro.
- **QR:** porta anche i 3 effetti (3 byte, circa 5 caratteri in più). `PROTO` va alzato, anche ogni volta che si cambia il valore di un effetto, se no i due telefoni farebbero conti diversi.
- **Codice di controllo** (`stateHash`): deve comprendere gli effetti e la loro memoria (bonus in attesa, Residuo già usato, statistiche già usate in attacco).
- **`playHand`:** confronta i numeri stampati sulle carte; deve usare i valori con gli effetti. Anche le scelte del computer.
- **"Rifai il turno" e "Annulla":** nessun problema, la partita si ricalcola dalle mosse, purché la memoria degli effetti stia nella partita e non nello schermo.
- **Carta coperta in difesa:** nessun effetto svela carte in mano.

## Scartati

Prove di N3 rifatte con il limite di 20 punti (errore ±0,4, giocatore veloce). Le definizioni sono ricostruite dai nomi della tabella, quindi il confronto con prima è indicativo.

| Effetto | Prima | Ora | Perché |
|---|---|---|---|
| +2 alla seconda stat più bassa | 94% | 57,9% | molte carte hanno una sola statistica; difficile da spiegare |
| +2 Dipendenza a chi non ce l'ha | 88% | 75,9% | troppo forte |
| +1 Dipendenza | 84% | 75,3% | troppo forte; se lo 0 resta 0, 51,9%: inutile |
| Minimo 1 a tutte le stat | 83% | 73,5% (80% ragionando) | diventato Dose soglia |
| +1 alla stat più alta | 79% | 66,0% | troppo forte |
| +1 a tutte dal turno 16 | 79% | 68,0% | diventato Bioaccumulo |
| +1 a una stat | 66-71% | Cancro 57,5%, Polmoni 62,9%, Cuore 64,9%, Riproduzione 62,5% | diventato Inalazione |
| Vinci le parità di una stat | 59-63% | Cancro **75,6%**, Polmoni 61,2%, le altre 50-53% | quasi tutti hanno un 5 in Cancro: 5 contro 5 decide. Diventato Equilibrio, solo in difesa |
| Primo pareggio: ritocca a te | 60% | 58,1% | è Inerzia; con ogni pareggio 76,1% |
| Pareggi anche con -1 | 52-60% | Cancro 55,2%, Polmoni 55,5%, le altre 50% | è Apnea, su due statistiche |
| +1 nei primi 3 turni | 58% | 53,8% | diventato Combustione, 8 turni |
| Leggendarie avversarie: -1 alla più alta | 55% | 54,0% | è Antidoto, su tutte; anche sulle Epiche 70,7% |
| Perdi un piatto di 4 o più: riprendi una carta | 51% | 51,4% | scatta di rado; con ogni piatto 74,4%. Diventato Residuo |
| +1 contro 2 rarità in più | 49-51% | 52,7% | debole |
| +1 con 2 carte in mano | 49-51% | 50,3% | scatta di rado |
| +1 dopo 3 turni persi di fila | 49-51% | 53,3% | debole |
| 1 o 2 valgono il doppio (mai provato) | | Cancro 55,5%, Polmoni 53,1%, tutte 62,4% | in riserva (Raddoppio) |
| Vinci un piatto: +1 alla carta dopo | | 50,3% | inutile, anche con +2 (51,0%) |
| Carte con due tipi: +1 | | 52,0% | debole, poche carte |

## Come ho provato

- **Strumento:** `node tools/sim-catalysts.mjs` (i comandi sono in cima al file). Usa carte, mescolamento e numeri veri, e un turno riscritto che accetta gli effetti. Controllo: senza effetti, 20.000 partite (387.710 turni) sono identiche a `js/hand.js`, mossa per mossa; dal 31/12 anche con catalizzatori a caso.
- **Due errori corretti nel simulatore** mentre si scriveva il motore: Dose soglia non passava davvero prima dei +1 se era in un posto dopo (conta solo per il Conte: rifatto, differenze di 0,1 punti), e il bot `rand` con Assuefazione poteva scegliere una carta senza statistiche permesse.
- **Mazzi:** 16, tutti entro 24 punti, **rifatti il 31/12 con le statistiche e le rarità di R11** (i vecchi, con le
  rarità di prima, sforavano i punti: 13 su 16). 6 molto forti cercati al computer, 6 fatti con le carte di chi ha
  aperto 30, 60 o 120 bustine, 4 scelti a occhio. Ogni mazzo contro ogni altro e contro se stesso, ognuno attacca per
  primo metà delle volte. I 9 effetti e le loro terne sono rifatti con questi mazzi; le tabelle delle regole e delle
  combinazioni vecchie no.
- **Giocatore veloce:** quello "smart" dell'app, che però legge i valori con gli effetti di tutti e due e sa quanto vale un pareggio.
- **Giocatore che ragiona:** per ogni mossa possibile gioca 8 prove di 4 turni, con le carte che non vede rimescolate, e tiene la migliore. Scopre da solo come sfruttare un effetto. Batte quello veloce il 65% delle volte, quindi le sue percentuali contano di più. Sa quali carte ha l'altro mazzo, non dove sono: un piccolo vantaggio, uguale per tutti e due.
- **Errore:** al 95%. Per i 12 effetti ±0,8 (16.384 partite l'uno) e ±0,4 con il giocatore veloce (51.200). La prima passata delle 220 terne ha solo ±4, per questo le più forti sono state rifatte.
- **Se cambia il giocatore:** con quello veloce gli stessi 12 effetti danno tra 54,7% e 60,6%, tranne Residuo che arriva a 64,2%.
- **Mazzo fatto apposta per un effetto:** cercato per tutti, con il giocatore veloce. Il miglior mazzo senza effetti vince il 65% contro i 16. Con l'effetto quasi tutti stanno tra 65% e 73%, ma **Residuo arriva al 77% e Reagente all'81%** (mazzo con 3 Epiche e nessuna Leggendaria). Gli stessi due mazzi giocati ragionando vincono il 73% e il 69%, contro il 68% senza effetti: il vantaggio quasi sparisce, ma sono i due da guardare per primi quando si prova davvero.

- **Battaglie contro il computer:** `node tools/sim-catalysts.mjs battles` (`--panel=naive` per i tre mazzi di
  `sim-hand`, `--fx=a+b+c` per i catalizzatori del giocatore, `--set=id:a+b` per provarne altri all'avversario,
  `--think=3` per i giocatori che ragionano). Il bot di ogni battaglia è il suo (`rand`, `high`, `smart`) e legge i
  valori con gli effetti; il giocatore attacca per primo, come nell'app. Controllo: con `--panel=naive` e senza effetti
  ridà gli stessi numeri di `tools/sim-hand.mjs` (81,0 contro 80,5 alla 4ª, 66,3 contro 66,2 alla 5ª).

**Cosa resta incerto:** il limite (24 punti) è nell'app da R6, ma questi numeri sono di prima che i catalizzatori si accendessero: i mazzi veri che la gente farà
con i punti saranno diversi da questi 16. Se cambiano limite, costi o statistiche, rilanciare `decks`, poi `set` e
`triples`, prima di costruire.
