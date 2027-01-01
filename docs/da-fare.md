# QuitPoket: cose da fare

Raccolta dagli appunti del 24-29 dicembre 2026, controllata sul codice (commit `3dec272`) e completata con le risposte date il 29/12.
Le idee su cui riflettere ancora stanno in `idee-gioco.md`, non qui.

<details>
<summary><h2>Come usare questo file</h2></summary>

- Prima di iniziare leggi `CLAUDE.md` e `docs/decisioni.md`. Dopo ogni modifica di regole o testi aggiorna `docs/decisioni.md`.
- I testi vanno cambiati in tutte e tre le lingue (`locales/it.js`, `en.js`, `es.js`).
- I numeri del gioco stanno in `js/appsettings.js`. 
- **SOLO se specificato dall'utente**, dopo modifiche a `css/` o `js/ui/` lancia `npm run perf`.
- **👁 Da vedere prima**: la richiesta è aperta o è questione di gusto. Prepara una o più versioni, falle vedere all'utente e **non pubblicare senza il suo sì**.
- **Causa trovata** = verificata leggendo il codice. **Causa probabile** = da confermare provando.
- La data tra parentesi è quella dell'appunto originale.

</details>

<details>
<summary><h2>Quale modello usare</h2></summary>

Ogni punto porta una sigla: **[H]** Haiku, **[S]** Sonnet, **[O]** Opus. Serve a non spendere i crediti di Opus su lavori che non lo richiedono.

- **[H] Haiku** — modifiche piccole e già decise: una regola CSS, un testo, un controllo in più. Il punto dice già quale file toccare.
- **[S] Sonnet** — lavori medi: più file, qualche scelta da fare, test da scrivere o aggiornare, testi in tre lingue.
- **[O] Opus** — cause ancora da trovare, regole che si incastrano tra loro, bilanciamento con simulazioni, animazioni da riprogettare, ricerche.

Regole pratiche:
- Se un punto [H] o [S] si rivela più intricato del previsto, **fermati e passalo a un modello più grande** invece di tirare a indovinare. Vale soprattutto quando il punto dice "causa probabile".
- I punti con 👁 vanno comunque mostrati all'utente prima di pubblicare, qualunque modello li abbia fatti.
- Dentro ogni sezione i punti sono raggruppati per modello: prima [H], poi [S], poi [O]. L'ordine di lavoro consigliato resta quello qui sotto.
- **Da fare insieme, stesso modello:** B6 con B7, G5 con G6. G2 va fatta prima di G3, ma può uscire da sola.
- **Dipendenze tra modelli diversi:** I6 dopo I5. In R1 [S] le voci delle alternative e della segreta si completano con N1 e N2 [O]. Tutto ciò che esce con l'azzeramento (uscita 3, vedi sotto) va ricontrollato insieme da [O] prima di pubblicare.
- Le sigle sono un punto di partenza, non un vincolo: se l'utente preferisce fare tutto con un modello solo, va bene lo stesso.

</details>

<details>
<summary><h2>Ordine consigliato (deciso il 31/12)</h2></summary>

L'azzeramento si fa **una volta sola e per ultimo**, quando tutti i cambi di gioco, catalizzatori compresi, sono pronti.

1. **Uscita 1, cose indipendenti, senza azzeramento:** S3, poi R7 con R8, poi R9 (da solo, perché tocca timer e date).
2. **Uscita 2, nuove battaglie, senza azzeramento:** R11, poi R6 con i mazzi di nemici e boss rifatti, poi S5 (solo la misura; se serve una regola di recupero va scelta prima dei catalizzatori). Poi si prova tutti per qualche giorno.
3. **Uscita 3, con l'azzeramento:** ✅ tutta fatta il 31/12 (N3, R1, R4, R5 con i catalizzatori accesi), da pubblicare insieme. R2 è annullato. I catalizzatori non si pubblicano prima dell'azzeramento: chi li compra perderebbe la polvere.
4. **Dopo:** S1, S2, S4 (il pvp cambia con i catalizzatori), S6, S7, S8.

</details>

---

<details>
<summary><h2>✅ 1. Bug</h2></summary>

### ✅ B2. (fatto il 30/12) [H] Nel popup della domenica la prima opzione appare già evidenziata (27/12 08:25)
- **Causa trovata:** `showModal()` mette il focus sul primo pulsante, che prende il bordo di `button:focus-visible` (`css/base.css`).
- **Da fare:** dare il focus al titolo o al dialog, come già si fa con `.sheet h3:focus`. Il bordo deve restare per chi usa la tastiera. Controllare anche gli altri popup.

### ✅ B5. (fatto il 30/12) [H] Una carta che si sta girando nella collezione si può ritoccare (24/12 22:15)
- **Dove:** il `click` su `track` in `js/ui/album.js`; il giro dura 0,55s (`.tcard .in`).
- **Da fare:** ignorare i tocchi finché il giro non è finito.

### ✅ B9. (fatto il 30/12) [H] In pvp, quando all'avversario restano due carte non sono centrate (25/12 19:09)
- **Dove:** `foeHandHTML()` in `js/ui/fight.js`, `.fh-row` in `css/duel.css`. Controllare anche il caso con una carta sola.

### ✅ B1. (fatto il 30/12) [S] Le barre degli ultimi 7 giorni hanno la stessa altezza con numeri diversi (27/12 11:20)
- **Si vede così:** con media 9, i giorni da 7 e da 8 sigarette hanno barre identiche.
- **Causa trovata:** in `js/ui/tracker.js` l'altezza è `v.n / wmax * 80%` di tutta la colonna, ma nella colonna (`.bar`, circa 112px) ci sono anche il numero e il giorno. Restano circa 67px: ogni barra che ne chiede di più viene schiacciata dal flex alla stessa altezza.
- **Non è un errore di calcolo della media.** Abbassarla lo rende solo più visibile, perché le percentuali salgono.
- **Da fare:** dare alla barra un contenitore suo con lo spazio che resta e calcolare la percentuale su quello.
- **Fatto quando:** 7 e 8 si distinguono, e il valore massimo riempie lo spazio senza coprire il numero.

### ✅ B3. (fatto il 30/12) [S] La pill del conteggio nel mazzo lampeggia troppo in fretta (24/12 18:53)
- **Quando:** mazzo pieno e tocchi ripetuti su altre carte.
- **Causa trovata:** `bump()` in `js/ui/duel.js` toglie e rimette la classe a ogni tocco, quindi l'animazione `dkBump` riparte sempre da capo.
- **Da fare:** se l'animazione è in corso lasciarla finire. Tocchi continui devono dare un lampeggio regolare, che poi si chiude normalmente.

### ✅ B6. (fatto il 30/12) [S] Le carte girate non si trascinano nella collezione (25/12 00:24)
- **Causa probabile:** il retro (`.info .c-in`) ha `overflow-y:auto`, quindi è un'area che scorre. Lì il `touch-action:none` della carta non vale e il browser si prende il gesto.
- **Da fare insieme a B7**, che toglie lo scorrimento dal retro.

### ✅ B7. (fatto il 30/12) [S] Sul retro, un nome lungo crea una barra di scorrimento orizzontale (24/12 23:57)
- **Dove:** `.info .c-in` e `.info h4` in `css/card.css`.
- **Da fare:** il nome va a capo comunque (anche senza spazi), nessuno scorrimento sul retro, e se il testo non ci sta il carattere si restringe fino a una dimensione minima leggibile.
- **Esempi per provare:** NMEA (n. 87, "N-Nitrosometiletilammina (NMEA)") e i 9 nomi con un pezzo oltre 25 caratteri senza spazi: n. 18, 59, 60, 66, 71, 76, 95, 106, 107. Il peggiore è Glu-P-1 (n. 59), 50 caratteri di fila.
- **Dove spezzare:** meglio dopo trattini, virgole e parentesi, che nei nomi chimici sono i punti naturali; in mezzo a una parola solo se non basta.
- **Controllare** tutte le carte nelle tre lingue: togliendo lo scorrimento nessun testo deve restare tagliato.

### ✅ B4. (fatto il 30/12) [O] I raggi sotto una Leggendaria a volte non sono centrati (24/12 19:27)
- **Dove:** `chargeUp()` e `backdrop()` in `js/ui/reveal.js`.
- **Causa probabile:** il centro viene misurato con `getBoundingClientRect()` al momento del tocco. Se la carta sta ancora arrivando o fluttua, il punto è sbagliato.
- **Da fare:** usare il centro della posizione finale della carta. Provare toccando subito, durante l'arrivo, e anche nella creazione con la polvere.

### ✅ B8. (fatto il 30/12) [O] In pvp chi difende può sbirciare la mano dell'altro (24/12 22:59)
- **Oggi:** toccando una forma la carta avversaria si gira subito, poi appaiono solo le sue statistiche. Si può tornare indietro e provarne un'altra.
- **Deve diventare:**
  1. Chi difende tocca la forma: la carta resta **coperta**.
  2. Compaiono **tutte e 5** le statistiche, sempre uguali.
  3. Solo quando forma e statistica sono scelte, la carta si gira.
  4. **Prima** che si giri si può cambiare forma e statistica. **Dopo** no: si corregge solo con "Rifai il turno".
- **Caso da gestire:** se la carta scelta ha 0 in quella statistica la mossa è impossibile (`playHand` dà errore). Non girare la carta: mostrare un messaggio come "Non torna: ricontrolla con l'altro giocatore".
- **Dove:** `foeMarks`, `tapMark`, `defStat`, `restat`, `commit` in `js/ui/fight.js`. Aggiornare `docs/variante-mano.md`, che descrive il vecchio flusso.

### ✅ B10. (fatto il 30/12, da confermare su un iPhone vero) [O] Su Safari le ombre sopra le carte fanno un effetto strano mentre si apre una bustina (25/12 11:09)
- **Dove:** `liftHTML()` in `js/ui/reveal.js`, `.rv-shade` e `.rv-cast` in `css/packs.css`. Sono ombre sfocate dentro un riquadro che taglia, un punto delicato per Safari.
- **Da fare:** riprodurlo su un iPhone vero e correggerlo senza cambiare l'aspetto su Chrome.

</details>

---

<details>
<summary><h2>✅ 2. Inconsistenze grafiche</h2></summary>

### ✅ G2. (fatto il 30/12) [H] Bustina: angoli interni come prima (25/12 11:56)
Togliere alla **bustina** gli angoli interni arrotondati e tornare alla versione precedente (commit `3bbe09f`: `.pack::before` e `.pack::after` in `css/card.css`, più la parte in `js/ui/paint.js`). Le carte tengono i loro angoli nuovi. Il retro delle carte viene rifatto con G4.

### ✅ G9. (fatto il 30/12) [H] Carte bloccate nel tema scuro (26/12 21:39)
Nel dettaglio della collezione, le carte che mancano hanno il bordo superiore più scuro. Nel tema chiaro va bene, in quello scuro il bordo sembra più sottile. Ridurre l'ombra solo nel tema scuro (`.miss.rar` in `css/album.css`).

### ✅ G10. (controllato il 30/12: lo spazio era già uguale, 16 px per lato, nessuna modifica) [H] Spazio ai lati nei menu dei filtri (24/12 22:21)
Controllare che lo spazio a sinistra e a destra sia uguale (`.fmenu`, `.fmi` in `css/album.css`), nella collezione e nel mazzo.

### ✅ G1. (fatto il 30/12) [S] Riflesso di Epiche e Leggendarie (24/12 18:58)
Il riflesso che scorre (`.front::after`, `css/card.css`) non segue gli angoli interni arrotondati della cornice, introdotti il 24/12. Deve rispettarli.

### ✅ G5. (fatto il 30/12) [S] Margini delle statistiche sulla carta (24/12 23:53)
I quadrati delle statistiche devono avere lo stesso margine a destra, a sinistra e **sotto**. Si ottiene spostandoli più in basso, quindi aumenta lo spazio sopra. Dove: `.c-in` e `.c-stats` in `css/card.css`. L'effetto vetro della battaglia deve restare allineato.

### ✅ G6. (fatto il 30/12) [S] Riga sopra le statistiche (24/12 23:54)
La riga deve stare a metà tra il testo del gruppo e le statistiche. Oggi è il bordo superiore di `.c-stats`. Da fare insieme a G5.

### ✅ G7. (fatto il 30/12) [S] Schermata di fine partita: riquadro del punteggio (28/12 08:12 e 08:13)
- "VS" non è centrato nel suo cerchio, né in orizzontale né in verticale: è in corsivo, quindi va compensato a occhio.
- Il cerchio deve essere allineato in verticale con la riga dei numeri del punteggio.
- Il nome dell'avversario oggi viene tagliato ("BARONESSA NI…"): lo spazio c'è, deve leggersi intero. Provare con il nome più lungo nelle tre lingue e con quelli del pvp.
- L'orologio deve essere allineato in verticale con il testo "20 turni".
- **Dove:** `.es-*` in `css/duel.css`, `end()` in `js/ui/fight.js`.

### ✅ G3. (fatto il 30/12, scelta la C, saldatura a righe, semplificata a due toni) [O] 👁 Bustina: lembi in alto e in basso (24/12 19:32)
Ridisegnare i dentini dei due bordi, più curati e centrati: oggi il motivo parte da sinistra e finisce tagliato in modo diverso a destra. Da fare insieme a G2. Vale ovunque compaia la bustina, anche piccola e nelle immagini dell'esplosione (`js/ui/paint.js`).

### ✅ G4. (fatto il 30/12, scelta la A senza l'anello: esagoni, simbolo e cornice) [O] 👁 Retro delle carte fatto bene (25/12 11:01)
Disegnare un vero retro (`.cover`, `css/card.css`). Si vede quando si apre una bustina, quando crei una carta con la polvere nella collezione e nella mano dell'avversario (`.fl-back`).

### ✅ G8. (fatto il 30/12, scelta la C: bustina grande che esce dal riquadro) [O] 👁 Riquadro del premio dopo una vittoria (28/12 08:14)
La riga bianca in alto doveva dare profondità, ma sembra solo una riga bianca (`.ep` in `css/duel.css`). Ripensare come dare profondità.

</details>

---

<details>
<summary><h2>✅ 3. Modifiche all'interfaccia</h2></summary>

### ✅ I3. (fatto il 30/12) [H] Calendario: niente bordo quando si tocca un giorno (25/12 11:00 e 26/12 15:05)
Togliere il bordo che appare attorno al giorno toccato, sia mentre il dettaglio è aperto sia dopo averlo chiuso (`.day.sel` in `css/tracker.css`, più il focus che torna sul pulsante).

### ✅ I9. (fatto il 30/12) [H] Sfida: pulizia
- Togliere la scritta sotto il pulsante del pvp (24/12 22:19): `pvpHTML()` in `js/ui/duel.js`. Vale per il testo normale. Quando il pulsante è bloccato, senza mazzo o c'è una partita da riprendere, la scritta spiega perché: in quei casi lasciarla.
- Togliere il timer tondo attorno alla bustina nella riga del boss (26/12 21:31): `.ring` in `js/ui/duel.js` e `css/duel.css`. La bustina grigia resta.

### ✅ I12. (fatto il 30/12) [H] 👁 Pulsanti dei filtri più sottili (24/12 22:21)
Oggi sono alti 44px (`.fb` in `css/album.css`). Renderli più sottili, devono diventare alti 38px (deciso il 30/12), con il pulsante della spunta sempre tondo, lasciando comoda l'area da toccare.

### ✅ I1. (fatto il 30/12) [S] "Pacchetti" diventa "bustine" (26/12 15:12)
- **Perché:** evitare il collegamento con il pacchetto di sigarette.
- **Italiano:** "bustina/bustine" ovunque. Cambia il genere: "Prossima bustina", "La 100ª bustina… garantita", "un'altra bustina".
- **Inglese:** "pack" diventa **"booster"**. **Spagnolo:** è già "sobre", non cambia.
- **Resta "pacchetto" quando si parla di sigarette:** `settings.price`, `settings.perPack` e la prima parte di `welcome.p1` (e le voci inglesi corrispondenti).
- Sono circa 65 righe per lingua. Aggiornare anche la descrizione in `index.html` e la documentazione. I nomi nel codice e l'indirizzo `#pacchetti` possono restare.

### ✅ I2. (fatto e confermato il 30/12) [S] 👁 Pulsanti in basso (26/12 15:02)
- Togliere la scritta sotto le icone, tenendo il nome per chi usa un lettore di schermo.
- Leggera animazione quando si premono.
- Quello selezionato prende il colore d'accento, e l'interno dell'icona si riempie dello stesso colore con circa il 65% di opacità.
- Dove: `.tabs` in `index.html` e `css/base.css`. Ricontrollare la posizione dei badge.

### ✅ I4. (fatto e confermato il 30/12) [S] Calendario: il giorno in corso con l'effetto vetro (24/12 22:54)
Evidenziare oggi con lo stesso effetto vetro usato in battaglia sulle statistiche (`css/duel.css`, "A pane of clear glass"). Oggi il numero è solo sottolineato (`.day.today`).

### ✅ I5. (fatto il 30/12) [S] Sopra la media il colore è rosso scurissimo (28/12 11:07)
- Se in un giorno si fuma **più** della media, il giorno prende il rosso scuro delle statistiche a 5 (`--lv5`). È un colore unico: non cambia con quanto si supera.
- Dove: `color()` in `js/stats.js`. La stessa funzione colora calendario, barre degli ultimi 7 giorni e cerchio.
- **Colori e cambio di media (deciso il 30/12, sostituisce la scelta del 27/12):** quando la media cambia, i giorni passati **non si ricolorano**: ogni giorno tiene il colore calcolato con la media che valeva allora. Vale per il calendario e per le barre degli ultimi 7 giorni.
  - **Come:** uno storico delle medie in `cfg`, uguale a quello dei prezzi (`cfg.prices`, `priceHistory()` e `perCig(k)` in `js/stats.js`): si salva solo la media vecchia e il giorno in cui smette di valere. `color()` riceve anche il giorno. La media cambia solo in `chooseWeek` / `choose()` (domenica) in `js/actions.js`.
  - **La domenica della scelta** usa già la media nuova, come il cerchio; restano fermi i giorni prima.
  - **Attenzione:** salvando le impostazioni `cfg` viene ricostruito (`js/actions.js`): lo storico va conservato, come `base0`. Deve entrare anche nel backup.
  - **Dati di prima:** le medie passate non sono salvate, quindi i giorni già registrati si colorano con la media in vigore all'aggiornamento e da lì restano fermi.
  - Correggere un giorno passato lo ricolora con la media di **quel** giorno. Aggiungere i test e aggiornare `docs/decisioni.md`.

### ✅ I6. (fatto e confermato il 30/12) [S] Seconda barra attorno al pulsante delle sigarette (28/12 11:15)
- Superata la media, sopra il cerchio rosso ne parte un altro in rosso scuro (`--lv5`), che si riempie dalla media fino al **doppio** della media. Oltre resta pieno.
- Il cerchio sotto deve restare rosso: usa anche lui `color()`, che con I5 diventerebbe rosso scuro e i due si confonderebbero.
- Con media 0, dalla prima sigaretta il cerchio è tutto rosso scuro.
- 👁 Se non si distingue bene dal rosso sotto, provare un bordo o qualcosa di simile e farlo vedere.
- Dove: `#ring` in `index.html` e `js/ui/tracker.js`.

### ✅ I7. (fatto il 30/12, **annullato il 31/12**: la polvere è tornata nel riquadro) [S] Polvere in una pill viola in alto a destra (28/12 08:16)
Nella **Collezione** spostare il numero della polvere in alto a destra, dove nel Tracker c'è il pulsante delle impostazioni, dentro una pill viola (`--dust`). Va tolto dal riquadro dei progressi (`#alDust`). Il numero al limite deve restare riconoscibile.

### ✅ I8. (fatto il 30/12) [S] Popup della domenica
- **SCARTATO il 30/12 (provate, non ci stanno bene): pill colorate attorno alle medie** (27/12 08:34): le medie nelle opzioni hanno la stessa pill colorata del Tracker (`.basepill`, `tierColor()`), così si vede che il colore può cambiare.
- **"Sconsigliato" anche per +1** (27/12 10:09): la pill che oggi appare solo per iniziare o ricominciare a fumare (`#weekTag`) va mostrata anche nella conferma di "Alza la media".
- **Conferma anche per "Resta"** (27/12 10:09): oggi è l'unica scelta senza conferma. Serve un testo nuovo (`week.sure.keep`).
- **Avviso quando la scelta è automatica** (27/12 10:10): se la domenica passa senza scegliere, le bustine arrivano in silenzio. Alla prima apertura mostrare un popup: sei rimasto nella media e hai ricevuto X bustine. `game.skip` registra già giorno e premio, va aggiunto se l'avviso è stato visto. Con più domeniche saltate, un solo popup con il totale.
- Dove: `js/ui/weekly.js`, `js/weekly.js`.

### ✅ I10. (fatto il 30/12) [S] Effetto vetro sulla statistica anche in attacco (24/12 22:57 e 27/12 08:54)
Quando si attacca, la statistica scelta deve restare evidenziata con l'effetto vetro **su tutte e due le carte**, come già succede in difesa. Dove: `hit()` e `data-hit` in `js/ui/fight.js`.

### ✅ I11. (fatto e confermato il 30/12) [S] Nuovo simbolo delle Epiche (26/12 12:16)
Una stella a 4 punte al posto del simbolo attuale, ovunque appaia la rarità. Dove: `rarGem()` in `js/ui/card.js`. Deve distinguersi bene dalla stella a 5 punte delle Leggendarie anche a 10-12px.

### ✅ I13. (fatto e confermato il 30/12) [O] 👁 Splash screen (25/12 07:44)
Rifare la schermata di avvio "se possibile". Nota tecnica: su Android la crea il sistema da `manifest.webmanifest` (solo icona, nome e colore di sfondo); su iPhone servono immagini dedicate. Per qualcosa di più bello serve una schermata interna all'app, che non deve allungare l'avvio.

</details>

---

<details>
<summary><h2>✅ 4. Animazioni da rifare</h2></summary>

### ✅ A3. (fatto il 31/12) [H] Pausa sulle Epiche quando si scorre veloce (27/12 08:39)
Tenendo premuto le carte passano da sole. Su un'Epica fermarsi circa **1 secondo**, come già si fa con le Leggendarie (1,8 s, `HOLD_LEGEND` in `js/ui/packs.js`). Vale anche per le versioni alternative.

### ✅ A4. (fatto il 31/12, alleggerita; una parte del blocco al tocco resta) [S] Apertura della carta nella collezione scattosa (25/12 00:25)
Misurare l'apertura del dettaglio (`buildTrack()` in `js/ui/album.js`) e alleggerirla se serve. È anzitutto un lavoro di prestazioni: l'aspetto non deve cambiare.

### ✅ A1. (fatto il 31/12, da confermare con le immagini e su un telefono vero) [O] 👁 Apertura della bustina singola (25/12 10:59)
- Le linee con cui si rompe: più belle e realistiche.
- Si rompe **a partire dal punto toccato**.
- Le carte dentro sono **impilate**, non arrivano da sinistra.
- Si può toccare **qualsiasi punto dello schermo** per andare avanti.
- Nel riepilogo (solo bustina singola) le carte arrivano **in volo da sinistra**. L'ultima carta vista vola invece dalla sua posizione direttamente al suo posto nel riepilogo.
- Dove: `js/ui/burst.js`, `js/ui/paint.js`, `js/ui/reveal.js`, `js/ui/packs.js`. Le schegge sono dipinte prima del tocco (`prepare()`): se il punto di rottura dipende dal dito, il disegno anticipato va ripensato senza creare scatti.

### ✅ A2. (fatto il 31/12, da confermare con le immagini e su un telefono vero) [O] 👁 Apertura di 10 bustine (27/12 08:38)
È brutta e scattosa: rifarla da capo (`unpack()` in `js/ui/packs.js`, `popper` in `js/ui/burst.js`). Misurarla prima e dopo.

</details>

---

<details open>
<summary><h2>5. Regole ed economia</h2></summary>

### ❌ R3. (annullato il 31/12) Limite di polvere a 8.000
Resta 99.999, per ogni collezione. Vedi R10.

### R10. Polvere divisa per collezione (deciso il 31/12)
- ✅ **Fatto il 31/12:** ogni collezione (espansione) ha la sua polvere. I doppioni danno polvere della loro collezione, che vale solo lì. La polvere di prima è passata alla prima collezione.
- ✅ **Fatto il 31/12:** il numero è tornato nel riquadro della Collezione, al posto della pill in alto (I7), così si capisce che vale solo per quella.
- **Con i catalizzatori (N3):** ogni espansione ha i suoi, che si comprano solo con la sua polvere.
- **Con la seconda collezione:**
  - un riquadro per collezione, con il suo conto e la sua polvere; premendolo la collezione si chiude o si riapre. Il tocco sulla polvere deve continuare ad aprire la spiegazione;
  - le sue carte devono avere il campo `set` (oggi non c'è: senza, una carta è della prima collezione);
  - il riepilogo delle bustine oggi somma tutta la polvere: se una bustina può avere carte di collezioni diverse, va divisa.

### ✅ R1. (fatto il 31/12) [S] Nuove probabilità della 4ª e della 5ª carta (26/12 12:16, riviste il 31/12)
Scopo: dare una sensazione simile a quella di un noto gioco di carte collezionabili online. Lì una bustina su 4 ha una bella carta, e anche la 4ª può sorprendere.
- **Tabella completa** (sostituisce quella con Rara al 50%):

| | Carte 1-3 | Carta 4 | Carta 5 | In media, 1 ogni |
|---|---|---|---|---|
| Comune | 100% | | | |
| Non comune | | 85,8% | 43,2% | meno di 1 bustina |
| Rara | | 10% | 40% | 2 bustine |
| Epica | | 2,5% | 10% | 8 |
| Epica neon | | 1% | 4% | 20 |
| Leggendaria | | 0,4% | 1,6% | 50 |
| Leggendaria neon | | 0,25% | 1% | 80 |
| Segreta | | 0,05% | 0,2% | 400 |

- **La 4ª carta ha un quarto delle probabilità della 5ª**, per ogni rarità dalla Rara in su. Il resto è Non comune, in tutte e due le posizioni (oggi il resto della 5ª è Rara).
- Un'Epica o di meglio, in qualsiasi versione, esce nel 20% delle bustine (prima 14%); una Leggendaria di qualsiasi tipo ogni 29 (prima ogni 65, senza contare le garanzie).
- Dove: `SLOTS` in `js/appsettings.js`. La tabella nell'app legge da lì (`pullGroups()`): controllare che mostri bene i decimali. Aggiornare i test e `docs/decisioni.md`, "Carte e rarità".

### ❌ R2. (annullato il 31/12) [S] Prezzi in polvere (26/12 12:16, rivisti il 31/12)
**Restano i prezzi di oggi** (10 doppioni, 5 per una Leggendaria): con i catalizzatori da comprare quelli nuovi allungavano troppo l'album. Quello che segue non vale più.
- **Tutti potenze del 2:** Comune **16**, Non comune **64**, Rara **256**, Epica **1.024**, Leggendaria **2.048**. (Oggi 10 / 40 / 160 / 640 / 1.280; superati i 1.000 e 2.000 decisi prima.)
- Cioè 16 doppioni della stessa rarità per una carta, 8 per una Leggendaria.
- La polvere servirà anche per altro, come i catalizzatori (N3).
- **Niente polvere fissa a ogni bustina:** continua ad arrivare solo dai doppioni.
- Dove: basta cambiare `CRAFT_DUPES` da 10 a 16 e `LEGEND_CRAFT_DUPES` da 5 a 8 in `js/appsettings.js`; `craftCost()` calcola già i prezzi da lì. Aggiornare i test e `docs/decisioni.md`, "Polvere".

### ✅ R7. (fatto il 31/12) [S] Premi della domenica più bassi (26/12 14:02)

| Media | Oggi | Nuovo |
|---|---|---|
| 0 | 8 | 5 |
| 1 | 6 | 4 |
| 2-3 | 5 | 4 |
| 4-6 | 4 | 3 |
| 7-10 | 3 | 3 |
| 11-20 | 2 | 2 |
| 21 o più | 1 | 1 |

`WEEK_BONUS = [[0, 5], [3, 4], [10, 3], [20, 2], [null, 1]]`. L'appunto diceva "20+", ma 20 è già nella fascia 11-20. **Dal 31/12 un premio in più per ogni fascia: 6 / 5 / 4 / 3 / 2**; quelli per chi abbassa la media crescono di conseguenza (gli esempi di R8 sono di prima). Le fasce ora coincidono con i colori di `BASE_TIERS`: ogni colore ha un solo premio.

### ✅ R8. (fatto il 31/12) [S] Premio per chi abbassa la media (27/12 16:56)
- **-1:** 3 volte il premio della media **attuale**, non di quella nuova.
- **-2:** 3 volte il premio della media attuale **più** 2 volte quello della media meno 1.
- Esempi con i premi di R7: da 10 a 9 = 9; da 10 a 8 = 9 + 6 = 15; da 1 a 0 = 12; da 3 a 1 = 12 + 8 = 20.
- Resta la regola che il premio grande si prende solo per una media mai raggiunta prima; altrimenti vale il premio semplice, anche questo sulla media attuale.
- Dove: `offer()` in `js/weekly.js`, i test e gli esempi in `docs/decisioni.md`.

### ✅ R4. (fatto il 31/12) [O] Garanzie dei nuovi giocatori (27/12 11:18, corretto il 29/12 09:40)
- **Tolta** la Leggendaria garantita alla 5ª bustina (`WELCOME_TOP_AT`, `game.topGiven`).
- **Epica garantita alla 5ª bustina**, non più alla 4ª, solo se non ne è ancora uscita una, normale o alternativa (`WELCOME_EPIC_AT`). È sempre in versione normale.
- **Prima si tira normalmente:** se esce una carta più rara dell'Epica resta quella, e la garanzia non serve. Oggi `rollPack` sovrascriverebbe l'ultima carta.
- **La serie senza Leggendarie parte da 90** (`game.dry = 90`), quindi la Leggendaria arriva al massimo alla 10ª bustina. L'appunto del 27/12 diceva 70: vale 90.
- **Bustina garantita (100ª di fila):** prima si tira normalmente. Se esce una Leggendaria, normale o alternativa, resta quella. Solo se non esce, l'ultima carta diventa una Leggendaria **normale**.
- La serie riparte da zero con qualsiasi Leggendaria trovata, anche alternativa o segreta.
- **Non dire ai giocatori** che la serie parte da 90: resta una sorpresa a loro favore. Se un giorno si vendono bustine, ricontrollare le regole degli store sulle probabilità.

### ✅ R5. (fatto il 31/12, da provare con un backup vero e su due telefoni) [O] Azzeramento una volta sola (26/12 12:22)
Si fa al primo avvio della nuova versione, **senza alzare `GAME_VERSION`**, con un segno nel salvataggio per non ripeterlo.
- **Si azzerano:** carte, anche alternative e segreta (`game.alt`), segni "nuova", polvere, conteggi delle bustine aperte, mazzi e battaglie vinte.
- **Non si toccano:** sigarette, impostazioni, media, timer e ritardi, premi della domenica, feste ed eventi già presi.
- **Si ridanno** tutte le bustine già aperte, **meno una per ogni battaglia diversa vinta** (`game.duel.won`), perché rivincendole si riprendono. Le bustine del boss vinte più volte non si tolgono.
- **Conto:** `extra nuove = opened + xOpened + extra − duel.won`, tra 0 e 999. Le bustine del timer in attesa restano com'erano. Poi `opened` e `xOpened` tornano a 0, con `earned` uguale alle bustine del timer in attesa.
- **Non** ridare le 5 di benvenuto: sono già dentro quelle aperte.
- Dopo, valgono le garanzie dei nuovi giocatori (R4): Epica alla 5ª bustina e serie che parte da 90.
- **Messaggio** che spiega cosa è successo e quante bustine sono state ridate.
- Un backup vecchio importato dopo deve essere azzerato allo stesso modo.
- Scrivere un test con un salvataggio di prima.
- **Com'è fatto:** l'azzeramento parte quando si preme "Ricomincia" nel popup, non da solo all'avvio. Un interruttore già acceso scarica prima un backup. Chi non ha ancora aperto bustine non vede niente. Immagine: `anteprime/R5-azzeramento.png`.
- **I popup con un pulsante obbligatorio** ora non si chiudono con Esc né con "indietro" (tutti: feste, domenica, eventi, primo avvio).
- **Colori della potenza ricontrollati con 24 punti:** l'arancione (46) si raggiunge, il massimo è 56. Scegliendo le carte più forti ci arriva un giocatore su tre dopo 10 bustine e quasi tutti dopo 30. Soglie invariate.

### ✅ R6. (fatto il 31/12) [O] Mazzo con un massimo di 24 punti (29/12 09:38)
- **Da 20 a 24 punti** (chiesto il 31/12: con 20 non si fanno mazzi abbastanza rari). I boss passano da 26 a 30. Rifatti i mazzi dalla Fabbrica ai boss; `PROTO` 11. Dove qui sotto si legge 20, ora è 24.
- ✅ **Fatto il 31/12:** costi per rarità e limite in `appsettings.js`, una pillola sola con carte e punti nell'editor (`anteprime/R6-pill-mazzo.png`), carte troppo care spente, `PROTO` 10, mazzi di nemici e boss rifatti e simulati, catalizzatori degli avversari scelti (solo studio, in `catalizzatori.md`).
- **Deciso il 31/12:** niente stato "mazzo che sfora"; i mazzi salvati di prima perdono le carte più care finché rientrano, una volta sola (`fitDecks`).
- ✅ Il nuovo modo di fare i mazzi è spiegato nel popup dell'azzeramento e nella spiegazione "Il tuo mazzo".
Le Comuni oggi sono inutili quasi subito: con il limite diventano ciò che permette di giocare le carte forti.
- Costo per rarità: Comune 1, Non comune 2, Rara 3, Epica 4, Leggendaria 5. Il mazzo resta di 8 carte e non può superare **20 punti**. Le alternative costano come le normali.
- **Attivo subito per tutti**, poi si valuta. Tenere costi e limite in `js/appsettings.js`, così si cambiano o si tolgono facilmente.
- Nell'editor mostrare i punti usati (per esempio 17/20) accanto al numero di carte, e rendere chiaro quali carte non ci stanno più.
- Il limite vale anche in pvp: controllare il mazzo dell'altro e alzare `PROTO` in `js/pvp.js`, così le versioni vecchie non si mischiano.
- Dove: `validDeck()` in `js/duel.js`, editor in `js/ui/duel.js`.
- **Catalizzatori degli avversari (deciso il 31/12):** battaglie 1-4 nessuno, 5-6 uno, 7-8 due, 9 e boss tre, scelti perché aiutino la strategia di quel bot. Si scelgono e si simulano in R6, ma si accendono solo con N3 (il giocatore i suoi non li ha prima).
- **Avversari:** i nemici normali rispettano i 20 punti, i boss ne hanno **un po' di più** (partire da 24 e ritarare). Oggi i boss ne valgono circa 30. Rifare i mazzi in `js/enemies.js` e simulare la difficoltà prima di pubblicare. Rivedere anche le soglie `POWER_TIERS`.
- Nelle simulazioni i mazzi migliori avevano in media 3 Comuni, ma i costi premiano un po' gli estremi (5 Comuni e 3 Leggendarie: 68% di vittorie).

### ✅ R9. (fatto il 31/12) [O] La giornata finisce alle 4 di notte (27/12 08:33)
Le sigarette fumate tra mezzanotte e le 4 contano per il giorno prima.
- Alle 4 si spostano anche: il segno "nuova" sulle carte (oggi alle 6), il boss del giorno, la chiusura della scelta della domenica, feste ed eventi.
- Una sola costante in `js/appsettings.js`, che sostituisce anche `NEW_RESET_HOUR`.
- **Attenzione:** `key()` in `js/util.js` è usata in 9 file e riceve sia momenti reali sia date a mezzanotte (`parse()`, `nextKey()`). Se si sottraggono 4 ore a tutto, le date a mezzanotte slittano al giorno prima. Servono due funzioni distinte: "giorno di un momento" e "chiave di una data".
- `nextMidnight()` e `startOfDay()` vanno spostate allo stesso modo. Provare anche i cambi di ora legale.
- Aggiungendo a mano una sigaretta alle 02:00 nel dettaglio di un giorno, va salvata alla notte **dopo** quel giorno. Nell'elenco degli orari le ore dopo mezzanotte vanno in fondo.
- Al passaggio, le sigarette già registrate tra mezzanotte e le 4 cambiano giorno: non deve partire nessun addebito o rimborso sul timer.
- Controllare i testi che dicono "mezzanotte".

### ✅ R11. (fatto il 31/12) [O] Statistiche e rarità più vicine alla scienza (31/12)
- ✅ **Parte 1 fatta il 31/12 (v260):** fonti in `fonti/oehha.tsv`, foglio, regole di calcolo, rarità, `PROTO` a 9, tre carte cambiate nei mazzi degli avversari.
- ✅ **Parte 2 fatta il 31/12 (v261):** la scheda "i" mostra, per i valori messi a mano, le classificazioni ufficiali, il valore della regola, il motivo e il link. Anteprima: `anteprime/R11-scheda-i.png`.
**Proposta completa in [proposta-statistiche.md](proposta-statistiche.md)**: regola, carte che cambiano, fonti.
- **Deciso:** 8 Leggendarie, le più forti nel set: Cadmio, Arsenico, Nicotina, Acrilonitrile, Formaldeide, Monossido di carbonio, Cromo, Acroleina. Benzene e 1,3-Butadiene diventano Epiche. Le probabilità di R1 restano uguali.
- **Deciso:** le statistiche seguono le fonti; quando un valore è messo a mano, la scheda "i" mostra comunque la classificazione ufficiale, il motivo e la fonte.
- **Deciso:** si segue la proposta, quote comprese (32 / 31 / 25 / 15 / 8).
- ✅ **Fonti mancanti trovate il 31/12.** Aflatossina B1 resta a 4 e Nicotina a 3 in Cuore; l'Ammoniaca passa da 1 a 0 in Dipendenza, perché la fonte europea la smentisce.
- **Ordine:** ricontrollare i valori sulle fonti, poi foglio e rarità, poi i mazzi degli avversari (R6). Esce prima dell'azzeramento (R5), con R6.
- Dove: `data/sostanze.tsv`, `tools/build-cards.mjs`, `js/ui/cardinfo.js`, README e `docs/decisioni.md`.

### Effetto sui tempi dell'album
Simulazione rifatta il 31/12 con R1, R2 e R4. **Da rifare con i prezzi nuovi di R2** (qui erano 10 / 40 / 160 / 1.000 / 2.000: serviranno un po' più bustine). Bustine per finire l'album (valori mediani, tenendo da parte la polvere finché basta per tutte le carte mancanti):

| | Polvere solo in carte | Comprando anche tutti i catalizzatori (2.500) |
|---|---|---|
| 111 carte | **circa 270** (3 mesi a 3 al giorno) | **circa 300** (3 mesi e mezzo) |
| 60 carte | circa 140 (un mese e mezzo) | circa 180 (2 mesi) |

- Oggi sono circa 240 per 111 carte. Per il set da 60 le quote di rarità sono ipotizzate: 16 / 16 / 15 / 10 / 3.
- Con le rarità di R11 (8 Leggendarie) diventano circa 305 e 345 per 111 carte.
- **Rifatta il 31/12** con R11, R1, R4 e i premi della domenica a 6 / 5 / 4 / 3 / 2. Obiettivo: **non più di 3 mesi**. Giorni per chi resta a 10 al giorno, senza boss e con il boss vinto ogni giorno:

| Prezzo di una carta | Bustine | Senza boss | Con il boss | Con i catalizzatori (2.250) |
|---|---|---|---|---|
| 16 doppioni, Leggendaria 8 (R2) | 337 | 130 | 91 | 147 / 104 |
| 12 e 6 | 297 | 114 | 80 | 133 / 94 |
| 10 e 5 (oggi) | 275 | 105 | 74 | 126 / 88 |
| 8 e 4 | 250 | 97 | 67 | 116 / 81 |

- La prima Leggendaria arriva in media alla 9ª bustina.
- A fine album (111 carte) si hanno in media 14 carte neon diverse su 25, e il 41% dei giocatori ha la segreta (con la segreta a 0,16%, prima dell'aumento).

</details>

---

<details open>
<summary><h2>6. Nuove funzioni</h2></summary>

### ✅ N5. (fatto il 31/12, da confermare con le immagini) [S] 👁 Scorrere tra i giorni nel dettaglio del calendario (26/12 21:28)
Nel dettaglio di un giorno, trascinando a destra o a sinistra si passa al giorno prima o dopo. L'ideale è un vero carosello (`js/ui/rail.js` fa già qualcosa di simile per le carte). Non si va oltre oggi. Attenzione a non confonderlo con il gesto che chiude il foglio.

### ✅ N6. (fatto il 31/12, da confermare con le immagini) [S] 👁 Quante carte corrispondono a ogni filtro (28/12 08:17)
Nel menu dei filtri mostrare, accanto a ogni voce, quante carte la rispettano. Da vedere come viene. Il numero **tiene conto degli altri filtri attivi**: dice quante carte si vedrebbero scegliendo quella voce.

### ✅ N1. (fatto il 31/12 con lo stile Neon e le probabilità di oggi alla 5ª carta, stile confermato) [O] Carte alternative (26/12 12:16)
Versione alternativa ("reverse") di Epiche e Leggendarie: stesse statistiche, aspetto diverso.
- **Probabilità (da cambiare, deciso il 31/12):** Epica neon 4% e Leggendaria neon 1% alla 5ª carta, un quarto alla 4ª (1% e 0,25%; l'Epica neon era 5% e 1,25%). ✅ Nell'app con R1. Non vale più la regola "un quinto delle normali". Tabella completa in R1.
- **Possono uscire anche nelle prime 5 bustine** di un nuovo giocatore.
- **Non si comprano** con la polvere: escono solo dalle bustine. (L'appunto diceva "costa il doppio": superato.) ✅ Dal 1/1/2027 si creano, ma solo a espansione finita: vedi "Polvere" in [decisioni.md](decisioni.md).
- **Doppioni** contati a parte; danno il **doppio** della polvere (Epica 128, Leggendaria 512).
- **Non sbloccano** la carta normale, ma si possono giocare anche senza averla. In un mazzo ci sta **una sola** delle due versioni.
- **Contatori separati:** per l'album contano solo le normali. Delle alternative si mostra solo quante ne hai, senza totale.
- **Nessuno slot vuoto:** quando ne trovi una compare accanto alla normale, con una sigla come 75B.
- L'avversario in pvp vede la versione che usi: il QR deve portarla, quindi alzare `PROTO`.
- La tabella delle probabilità le mostra come rarità a parte.
- 👁 **Aspetto e nome:** preparare più stili diversi, solo in CSS e SVG, e mostrare gli screenshot all'utente, che sceglie il migliore. Il nome si decide insieme allo stile. Spunti: Fluorescenti (sfondo scuro, colori accesi), Negativi (colori invertiti), Cristalli, stile 3D (S2). Provarli nel tema chiaro e scuro, piccoli e grandi.
- **Simbolo della rarità (deciso il 31/12):** le Epiche alternative hanno **due simboli delle Epiche** vicini, le Leggendarie alternative **due simboli delle Leggendarie**. (Tre simboli sono della carta segreta, N2.) Vale nella tabella delle probabilità e ovunque appaia la rarità.
- **Nel codice:** `game.coll` usa numeri come chiavi in molti punti (`ownedIds`, `validDeck`, `ownedCount`). Conviene un elenco a parte, per esempio `game.alt`.

### ✅ N2. (fatto il 31/12, effetto "Specchio" confermato, con la sola molecola R) [O] Carta segreta
- Una sola per set, sulla carta più importante. È la più rara e non si compra con la polvere.
- Stesse statistiche della normale, stesse regole delle alternative per mazzo e contatori.
- Nessun indizio nell'album finché non si trova.
- **Simbolo della rarità (deciso il 31/12):** **tre simboli delle Leggendarie** vicini, nella tabella delle probabilità (con la percentuale) e ovunque appaia la rarità.
- **Probabilità (da cambiare, deciso il 31/12):** 0,2% alla 5ª carta e 0,05% alla 4ª, cioè 1 bustina su 400 (era 1 su 500). La trova circa il 63% dei giocatori entro 400 bustine. ✅ Nell'app con R1. Tabella completa in R1.
- **Set 1 (confermata):** (R)-nicotina, la forma speculare della nicotina, rara anche in natura. Sigla 80R, disegno della nicotina girato.
- **Disegno della 80R (deciso il 31/12):** si vede solo la molecola R, al centro, con legami normali: niente immagine riflessa e niente legame a cuneo.
- **Testi:** nome, descrizione e curiosità della 80R nelle tre lingue. Nel tabacco la nicotina è quasi tutta nella forma S.
- 👁 Deve avere anche un **effetto particolare**, che nessun'altra carta usa: proporre alcune versioni con screenshot.
- Se esce quando scatta una garanzia (R4), resta lei.
- **Proposta per i set futuri:** ogni segreta nasconde una curiosità scientifica vera.

### ✅ N3. (fatto il 31/12, acceso con l'azzeramento) [O] Catalizzatori: 3 effetti passivi per il mazzo (24/12 22:15)
**Proposta pronta in [catalizzatori.md](catalizzatori.md)**: 15 catalizzatori, cioè 9 effetti e 6 regole che valgono per tutti e due, con testi, prezzi e prove. **Deciso il 31/12: niente effetti basati sulla rarità**, solo sulla statistica chiave o su tutte le carte, e più regole simmetriche. Almeno 15 per questo set, nessun limite di regole per mazzo, Assuefazione conta tutta la partita.

**Ogni mazzo ha i suoi catalizzatori** (deciso il 31/12), così ogni mazzo ha la sua strategia: fino a 3 effetti passivi, comprati una volta con la polvere e usabili in tutti i mazzi. **Ogni espansione ha i suoi, che si comprano solo con la sua polvere** (deciso il 31/12). Schermate proposte: `anteprime/N3-catalizzatori.png`. **Escono insieme all'azzeramento (R5).**

**I 15 della prima versione.** "Vittorie": quante partite vince chi ha solo quell'effetto contro chi non ne ha (senza effetti: 50%), con i giocatori che ragionano (±1,5). **Rifatti il 31/12** con le statistiche di R11 e i mazzi da 24 punti. Nessuno costa più di 200.

*9 effetti (1.150 polvere)*

| Nome | Cosa fa | Vittorie | Prezzo |
|---|---|---|---|
| **Inalazione** | In difesa, i tuoi Polmoni valgono +1. | 55% | 50 |
| **Combustione** | Le tue carte hanno +1 nei primi 5 turni. | 57% | 50 |
| **Bioaccumulo** | Le tue carte hanno +1 negli ultimi 5 turni. | 59% | 100 |
| **Filtro** | In difesa, il Cancro di chi ti attacca vale 1 in meno. | 57% | 150 |
| **Dose soglia** | In attacco, il tuo Cancro e i tuoi Polmoni a 1 o 2 valgono 3. | 53% | 100 |
| **Latenza** | Con Cancro, un punto in meno è un pareggio. | 56% | 150 |
| **Reazione a catena** | Dopo 2 turni vinti di fila, le tue carte hanno +1 finché vinci. | 56% | 150 |
| **Miscela** | La prima volta che attacchi con una statistica, +1. | 58% | 200 |
| **Residuo** | Il primo piatto che perdi ti ridà la tua carta. | 59% | 200 |

*6 regole (850 polvere)*: valgono per tutti e due, ma nell'app non si scrive: basta la descrizione. Tra due mazzi uguali si resta al 50%: premiano chi ci costruisce il mazzo.

| Nome | Cosa fa | Prezzo |
|---|---|---|
| **Emivita** | La partita dura 12 turni. | 100 |
| **Equilibrio** | Le parità le vince chi difende. | 150 |
| **Respiro** | Si attacca un turno a testa. | 100 |
| **Saturazione** | Il Cancro vale al massimo 4. | 150 |
| **Assuefazione** | Non si attacca con la stessa statistica più di 2 volte di fila (un'altra statistica la sblocca). | 200 |
| **Ormesi** | Un 1 batte un 5. | 150 |

Per tutti: uno 0 resta 0 e niente supera 5. In tutto 2.000 polvere.

**Apnea è in riserva** (deciso il 31/12: "Con Polmoni, un punto in meno è un pareggio", 150): entra al posto di un altro effetto, se uno non convince. Provata anche fusa con Latenza: troppo forte (circa 70%).

*Catalizzatori degli avversari*

| Battaglia | Avversario | Catalizzatori |
|---|---|---|
| 1-4 | Griglia, Catrame, Profumieri, Aldeidi | nessuno |
| 5 | La Famiglia N | Filtro |
| 6 | Il Gruppo 1 | Latenza |
| 7 | La Fabbrica | Dose soglia, Inalazione |
| 8 | I Metalli Pesanti | Bioaccumulo, Filtro |
| 9 | La Nube | Inalazione, Dose soglia, Latenza |
| Boss | Don Ciminiera | Combustione, Inalazione, Filtro |
| Boss | Baronessa Nicotina | Assuefazione, Latenza, Dose soglia |
| Boss | Lord Posacenere | Filtro, Dose soglia, Latenza |
| Boss | Conte di Montecicco | Bioaccumulo, Ormesi, Dose soglia |

**Da fare, in ordine**
1. ✅ Lista confermata: 15, senza Apnea.
2. ✅ Simulazioni rifatte ed effetti indeboliti: ora tutti tra 53 e 59%, nessuna terna sopra l'80%.
3. ✅ Scelti di nuovo i catalizzatori degli avversari che usavano Apnea.
4. Metterli nell'app, spenti con un interruttore fino all'azzeramento (R5):
   - ✅ parte 1 (31/12): motore (`js/catalysts.js`, `hand.js`), dati salvati e acquisto, avversari, sfida tra due telefoni, test. L'interruttore è `CATALYSTS_ON` in `js/appsettings.js`;
   - ✅ parte 2 (31/12): lista in file da 3, editor del mazzo, battaglia, sfida tra due telefoni. Immagini: `anteprime/N3-schermate.png` e `anteprime/N3-battaglia.png`;
   - ✅ acceso con R5. Resta da provare su due telefoni veri.

**Deciso**
- I 3 slot sono aperti da subito: il limite è non avere ancora comprato gli effetti.
- Prezzi diversi, nessuna rarità. I più complicati costano di più.
- Circa 10-15 per espansione, **non simmetrici**: ogni espansione punta su alcune statistiche.
- Le statistiche non superano mai 5, nemmeno con gli effetti.
- Niente sinergie basate sulle famiglie delle carte: diventerebbero troppe (oggi 16, forse 35-40).
- **Tipo della carta:** è la statistica più alta; con due o più pari la carta ha tutti quei tipi. Nel set 1: 71 Cancro, 36 Polmoni, 6 Riproduzione, 5 Cuore, 4 Dipendenza. Quindi il set 1 regge solo effetti su Cancro e Polmoni. Due carte hanno tutto a 0 e non hanno tipo.
- **Si usa solo il tipo**, non la forma della carta (una, due o più statistiche, carta debole o estrema): scartata.
- **Primo effetto:** non regalato, ma a costo molto basso.
- **Costo totale** per espansione: circa **2.500** polvere, cioè circa 80 bustine ad album pieno. Prezzi indicativi da 50 a 500.

<details>
<summary>Prime proposte (24/12), superate dalla lista qui sopra: nomi e percentuali sono vecchi</summary>

**Effetti proposti e risultati.** Un effetto contro nessuno, mazzi della stessa rarità, senza il limite di 20 punti. Senza effetti si vince il 50%.

| Effetto | Vittorie |
|---|---|
| +2 alla seconda stat più bassa (tra quelle sopra 0) | 94% |
| +2 Dipendenza a chi non ce l'ha / minimo 2 | 88% |
| +1 Dipendenza | 84% |
| Minimo 1 a tutte le stat | 83% |
| +1 alla stat più alta | 79% |
| +1 a tutte dal turno 16 | 79% |
| +1 a una stat (tranne Dipendenza) | 66-71% |
| Vinci le parità di una stat (tranne Dipendenza) | 59-63% |
| Primo pareggio: ritocca a te | 60% |
| Con una stat pareggi anche con -1 | 52-60% |
| +1 a tutte nei primi 3 turni | 58% |
| Leggendarie avversarie: -1 alla stat più alta | 55% |
| Perdi un piatto di 4 o più: riprendi una carta | 51% |
| +1 contro 2 rarità in più / con 2 carte in mano / dopo una serie di 3 avversaria | 49-51% |

Dalla lista originale manca il test di: le carte con 1 o 2 in una stat valgono il doppio.

- Obiettivo proposto: 55-60% per effetto. Indebolire quelli sopra il 75% e rifare le prove con il limite di 20 punti.
- "Due carte in mano" scatta di rado: la mano torna a 3 finché c'è il mazzo.
- "+1 a tutte le carte Cancro" toccherebbe quasi due carte su tre: meglio restringerlo.

**Combo proposte.** Per ogni strategia, un effetto che crea una situazione e uno che la sfrutta:
- **Pareggi:** pareggi con -1 + ritocca a te + riprendi una carta dal piatto.
- **Versatile:** +1 se attacchi con una stat diversa dall'ultima + un bonus alle carte con due tipi.
- **Piatto ricco:** quando vinci un piatto, +1 alla carta successiva.
- **Sacrificio:** quando perdi una Comune, la prossima carta ha +1. Con il mazzo a 20 punti le Comuni ci sono sempre.

**Nomi proposti:** Equilibrio (vinci le parità), Combustione (primi 3 turni), Bioaccumulo (ultimi turni), Dose soglia (valore minimo), Residuo (riprendi una carta), Antidoto (-1 alle Leggendarie avversarie), Reazione a catena (bonus dopo una vittoria).

</details>

### ✅ N4. (fatto il 31/12 con le regole di oggi per i mazzi: il mazzo va rivisto con R6; disegno confermato) [O] Nuovo boss: il conte di Montecicco (26/12 15:08)
- **Quarto boss** nella rotazione giornaliera: `BOSSES` in `js/enemies.js`. La rotazione usa la lunghezza dell'elenco, quindi si adatta da sola.
- Servono nome, descrizione e disegno nello stile degli altri, più i testi in tre lingue.
- Il mazzo va scelto dopo R6, con il limite di punti dei boss, e simulato perché abbia la stessa difficoltà degli altri tre.

</details>

---

<details open>
<summary><h2>7. Da provare o studiare</h2></summary>

### S1. [S] 👁 Trascinare le carte mentre si apre una bustina (25/12 16:47)
Provare se è piacevole muoverle con il dito, come nella collezione. Da valutare insieme ad A1: il tocco ovunque per andare avanti e il tener premuto usano lo stesso gesto.

### ✅ S3. (fatto e confermato il 31/12) [S] 👁 Effetto dei pulsanti quando si premono (26/12 16:48)
**Deciso il 31/12:** un effetto solo, semplice e naturale, uguale per tutti i pulsanti. Quando si preme il pulsante diventa appena più piccolo e l'ombra si accorcia; quando si lascia torna su con un rimbalzo leggero. I pulsanti senza ombra si rimpiccioliscono e basta.

### ✅ S8. (fatto il 1/1, da provare sul telefono) [O] 👁 Icone in basso che si muovono davvero (31/12)
Scelte dopo averle provate (`anteprime/S8-icone.html`):
- **Tracker (A):** si stringe solo l'anello esterno, il centro resta fermo.
- **Bustine:** resta com'era (tutta l'icona si stringe e rimbalza).
- **Collezione (B):** le carte si chiudono a mazzetto, poi si aprono a ventaglio.
- **Sfida (A):** le spade si aprono e si colpiscono.

### S4. [S] Rivedere il pvp schermata per schermata (25/12 11:01)
Dopo B8 e B9, passare tutte le schermate della sfida tra due telefoni e fare un elenco di cosa non va, con le immagini. Provarla su due telefoni veri, anche in lingue diverse.

### S2. [O] 👁 Molecole a palline e bastoncini in 3D per le alternative (26/12 15:14)
Un prototipo dello stile 3D come immagine delle carte alternative. Verificare che si legga anche sulle carte piccole e quanto pesa nell'album.
- **Servono dati nuovi:** `data/molecole.json` ha solo coordinate piatte e senza la maggior parte degli idrogeni. PubChem offre anche strutture 3D: in `tools/fetch-molecules.mjs` la richiesta usa `record_type=2d`. Bastano le 25 Epiche e Leggendarie, in un file a parte.
- **9 carte su 25 sono un solo atomo** (n. 17, 28, 31, 36, 38, 70, 79, 108, 109): niente bastoncini. Per loro serve un'altra idea, per esempio una sfera lucida o un piccolo reticolo di atomi.
- **Prove consigliate:** nicotina (n. 80), benzene (n. 21), benzo[a]pirene (n. 25, la più grande con 20 atomi), monossido di carbonio (n. 33, la più piccola con 2) e cadmio (n. 31, un atomo).
- Disegnarle in SVG con sfumature, ferme: niente librerie 3D. I colori degli atomi possono seguire quelli usati di solito in chimica (carbonio grigio, ossigeno rosso, azoto blu).

### S5. [O] Partita già decisa: regola dei vantaggi (25/12 19:09)
Deciso di **non** chiudere la partita in anticipo. Va studiata una regola che tenga vivi gli ultimi turni, dando a chi è sotto una possibilità di recupero.
Dato utile: ogni turno sposta la differenza di carte al massimo di 2. Una partita è già decisa quando il vantaggio supera `2 × turni rimasti + carte nel piatto`. Per prima cosa misurare quanto spesso succede e a che turno.

### S6. [O] Psicologia dello smettere di fumare (26/12 15:13)
Ricerca su cosa aiuta davvero, con fonti affidabili, per proporre meccaniche nuove e controllare quelle attuali. Guardare anche i rischi: premi che spingono a non registrare le sigarette, senso di colpa dopo una ricaduta.

### S7. [O] Cosa serve per pubblicare l'app (26/12 15:48)
Ricerca, da confermare con un professionista per la parte legale:
- **GDPR:** cosa cambia se l'app registra un dato sulla salute. Oggi i dati restano solo sul telefono, senza server.
- **Salute:** se può essere classificata come app di salute o dispositivo medico, e quali frasi evitare.
- **Store:** come pubblicare una PWA, costi, età consigliata, regole sulle probabilità.
- ✅ **Caratteri (fatto il 1/1/2027):** Nunito è incluso nell'app (`fonts/`), non più caricato da Google Fonts: nessun telefono contatta Google e funziona anche offline.

</details>

---

<details>
<summary><h2>✅ 8. Pulizia</h2></summary>

- ✅ **P1.** (fatto il 30/12) [H] Nel `README.md` il link a `Tracker collezione di carte.md` è rotto: il file sta in `docs/`.
- ✅ **P2.** (fatto il 30/12) [H] `pack-dopo-320.png` e `pack-dopo-390.png` nella cartella principale sono screenshot di prova: **cancellarli** (confermato).
- ✅ **P3.** (fatto il 30/12) [S] `tools/build-cards.mjs` ha quote di rarità fisse per 111 carte e mette la FDA come fonte su ogni carta, sbagliato per le sostanze che la FDA non elenca. Va sistemato prima del secondo set.

</details>

---

<details>
<summary><h2>Decisioni che si prendono strada facendo</h2></summary>

Tutto il resto è deciso. Queste si scelgono guardando le prove:

1. ✅ Stile, nome e simbolo delle carte alternative (N1): Neon.
2. ✅ Effetto particolare della carta segreta (N2): Specchio, con la sola molecola R.
3. ✅ Punti dei boss (R6): 30.
4. ✅ Punti del mazzo (R6): 24, non 20.
5. Quali catalizzatori fare (N3): i 15 di [catalizzatori.md](catalizzatori.md), scelti per ogni mazzo. I valori si ricontrollano dopo R6.

</details>
