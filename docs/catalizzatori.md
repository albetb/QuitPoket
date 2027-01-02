# Catalizzatori

I modificatori passivi di un mazzo: fino a 3 per mazzo, comprati una volta con la polvere. Nel set 1 sono **15**: 9
**effetti** (solo per te, da soli portano le vittorie dal 50% al 53-59%) e 6 **regole** (valgono per tutti e due: non danno
vittorie da sole, premiano chi ci costruisce il mazzo). `CATALYSTS_ON` in `js/appsettings.js` li spegne tutti.

## Principi

1. **Uno 0 resta 0.** Un effetto non alza mai una statistica a 0: senza questa regola molti effetti diventano troppo forti, perché quasi tutti hanno 0 in Cuore, Riproduzione e Dipendenza. In più tra due telefoni non cambia quali statistiche si possono giocare. Niente supera 5.
2. **Niente effetti basati sulla rarità**, sulle famiglie o sulla forma della carta: solo sulla statistica chiave (la più alta) o su tutte le carte.
3. **Ogni mazzo ha i suoi**, salvati con il mazzo: ogni mazzo può avere una strategia diversa. I 3 posti sono aperti da subito: il limite è non averli ancora comprati.
4. **Anche gli avversari ne hanno**, dalla 5ª battaglia, scelti perché aiutino la strategia di quel bot: altrimenti chi ne usa tre trova le battaglie troppo facili.
5. **Nessun limite di regole per mazzo:** tutti e tre i posti possono essere regole. Una regola scelta da tutti e due vale una volta sola.
6. **Tra due telefoni, se uno dei due non ne ha si gioca senza per tutti e due**: altrimenti chi non ne ha perde circa 7 volte su 10. Se li hanno tutti e due, ognuno vede quelli dell'altro prima di iniziare.
7. **Il prezzo segue la difficoltà di capirli, non la forza**: il primo quasi regalato, i più complicati costano di più, nessuno oltre 200.
8. **Ogni espansione ha i suoi**, circa 10-15, che si comprano solo con la sua polvere. Possono puntare su alcune statistiche: il set 1 su Cancro e Polmoni, perché quasi tutte le sue carte hanno una di queste come la più alta.

## Nel codice

- **`js/appsettings.js`**: l'interruttore, i prezzi, i 3 posti e i numeri da tarare (`CATALYST_NUM`). Le funzioni che guardano l'interruttore lo ricevono come ultimo parametro, così i test provano tutti e due i casi.
- **`js/catalysts.js`** (puro): i 15, ognuno con un nome fisso (quello dei salvataggi), un numero fisso (quello del QR) e quello che fa. Nomi e testi nei locales (`catalyst.<id>`, `catalyst.<id>.text`; per quelli dell'avversario `cats.foe.*`: se cambia un effetto vanno cambiati tutti e due).
- **`js/hand.js`**: `newHand` riceve i catalizzatori dei due lati. Quello che ricordano (`h.mem`: turni vinti di fila, attacchi di fila, Residuo usato) sta nella partita, non nello schermo: così "Rifai il turno" e "Annulla" la ricalcolano dalle mosse. Senza catalizzatori la partita è identica a una senza questo sistema.
- **Dati** (`js/duel.js`): `duel.cats` sono quelli comprati, `duel.deckCats` quelli di ogni mazzo. Nascono al primo uso. Il mazzo cambia solo con `saveDeck`, l'acquisto subito.
- **Avversari**: campo `cats` in `js/enemies.js`, da leggere con `catalystsOf()`.
- **Due telefoni** (`js/pvp.js`): 3 byte nel QR, e il codice di controllo comprende gli effetti e la loro memoria. I conti li fanno i telefoni: a voce si dicono solo forma e statistica. `PROTO` è 13, 11 con l'interruttore spento. **Se si cambia un effetto o un numero, `PROTO` va alzato.**
- **Il simulatore** (`tools/sim-catalysts.mjs`) ha le stesse regole scritte a parte: si cambiano insieme. I test giocano 3.000 partite con carte e catalizzatori a caso in tutti e due, e ogni turno deve essere uguale; `node tools/sim-catalysts.mjs check` ne gioca 20.000.
- Uno 0 stampato resta 0, ma Filtro può portare a 0 un Cancro 1: la carta può attaccare lo stesso.

## Le schermate

- **Nella Sfida** non c'è una sezione a parte: ogni mazzo mostra i suoi tre posti, con i simboli dei catalizzatori scelti.
- **Nell'editor del mazzo**, sotto il nome, ci sono i tre posti, inclinati come i riquadri della battaglia: il nome e, dietro, il simbolo grande e tagliato. Quelli vuoti sono tratteggiati. Toccandone uno si apre la lista.
- **La lista** ha i 15 uno per riga, prima quelli comprati e poi gli altri, ogni gruppo dal meno caro al più caro (uno appena comprato sale alla prossima apertura, così non scappa da sotto il dito): simbolo, nome, cosa fa (su due righe: se non ci sta, la scritta si stringe) e un pulsante solo: prezzo, "Usa" o "Togli". Ogni riga è un riquadro inclinato con il simbolo grande intarsiato, come in battaglia; il colore dice a che punto sei: pieno d'accento quelli nel mazzo, tenue quelli comprati, senza colore quelli da comprare. Così si leggono tutti gli effetti insieme. Non si dice quali sono effetti e quali regole. Scorre solo la lista. Si chiude con la X in alto, a destra della polvere, o trascinandola giù.
- **L'acquisto chiede conferma** (cosa fa, Hai, Costa, Ti resta), come quando si crea una carta.
- **Un catalizzatore si compra una volta** e si può usare in più mazzi insieme.
- **Ogni espansione ha i suoi catalizzatori**, che si comprano solo con la polvere di quell'espansione (`dustIn`, `addDust` in `js/cards.js`). La lista è divisa per espansione (2/1/2027): in cima a ognuna c'è un riquadro inclinato come quello dei catalizzatori nella Collezione, del suo colore e riempito allo stesso modo (fin dove arriva la polvere spesa), con il nome (se non ci sta, scritto più piccolo, mai tagliato), quanti ne hai ("5 / 15"), la sua polvere e la molecola intarsiata. **La polvere si vede sempre**: scorrendo, il numero sale con il dito e si ferma sulla riga del titolo, accanto alla X (il contorno bianco resta anche lì); con più espansioni quello della successiva spinge via quello di prima (è `position: sticky`, lo muove lo scorrimento: `.cg-d` in `duel.css`). Con più espansioni, toccando il riquadro si chiudono e si riaprono i suoi catalizzatori (ricordato sul telefono, `qp-closed-cats`), con la freccia a sinistra del nome come nella Collezione; con una sola non si preme. Aperta dalla Collezione mostra solo quella toccata.
- "Annulla" nell'editor annulla anche il cambio dei catalizzatori, ma non gli acquisti.
- Con tre già scelti, "Usa" resta spento finché non se ne toglie uno.
- **Nella Collezione**, sotto la card di ogni collezione e sopra le sue carte, dei suoi colori, un pulsante inclinato come i riquadri dei catalizzatori, con la beuta grande intarsiata, dice quanti ne hai ("4 / 15"). Il colore è più vivo da sinistra fin dove arriva la polvere spesa sul prezzo di tutti quelli della collezione (`catalystShare()` in `js/duel.js`), e lì sfuma: tutto pieno quando li hai tutti. Apre la stessa lista, solo per comprare: non c'è un mazzo, quindi al posto di "Usa" e "Togli" quelli già presi hanno una spunta e "Comprato". In prova.
- **In battaglia** il simbolo sotto il nome si accende quando il catalizzatore agisce. Restano accesi per tutto il tempo in cui valgono (`lasting()` in `js/hand.js`) Combustione (primi 5 turni), Bioaccumulo (ultimi 5 e spareggio), Reazione a catena (finché vinci) e Assuefazione (finché vieta una statistica a chi attacca). Gli altri dipendono dalla carta, dalla statistica o da chi attacca, e si accendono solo nel turno in cui cambiano qualcosa.
- **Prima di una battaglia** e dopo aver letto il QR si leggono quelli dell'avversario, con parole sue ("Le sue carte hanno +1…", `cats.foe.*`: se cambia un effetto vanno cambiati anche questi). Ognuno ha il suo riquadro inclinato (`listHTML()` in `js/ui/catalysts.js`, `.cb` in `css/duel.css`), alto uguale per tutti: il testo sta su due righe, rimpicciolendosi se serve (`fitBanners()`).
- **In battaglia** i simboli stanno sotto i due nomi; toccandoli arrivano scivolando gli stessi riquadri, i tuoi da sinistra e i suoi da destra; un tocco ovunque li fa tornare da dove sono venuti. Un valore cambiato si vede già finale, con una freccia su o giù ("4 +1" si leggerebbe 5); nella pila è un bollino sulla statistica, con il quadratino già al valore nuovo. In difesa lo stesso vale per le carte in mano, ma solo sulla statistica da difendere. La carta non cambia mai. Le statistiche vietate da Assuefazione sono sbarrate. A fine turno i simboli che hanno agito pulsano e i loro nomi stanno sopra "Tocca per continuare".
- Simboli e pezzi comuni in `js/ui/catalysts.js`. Un simbolo è un oggetto che si riconosce, semplice e a tratto: niente frecce (erano tre e si confondevano), niente sigarette né siringhe.

## Le 6 regole (valgono per tutti e due)

| Nome (it / en / es) | Testo nell'app | Prezzo | Da capire |
|---|---|---|---|
| **Emivita** / Half-life / Semivida | La partita dura 12 turni. | 100 | facile |
| **Equilibrio** / Equilibrium / Equilibrio | Le parità le vince chi difende. | 150 | facile |
| **Respiro** / Breath / Respiro | Si attacca un turno a testa. | 100 | facile |
| **Saturazione** / Saturation / Saturación | Il Cancro vale al massimo 4. | 150 | facile |
| **Assuefazione** / Tolerance / Tolerancia | Non si attacca con la stessa statistica più di 2 volte di fila. | 200 | media |
| **Ormesi** / Hormesis / Hormesis | Un 1 batte un 5. | 150 | media |

Tra due mazzi uguali si resta al 50%: il vantaggio nasce dal mazzo, tu la conosci e ci costruisci sopra, l'altro la subisce.
Dalle prove (indicative: fatte con altri mazzi e con Assuefazione che contava tutta la partita, da rifare prima di cambiarle):

- **Aprono mazzi nuovi** (l'effetto più forte): un mazzo tutto Cuore e Riproduzione, che da solo vince il 19%, con Respiro, Assuefazione o Ormesi arriva al 39-46%.
- **Sono un rimedio, ma piccolo** contro i mazzi che insistono su una cosa sola: contro quello pieno di 5 Respiro porta dal 44% al 51%.
- **Equilibrio** toglie i pareggi e quindi i piatti: serve contro chi usa Residuo. Se lo hai tu, non metterla.
- **Saturazione** quasi annulla Ormesi sul Cancro (i 5 diventano 4).
- **Emivita** anticipa Bioaccumulo (gli ultimi 5 turni diventano 8-12) e rende più importante Combustione.
- **Miscela con Assuefazione** è la combinazione più naturale: cambiare statistica conviene a te e diventa un obbligo per tutti.

**Scartate** (spostano poco, o aiutano i mazzi già forti): 4 carte in mano; 2 carte in mano; partita da 30 turni; niente Cancro nei primi 6 turni; Polmoni +1 per tutti; ogni 4 turni vince il più basso (difficile da seguire); dopo il primo pareggio attacchi tu, che con Respiro non ha senso.

## I 9 effetti (solo per te)

Vittorie: un solo effetto contro nessun effetto, con due giocatori che ragionano e mazzi da 16 punti (errore ±1,5). Senza effetti: 50%.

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

Totale con le 6 regole: **2.000** polvere (1.150 gli effetti, 850 le regole).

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
- Equilibrio fa vincere a chi difende anche i pareggi creati da Latenza.
- Saturazione si applica per ultima, dopo tutti i +1.
- Emivita: dopo 12 turni vince chi ha più carte; a pari carte decide il turno vinto dopo.
- Miscela: vale una volta per ognuna delle 5 statistiche, solo in attacco, anche al primo attacco della partita.

Dose soglia resta su Cancro e Polmoni insieme: su tutte le statistiche è troppo forte, sui soli Polmoni non dà niente (50,8%).

## Combinazioni

Le 84 terne dei 9 effetti contro nessun effetto (giocatore veloce, errore ±1,1): in media 70%; 13 oltre il 75%, nessuna
oltre l'80%. Le più forti: Inalazione + Bioaccumulo + Residuo 79%, Filtro + Bioaccumulo + Residuo 78,5%, Combustione +
Bioaccumulo + Residuo 78%.

**Residuo è in quasi tutte le prime**: è il primo da guardare quando si prova davvero. Il correttivo pronto: ti ridà la carta
solo se è Rara o meno (da solo toglie circa 4 punti, ed è l'unica eccezione possibile al principio 2).

**Scartato** "i bonus non si sommano, conta il più alto": toglie mezzo punto in media, non serve.

## In riserva

Pronti se uno dei 15 non convince o per un altro set:

- **Apnea** / Apnea / Apnea, "Con Polmoni, un punto in meno è un pareggio" (53,5%, prezzo 150): la prima a entrare. Mai fusa con Latenza: 69,8%, troppo forte.
- "In difesa vinci le parità di Cancro" (56,0%).
- "Dopo un turno perso, la tua prossima carta ha +1" (54,9%): non insieme a Reazione a catena, o il +1 ci sarebbe quasi sempre.
- "Le carte non Cancro difendono con +1" (55,4%).
- **Raddoppio** / Doubling / Duplicación, "Il tuo Cancro a 1 o 2 vale il doppio" (55,1%): somiglia troppo a Dose soglia.

## Catalizzatori degli avversari

Stanno in `js/enemies.js` (`cats`), e uguali in `BATTLE_FX` in `tools/sim-catalysts.mjs` (un test controlla). Quanti:
battaglie 1-4 nessuno, 5-6 uno, 7-8 due, 9 e boss tre. Ognuno **aiuta la strategia di quel bot** e il suo mazzo (i mazzi sono
in [modalita-sfida.md](modalita-sfida.md#i-10-nemici)), e si capisce dal nome del nemico.

| # | Avversario | Catalizzatori | Perché proprio quelli |
|---|---|---|---|
| 1-4 | Griglia, Catrame, Profumieri, Aldeidi | nessuno | si impara a giocare |
| 5 | La Famiglia N | **Filtro** | tutte le sue carte sono Cancro e attacca con il valore più alto: in difesa il tuo Cancro vale 1 in meno |
| 6 | Il Gruppo 1 | **Latenza** | cancerogeni certi: con il Cancro un punto in meno è un pareggio, e il suo mazzo è quasi tutto Cancro 4 |
| 7 | La Fabbrica | **Dose soglia + Inalazione** | vapori di solventi: li respiri, e i suoi tanti Polmoni 1-2 diventano 3 quando attacca |
| 8 | I Metalli Pesanti | **Bioaccumulo + Filtro** | i metalli si accumulano nella pianta: +1 negli ultimi 5 turni, e la pianta filtra il tuo Cancro |
| 9 | La Nube | **Inalazione + Dose soglia + Latenza** | il fumo nei polmoni: difende con +1, i suoi 1-2 valgono 3, e il danno arriva dopo |
| B | Don Ciminiera | **Combustione + Inalazione + Filtro** | brucia dalla prima boccata (+1 nei primi 5 turni), ti respira dentro e ha il suo filtro |
| B | Baronessa Nicotina | **Assuefazione + Latenza + Inalazione** | assuefazione e latenza, e la respiri: in difesa i suoi Polmoni hanno +1. Il suo mazzo gioca cinque statistiche diverse, il tuo una sola, e la regola vale per tutti e due |
| B | Lord Posacenere | **Filtro + Bioaccumulo + Combustione** | il filtro del mozzicone, la cenere che si accumula (+1 negli ultimi 5 turni) e quello che brucia (+1 nei primi 5) |
| B | Conte di Montecicco | **Bioaccumulo + Latenza + Reazione a catena** | il veleno lento: si accumula, il danno arriva dopo e una cosa tira l'altra, come nella vendetta del romanzo |

**Quanto spostano** (vittorie del giocatore, mazzi da 16 punti; "tutti e due" = anche lui ne ha tre: Bioaccumulo + Filtro
+ Residuo). "3 mazzi" sono quelli di `tools/sim-hand.mjs`, "16 mazzi" quelli di `DECKS`, tutti e due con il giocatore
veloce (±1); "ragiona" sono i 16 mazzi con i giocatori che ragionano (±4).

| # | Avversario | 3 mazzi: niente | 3 mazzi: solo lui | 3 mazzi: tutti e due | 16 mazzi: niente | 16 mazzi: tutti e due | Ragiona: tutti e due |
|---|---|---|---|---|---|---|---|
| 5 | Famiglia N | 66,7 | 66,7 | 80,5 | 99,0 | 100 | |
| 6 | Gruppo 1 | 65,9 | 65,1 | 71,6 | 99,5 | 99,7 | |
| 7 | Fabbrica | 52,1 | 43,1 | 62,7 | 77,2 | 82,8 | 90,8 |
| 8 | Metalli | 44,9 | 33,1 | 65,9 | 67,8 | 78,2 | 73,0 |
| 9 | Nube | 41,5 | 32,3 | 54,1 | 60,2 | 69,3 | 77,0 |
| B | Ciminiera | 10,1 | 3,3 | 16,2 | 44,0 | 42,5 | 41,3 |
| B | Nicotina | 3,7 | 1,1 | 5,0 | 35,5 | 28,1 | 38,5 |
| B | Posacenere | 13,1 | 1,6 | 14,1 | 39,7 | 42,3 | 38,0 |
| B | Conte | 16,5 | 0,8 | 4,6 | 51,8 | 40,8 | 42,6 |

- **La difficoltà sale fino ai boss** in tutte le colonne, con Metalli e Nube quasi pari per chi ragiona.
- **I boss rifatti due volte l'1/1/2027.** La prima solo nei catalizzatori. La seconda perché cedevano a chi sa combinarli (Bioaccumulo con Reazione a
  catena, Residuo o Equilibrio: fino a 7 vittorie su 10) e perché due non avevano la potenza oro: cambiati i mazzi di Ciminiera, Nicotina e Posacenere e un catalizzatore di
  Posacenere e Conte. Contro chi ragiona, il giocatore senza catalizzatori è a Ciminiera 20%, Nicotina 23%, Posacenere 17%, Conte 18% (prima 25, 27,
  22 e 25); con Bioaccumulo + Reazione a catena + Equilibrio a 48, 34, 33 e 36% (prima 52, 46, 49 e 59). Errore ±3-4, ±5 per la Nicotina.
- **Scartate per i boss**: *Dose soglia*, che al computer dà al massimo 1 punto circa (anche alla Fabbrica e alla Nube, dove resta perché è a tema);
  *Filtro + Dose soglia + Latenza* per Posacenere, che si sovrappongono: togliendone uno non cambia niente; *Ormesi* per il Conte, che non
  lo aiuta; *Residuo* per Posacenere e per il Conte, che contro chi sa combinare i suoi rendeva meno di Bioaccumulo e di Reazione a catena. Le terne più forti per il Conte (Bioaccumulo + Combustione + Reazione a catena: 11%) lo mettono troppo sopra gli altri boss.
- **Scartata per la Nube, Respiro**: le toglie i turni di fila e la rende più facile (61% invece di 42%).
- **Un giocatore con Latenza batte quasi sempre la Famiglia N e il Gruppo 1**, che attaccano quasi solo con il Cancro:
  è il modo giusto di usarla.

## Effetti scartati

Da non riproporre così come sono (percentuale: da soli contro nessun effetto, giocatore veloce):

- **Troppo forti**: +1 alla Dipendenza anche a chi non ce l'ha (75%; se lo 0 resta 0, 52%: inutile); +2 Dipendenza a chi non ce l'ha (76%); minimo 1 a tutte le statistiche (74%); +1 alla statistica più alta (66%); +1 a tutte dal turno 16 (68%); vincere sempre le parità di Cancro (76%: quasi tutti hanno un 5 in Cancro); ritoccare a te dopo ogni pareggio (76%); riprendere la carta da ogni piatto perso (74%); -1 alle carte forti dell'avversario, anche alle Epiche (71%).
- **Troppo deboli o rari**: bonus con 2 carte in mano (50%), dopo un piatto vinto (50%), contro 2 rarità in più (53%), dopo 3 turni persi di fila (53%), alle carte con due tipi (52%), riprendere una carta solo dai piatti di 4 o più (51%).
- **Difficile da spiegare**: +2 alla seconda statistica più bassa (58%).

## Come si prova

`node tools/sim-catalysts.mjs` (i comandi sono in cima al file) usa carte, mescolamento e numeri veri.

- **Mazzi:** 16, tutti entro 16 punti: 6 molto forti cercati al computer, 6 fatti con le carte di chi ha aperto 30, 60 o 120
  bustine, 4 scelti a occhio. Ogni mazzo contro ogni altro e contro se stesso, ognuno attacca per primo metà delle volte.
- **Giocatore veloce:** quello "smart" dell'app, che legge i valori con gli effetti di tutti e due e sa quanto vale un pareggio.
- **Giocatore che ragiona:** per ogni mossa possibile gioca 8 prove di 4 turni, con le carte che non vede rimescolate, e tiene
  la migliore. Batte quello veloce il 65% delle volte, quindi le sue percentuali contano di più.
- **Mazzo fatto apposta per un effetto:** con il giocatore veloce quasi tutti restano tra 65% e 73%, Residuo arriva al 77%.
- **Battaglie contro il computer:** `battles` (`--panel=naive` per i tre mazzi di `sim-hand`, `--fx=a+b+c` per i catalizzatori
  del giocatore, `--set=id:a+b` per provarne altri all'avversario, `--think=3` per i giocatori che ragionano).
- **Se cambiano limite dei punti, costi o statistiche**: rilanciare `decks`, poi `set` e `triples`.

**Cosa resta incerto:** i mazzi veri che la gente farà saranno diversi da questi 16, e le terne con dentro le regole non sono
mai state provate con i giocatori che ragionano.
