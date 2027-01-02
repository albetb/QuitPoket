# Animazioni

L'inventario di tutte le animazioni dell'app, schermata per schermata: come sono fatte, cosa ricontrollare, e le regole di
ombre e trascinamento. Quando un'animazione cambia si riscrive la sua riga. Le regole generali (cosa costa, cosa no) sono in
[.claude/rules/prestazioni.md](../.claude/rules/prestazioni.md); qui sotto c'è la lista di controllo che ne viene fuori.

## Come si controlla un'animazione

- **Muove solo `transform` e `opacity`?** Sono le uniche due proprietà che il browser anima senza ricalcolare
  l'impaginazione né ridisegnare. `width`, `height`, `top`, `margin` ricalcolano l'impaginazione a ogni fotogramma;
  `box-shadow`, `filter`, `background`, `mask`, `color` ridisegnano l'elemento a ogni fotogramma.
- **Quanto è grande quello che si ridisegna?** Un'ombra animata su un pulsante costa poco; un gradiente a tutto
  schermo che cambia a ogni fotogramma costa molto.
- **Quante volte c'è?** Un'animazione che gira su ogni carta della griglia pesa 111 volte.
- **Animazione a classe** (`.go`, `.bump`, `.pulse`…): la classe va tolta a fine animazione, altrimenti riparte
  quando la tab torna visibile.
- **Animazioni infinite**: girano anche quando nessuno le guarda (dialog aperto sopra, elemento fuori schermo).
  Vanno fermate quando non servono.
- **"Riduci animazioni"**: `base.css` spegne tutte le animazioni e transizioni CSS con `!important`, ma **non** quelle
  in JavaScript (Web Animations, `element.animate`): quelle devono controllare `still()` da sole. `still()` sta in
  `drag.js`, insieme agli altri pezzi comuni a tutto quello che si muove a mano o vola: `share` (la frazione di strada
  di un fotogramma), `clamp` e `MOVE` (gli 8 px tra tocco e trascinamento). Non ricopiarli in un modulo nuovo.
- **Come misurare**: per sapere se una modifica ha rallentato qualcosa, `npm run perf` ([prestazioni.md](prestazioni.md)):
  confronta le animazioni con l'ultimo commit. Per capire perché, a mano: Chrome DevTools → Performance (registrare un'apertura di bustina o un turno di battaglia),
  Rendering → "Paint flashing" (in verde quello che si ridisegna). Meglio su un telefono vero e lento, con
  `chrome://inspect`. In Chrome headless le animazioni CSS avanzano, ma la fluidità non si giudica; si contano però
  gli eventi della traccia (`Tracing.start` con `devtools.timeline` via DevTools Protocol) al secondo: `Paint`
  (ridisegno), `RasterTask` (pixel ricalcolati), `UpdateLayoutTree` (stile), `Layerize`. Togliendo un pezzo alla
  volta con un foglio di stile di prova si trova chi costa. Misurare dopo che la pagina si è assestata: i primi
  secondi dopo il caricamento sono pieni di raster che non dipende dalle animazioni.
- **Spostato da JS a ogni fotogramma** (`translate`, `scale`… in `requestAnimationFrame`): senza `will-change` Chrome
  ricalcola i pixel a ogni nuova dimensione. `will-change: transform` solo mentre si muove (classe `.held`), non
  sempre: sulla bustina, che ondeggia già con un'animazione CSS, peggiorava (ridisegno a ogni fotogramma).
- **Due animazioni della stessa proprietà sullo stesso elemento** (un'entrata con opacità e un respiro infinito con
  opacità): Chrome non le dà al compositor e le fa tutte e due sul thread principale, anche dopo che la prima è
  finita. Metti la seconda su un elemento dentro. Per trovarle: traccia con la categoria `blink.animations`, gli eventi
  `Animation` hanno `compositeFailed` (64 = animazioni incompatibili, 8192 = proprietà non supportata).
- **Un `filter` sopra qualcosa che si muove** (drop-shadow su un gruppo di scintille, grigio su uno slot con la carta
  che ondeggia) viene riapplicato a ogni fotogramma: va messo sull'elemento fermo, o sostituito da un disegno fisso.

Legenda della colonna **Stato**: ok = solo transform/opacity, niente di sospetto; **controllare** = c'è qualcosa
che costa o che può andare a scatti; *da provare* = mai vista su un telefono vero.

## Inventario

### Generali

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Schermata di avvio. Primo fotogramma: verde piatto e icona, come la schermata del telefono; dopo 0,1 s, se c'è ancora da aspettare (classe `.in`), si dissolvono dentro gradiente, reticolo, velo scuro ed etichetta (0,35 s); se l'attesa passa 1 s l'icona respira. Uscita (`.out`): il telo sale in 0,34 s finché il suo bordo è quello della fascia (stessa pendenza e stesso gradiente, spostato in px), poi in 0,1 s svanisce e lascia vedere l'etichetta del titolo; a 0,43 s è tolto con un timer (non `animationend`). Mentre copre, la pagina sotto non si impagina (`content-visibility`): ripaga il tempo del suo disegno. Senza uscita animata se non è mai stata disegnata, con la pagina nascosta o con "riduci movimento" | `index.html` `#splash` (stile, disegno e script in linea, prima dei fogli di stile, che per questo stanno nel `body`, richiesti in anticipo con `preload` nel `head`: un foglio nuovo va in tutti e due i posti); `main.js` chiama `splash.leave()` e apre i popup in `splash.then()` | CSS, solo transform e opacity: transizioni per l'entrata (se l'app è pronta a metà tornano indietro da dove sono), animazioni per l'uscita. Se cambiano la fascia (`.banner::before`) o l'icona, va cambiata anche qui | da provare |
| Apertura dei pannelli dal basso | `base.css` `dialog[open]` (`up`), velo `::backdrop` (`veil`) | CSS, transform, 0,34 s, `cubic-bezier(.32,.72,0,1)`: il pannello sale intero e opaco da sotto lo schermo, il velo dietro si dissolve insieme. Su schermo largo `popin` | da provare |
| Chiusura di ogni dialog | `sheet.js` (avvolge `dialog.close()` e `showModal()`) | Web Animations, 0,26 s, `cubic-bezier(.4,0,.85,.4)`: il pannello scende fuori dallo schermo, il popup si rimpicciolisce e sfuma, quello a tutto schermo sfuma; il velo sfuma insieme. Durante l'uscita il dialog ha `data-closing`, non prende tocchi né tasti (`deaf()`, non `inert`, che ricalcola lo stile di tutto il dialog) e `.open` è falso; si chiude davvero (e arriva l'evento `close`) alla fine, con un timer. Esc e il gesto indietro vanno allo stesso modo. Il pannello trascinato via usa `closeNow` | da provare |
| Sfumatura in alto e in basso nei pannelli dal basso e nei popup che scorrono | `base.css` `dialog::before`/`::after` (`edge`) | CSS, opacity legata allo scorrimento (`animation-timeline: scroll()`), negli ultimi 28 px da ogni lato; solo sui pannelli che scorrono (`.scrolls`, messa da `sheet.js`): sugli altri, spente, facevano perdere fotogrammi a ogni tocco | da provare |
| Apertura dei popup | `base.css` `dialog.pop[open]` (`popin`) | CSS, transform + opacity | ok |
| Apertura del menu dei filtri (Rarità, Effetti) | `album.css` `.fmenu` (`fmenu`), creato da `ui/filters.js` | CSS, transform + opacity, 0,22 s; il menu nasce all'apertura e sparisce alla chiusura (niente classe da togliere) | ok |
| Pulsante dei filtri che diventa attivo | `album.css` `.fb` | transizione di `background-color` e `box-shadow`, 0,2 s, su tre pulsanti | ok (piccoli, solo al tocco) |
| Apertura delle schermate intere (battaglia, apertura, creazione) | `packs.css` `dialog.full[open]` (`fadein`) | CSS, opacity. Dietro non c'è sfocatura (`dialog.full::backdrop` in `base.css`), e quando la schermata è salita la pagina sotto è nascosta (`html.covered`, messa da `sheet.js` 280 ms dopo l'apertura e tolta all'inizio della chiusura): non si disegna, e le sue animazioni infinite non costano | ok. La pagina sotto si nasconde con `visibility`, non con una regola `.views *` sotto la classe di `html`, che ricalcolerebbe lo stile di tutto il documento a ogni apertura e chiusura |
| Pressione di un pulsante, la stessa per tutti: premuto si rimpicciolisce (70 ms) e la sua ombra si accorcia al 40%, lasciato torna con un piccolo rimbalzo (260 ms). Il lato lungo perde circa 5 px, mai meno dell'1,5% né più del 6% (tondi piccoli .94, pulsanti medi circa .97, larghi .985). La discesa finisce sempre, così si vede anche un tocco brevissimo. Si annulla se il dito si sposta (8 px) o la pagina scorre. Fatti salvi: carte, bustina, veli della battaglia, tab (hanno la loro), pulsanti disabilitati, bloccati o già scelti; niente con "riduci movimento". Un tocco sul bordo, che il pulsante rimpicciolito non coprirebbe più, arriva lo stesso | `ui/press.js` (`PRESS`: tutti i valori; nessuna regola `:active` di scala nel CSS) | Web Animations su `scale` (si somma ai `transform`, come quello di `.sb`), solo sul pulsante premuto. L'ombra cambia di colpo, non è animata: animata si ridipinge a ogni fotogramma e porta anche `scale` sul thread principale, fermo proprio dopo un tocco. È ricavata da quella che ha (`shorter`: restano quelle interne e gli anelli) | da provare (soprattutto iPhone) |
| Catalizzatori che hanno agito nel turno, o che si accendono per restare accesi (Combustione, Bioaccumulo, Reazione a catena, Assuefazione): il loro simbolo sotto il nome pulsa una volta (fino a 1,45, 620 ms). Niente con "riduci movimento" | `ui/fight.js` `lightCats` | Web Animations su transform, al massimo 6 simboli piccoli | da provare |
| Pressione di una tab in basso: ogni icona ha il suo movimento. Tracker: si stringe solo l'anello esterno (380 ms). Bustine: tutta l'icona si stringe e rimbalza (320 ms). Collezione: le carte si chiudono a mazzetto e si aprono a ventaglio (520 ms). Sfida: le spade si aprono e si colpiscono (480 ms). Non sulle tab disattivate, né con "riduci movimento" | `ui/tabs.js` (`MOVES`), livelli `.ti` in `index.html` | Web Animations, transform, su `pointerdown`. Ogni parte che si muove è un SVG suo (`data-p`): li muove la scheda grafica; dentro un SVG solo girerebbero sul thread principale. Da ferme la parte dietro è ritagliata da una maschera; in movimento (`.go`) la maschera si toglie e quella davanti ha un fondo del colore della barra | da provare |
| Barra delle tab che si nasconde durante l'apertura | `base.css` `.tabs` | transizione di transform | ok |
| Cambio di tab: la pagina nuova entra dal lato della sua tab (28 px, 220 ms, con dissolvenza), la vecchia sparisce subito. L'etichetta in alto è ferma sul bordo sinistro e non segue la direzione: il nome entra sempre da sinistra (18 px, ritagliato dall'etichetta) mentre lei si allunga o si accorcia dalla larghezza vecchia alla nuova, negli stessi 220 ms; se si cambia tab a metà, riparte dalla larghezza di quel momento. Piccola e breve perché si vede a ogni cambio; anche quando l'app cambia tab da sola (una bustina arrivata, "Apri" dopo una battaglia); niente con "riduci movimento". Le pagine stanno in `.views`, con `overflow-x: clip`: senza, una pagina che entra da destra allarga il documento di 28 px e sul telefono la barra in basso salta. Il `clip` di `body` non basta: passa alla finestra, dove non tiene. In più la barra ha un suo livello (`will-change`) | `main.js` `tabMotion` | Web Animations su transform e opacity; solo l'etichetta anima `width` (`stretchTag`): è un elemento piccolo, e una scala schiaccerebbe angoli e nome | da provare (soprattutto la Collezione, che costruisce la griglia all'apertura) |
| Ombre degli oggetti di gioco | `sun.js`, `card.css` | vedi "Ombre" sotto | da provare (soprattutto lo scorrimento dell'editor del mazzo) |
| Interruttori | `base.css` `.switch` | transizione di background e transform | ok |
| Pannelli trascinabili per chiuderli | `js/ui/sheet.js` | trascinamento, poi transizione; a fine corsa un timer, non `transitionend` | ok |
| Alone colorato dietro le schermate (`--glow`) | `card.css` `.glow`, `reveal.js` `glowIn` | il colore cambia subito, l'alone appare e sparisce con una transizione di `opacity` (classe `.glowing`) | ok. Il colore non va in transizione dentro il gradiente: ridisegnerebbe tutto lo schermo |

### Tracker

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Anello del timer | `tracker.css` `#ring` | transizione di `stroke-dashoffset` e `stroke` | ok (SVG piccolo) |
| Secondo anello, sopra la media | `tracker.css` `#over`, `tracker.js` | transizione di `stroke-dashoffset` di due cerchi (bordo e rosso scuro); tornato a 0 (Annulla) si nasconde dopo il rientro (`visibility` ritardata di 0,5 s) | ok (SVG piccolo), da provare |
| Barre del grafico | `tracker.css` `.bar i` | transizione di `height` | ok: ricalcola l'impaginazione, ma solo quando cambiano i dati e su pochi elementi; con `scaleY()` gli angoli arrotondati si schiaccerebbero |
| Numeri che scorrono: risparmi (centesimo per centesimo), media della settimana (un decimale alla volta), tempo alla prossima bustina (minuto per minuto, nel tracker e nella tab Bustine) e la sua barra | `js/ui/roll.js` (`roll`), usato da `tracker.js` e `packs.js` | JS in `requestAnimationFrame`, un solo orologio per tutti: quello che cambia scorre insieme e finisce nello stesso momento. 450 ms (`ROLL_MS`), uscita morbida; a ogni cambio riparte dal valore mostrato e dura quanto restava + 120 ms (`ROLL_MORE`), mai più di 900 ms (`ROLL_MAX`): 200 tocchi di fila non si sommano. Il primo disegno, la pagina nascosta e "riduci movimento" vanno subito al valore. Le cifre sono `tabular-nums` (non ballano); la misura per far stare il numero nel riquadro (`fitTop`) si fa solo all'inizio (sul testo più lungo fra prima e dopo) e alla fine, mai a ogni fotogramma. La barra cambia `width` (impaginazione a ogni fotogramma, ma su un elemento piccolo) | da provare |
| Pulsante "+1" che pulsa al tocco | `tracker.css` `.pulse` (`smokepop`) + `tracker.js` | CSS a classe, transform; la classe si toglie a fine animazione | ok. Si chiama `smokepop` perché `pop` è di `fight.css`, che vincerebbe |
| Dettaglio di un giorno: passare al giorno prima o dopo. Il giorno vicino segue il dito ed entra; si passa oltre il 22% della larghezza o con un lancio (0,4 px/ms), un lancio all'indietro annulla; oltre oggi la riga cede al 30%. Anche con le freccine e le frecce della tastiera. L'altezza del foglio va da quella di un giorno a quella dell'altro insieme al dito | `js/ui/days.js` (`dayCarousel`), `tracker.css` `.days` | Tre pannelli sempre uguali (quello mostrato e i due ai lati): al rilascio il giorno cambia subito, i tre si riscrivono e la riga si sposta di un pannello, poi scorre a casa (Web Animations su transform e height, 0,26–0,32 s, curva dei pannelli; fine con un timer). Così i pulsanti agiscono sempre sul giorno al centro, e il ridisegno ogni 30 s non tocca la posizione. Col dito: transform e altezza scritti a ogni evento. "Riduci movimento": segue il dito, poi scatta senza animazione | da provare |
| Impostazioni: passare da una tab all'altra, toccandola o strisciando di lato. Il contenuto appare subito, senza scorrere (i pannelli hanno altezze diverse); scivola solo il riquadro colorato delle tab | `js/ui/settabs.js` (`panels`), `base.css` `.sp`, `.stabs>i` | CSS, transizione di `transform`, 0,32 s, curva dei pannelli. Soglie dello swipe come il dettaglio di un giorno (`pick()` di `days.js`) | da provare |
| Penalità/guadagno che sale e svanisce | `packs.css` `.pk-pen.go` (`pen`) | CSS a classe, transform + opacity | ok (la classe si toglie dopo 1,9 s) |

### Bustine (apertura delle buste)

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Bustina che ondeggia in attesa, sopra la sua ombra | `packs.css` `.pk-float` (`float`), `.pk-shade` (`pkshade`) | CSS infinito, transform; l'ombra è un elemento sfocato che si sposta e rimpicciolisce | ok (ferma non ridisegna niente; l'ombra sfocata è disegnata una volta). `showIdle` riscrive la bustina solo se cambia: altrimenti il ridisegno ogni 30 s farebbe ripartire l'ondeggiamento |
| Bustina trascinata | `drag.js` `grab()` | `requestAnimationFrame`: `translate`/`rotate`/`scale` sul pulsante (si sommano al `float`), 3D sul `.pack`, `translate`/opacity sull'ombra; ritorno a molla (vedi "Trascinare" sotto) | ok |
| Bustina che esplode | `burst.js` `explode()`, da `packs.js` `unpack()` | Web Animations, transform + opacity. Carica (`CHARGE_MS` 620 ms): si inclina sotto il dito, si schiaccia, si gonfia e trema, e si rompe davvero **a partire dal punto toccato** (`hitOf()`: le coordinate del tocco sulla bustina com'è, anche inclinata mentre ondeggia; da tastiera o con un lettore di schermo poco sopra il centro). Nessuna crepa è disegnata: sono le fessure fra 24 schegge (`PACK_N`), ritagli della stessa immagine, con la luce sotto. Le crepe **corrono** dal punto verso i bordi in sei passi vicini (`RUN`, da 0,14 a 0,38 s): prima le schegge a punta intorno al tocco, poi quelle sempre più lontane (`beatOf`), e intanto si allargano. Poi le stesse schegge volano in 3D lontano da quel punto, con anello, bagliore e pezzetti che partono da lì, in un livello fisso su `body` (lo stage taglierebbe). Geometria in `shatter()` (pura e testata, anche toccando un bordo o un angolo): otto crepe lunghe dal punto ai bordi, più fitte verso il lato lontano; poi ogni parte si spezza di traverso, o si biforca dove è larga, e la crepa nuova si ferma su quelle che ci sono già; tratti dritti con spigoli, in comune fra le schegge vicine; il bordo di ogni scheggia è chiaro dove guarda la luce e scuro dall'altra parte (`splinter()`). **Chi è dipinto quando**: l'immagine della bustina, il calore, l'anello e il bagliore non dipendono dal tocco e si dipingono mentre aspetta (`prepare()`); schegge e luce delle fessure si ritagliano dopo il tocco, a pochi ms per volta (`soon()` in `paint.js`), mentre la bustina si muove già sul compositor e prima che si apra la prima crepa. Durante la carica lo stage non taglia (`.uncut`) | ok, da provare |
| Dieci bustine che esplodono a catena ("Apri 10") | `volley.js` `volley()`, `formation()`, da `packs.js` `unpack()` | Web Animations, solo transform + opacity, circa 1,1 s in tutto. La bustina che aspettava si scopre essere dieci: escono da sotto di lei e si dispongono in file da 3, 4 e 3 al centro dello schermo (0,34 s); esplodono una alla volta in senso orario, sempre più in fretta (`GAPS`, da 72 a 38 ms, un colpetto di vibrazione ciascuna), 5 schegge verso l'esterno e due carte in volo verso il centro, dove si ammucchiano; le due in mezzo, davanti al mucchio, esplodono insieme e lì c'è la prima carta (`unveil()`), grande quanto il mucchio. Ogni bustina, scheggia, luce e carta è un'immagine dipinta mentre la bustina aspetta (`prepareVolley()`, solo quando c'è il pulsante; quello che manca si dipinge poco alla volta dopo il tocco) e riceve subito tutta la sua parte, con il suo ritardo (`unseen()` in `burst.js`): durante lo scoppio la pagina non lavora. L'ombra di ogni bustina è già nella sua immagine, dalla parte dove la manda il sole. Le bustine spariscono con `scale(0)` e non con l'opacità, e i gruppi di schegge non hanno `scale`: ognuna di queste cose costerebbe un passaggio di rendering in più per bustina a ogni fotogramma | ok, da provare |
| Riepilogo di "Apri 10": le righe entrano da sinistra | `packs.js` `dealRows()`, `rowAhead()`; `packs.css` `.sum-pack` | Web Animations, transform. Le righe sono vuote (`.wait`, con il loro posto) e ricevono le carte una riga alla volta, ogni 70 ms, quando entrano; quelle sotto lo schermo dopo, o al primo scorrimento. Mentre l'ultima carta aspetta, una riga è disegnata una prima volta senza vederla (la prima volta di carte così piccole ferma la scheda grafica circa 70 ms). Ogni riga tiene il suo livello (`will-change`): riunite alla fine, si ridisegnerebbero tutte | ok. Il riflesso delle Epiche e Leggendarie gira solo sulle righe in vista (`watchShine`) |
| Carte che escono dall'esplosione | `flight.js` `unveil()`, da `reveal.js` `deal(..., { from: 'burst' })` | Web Animations, transform: la prima carta è lì dov'era la bustina, grande quanto lei (`explode()` passa il suo riquadro), si gonfia con lo scoppio e si posa; la pila le esce da sotto 0,2 s dopo (`PILE_OUT`: disegnata insieme alla carta perdeva un paio di fotogrammi proprio allo scoppio) | ok, da provare |
| Pila delle carte ancora da girare, sotto quella che si guarda | `reveal.js` `pileHTML()`, `packs.css` `.rv-pile`, `flight.js` `PILE` | Ferma. Solo le carte che restano nella bustina corrente, anche in "Apri 10". Al massimo 4 carte (`PILE_MAX`): la prima è un retro vero (si vede tutta quando la carta sopra si gira di taglio), di quelle sotto si vede solo il bordo e sono sagome chiare. Ognuna 4 px più in basso di quella sopra e l'1% più piccola. Stanno sul tavolo, una sull'altra: un filo d'ombra ciascuna; l'ombra della carta che fluttua (`.rv-ground`) cade su tutta la pila. I numeri sono in `PILE` e in `packs.css` (li confronta `tests/flight.test.js`) | ok |
| Carta presa dalla pila (bustine) | `flight.js` `draw()`, da `reveal.js` `deal(..., { from: 'pile' })` | Web Animations, transform; ombra con `translate` + opacity: parte dalla posa che aveva in cima alla pila (nessuno stacco), sale verso chi guarda e si posa, l'ombra le esce da sotto; la pila sotto sale di un posto (`pileUp`). Parte 120 ms dopo l'uscita della carta prima (`AFTER_LEAVE`) | ok, da provare |
| Carta vista che va via a destra (bustine; l'ultima solo nel riassunto di "Apri 10") | `flight.js` `leave()`, `reveal.js` `swap()` | Web Animations, transform + opacity, 0,42 s. La carta non è copiata né spostata (l'ondeggiamento ripartirebbe con un salto): resta nello stage, fissata dov'è (`position:absolute`, `.rv-gone`, sopra la nuova), e intorno si sostituisce il resto; parte dalla posizione attuale, anche a metà dell'entrata | ok, da provare. Mentre ci sono carte da girare o che vanno via lo stage non ritaglia (`.stage:has(>.piled)`): su desktop è solo la colonna centrale e le taglierebbe; ai bordi dello schermo ritaglia `.views`. **Safari** lascia la sfocatura fuori dalla misura del livello `.rv-ground` e taglia le ombre con un bordo dritto: per questo `.rv-gm` ha un `box-shadow` trasparente che lo allarga, e `.rv-cast` ritaglia con `clip-path`. Da confermare su iPhone |
| Carta che sale dal basso: in "Apri 10", la prima di ogni bustina dopo la prima, con la sua pila | `flight.js` `rise()`, da `deal(..., { from: 'below' })` | Web Animations, transform + opacity | ok |
| Carta della conferma della creazione che diventa quella da girare | `flight.js` `settle()`, da `reveal.js` `deal(..., { from: 'here' })` | Web Animations, transform, sulla carta e sulla scatola della sua ombra: dal posto di prima al nuovo, con un piccolo salto (ombra più lontana in alto). Alla fine esce a destra con `leave()`, prima che la schermata si chiuda | da provare |
| Carta da girare che ondeggia | `packs.css` `.rv-float`, `.rv-shade` (`ftfloat`, `ftshade` di `card.css`) | CSS infinito, transform | ok |
| Salto della carta mentre si gira | `flight.js` `hop()` | Web Animations, transform, `composite: 'add'`: si somma all'entrata se la carta si gira mentre arriva (tenendo premuto) | ok |
| Carta della conferma "Crea" che entra dal basso | `packs.css` `.stage>.tcard` (`deal`) | CSS, transform + opacity | ok |
| Giro della carta | `card.css` `.tcard .in` | transizione 3D di transform, 0,55 s | ok |
| Etichetta "Nuova" / polvere | `packs.css` `.tag` | transizione di opacity + transform | ok |
| Carta neon appena girata: la molecola si accende come un tubo (due lampi, poi fissa); per una Leggendaria quando è atterrata | `reveal.js` `lightUp()`, `card.css` `.lights` (`lights`) | CSS a classe, solo opacity della molecola, 0,85 s | ok (la classe si toglie alla fine; con "riduci animazioni" non c'è) |
| Carta segreta appena girata: sembra la nicotina comune, poi un lampo e la molecola si gira nella sua forma | `reveal.js` `lightUp()`, `card.css` `.reflect` (`reflect`, `letters`), `.c-flash` (`flash`) | CSS a classe, transform e opacity, 1,15 s da quando la carta è atterrata; il lampo è un elemento aggiunto solo per quel momento; le lettere si rigirano quando la molecola è di taglio, così si leggono sempre dritte | da provare |
| Carta segreta, la scoperta: carica e scoppio della Leggendaria con la luce che da oro diventa iridescente, raggi nei due versi | `reveal.js` `legendKit()`, `backdrop()` | Le stesse animazioni della Leggendaria: cambiano solo i colori dei canvas dipinti prima; in più un secondo canvas di raggi, copia del primo, che gira al contrario (transform) | come sopra |
| Carica della Leggendaria: la carta sale, tre battiti, trema | `reveal.js` `chargeUp()` (`LEGEND_MS` 1,75 s, `BEATS`) | Web Animations, transform sulla carta e sul livello degli effetti insieme; a ogni battito un anello e altre schegge del retro che si staccano, con la luce d'oro nelle fessure (`burst.js` `breakUp`, 20 schegge) | ok, da provare |
| Leggendaria: buio e raggi dietro la carta | `reveal.js` `backdrop()`, `card.css` `.lg-back` | opacity del velo; i raggi sono un canvas da 400 px disegnato una volta, che gira (transform, infinito) finché la carta è lì: li toglie `glowIn()` quando il bagliore si spegne. Il centro (di raggi, scintille e schegge) è quello del posto della carta da ferma (`restRect` di `.rv-spot`), anche se la si tocca mentre arriva o fluttua | ok, da provare |
| Leggendaria: il retro va in frantumi e la carta piomba giù | `burst.js`, `flight.js` `slam()` | Web Animations; nessun giro: il fronte c'è già sotto il lampo. Atterra dopo circa 0,4 s (`SLAM_MS` · `SLAM_AT`) con un secondo anello, una scossa dello stage e il nome della rarità. Tutte le immagini sono canvas dipinti mentre la carta aspetta coperta (`legendKit()`), e il fronte è disegnato una prima volta, senza farsi vedere, in quel momento; compare due fotogrammi dopo il lampo (`afterBlow`) | ok, da provare |
| Carica della Leggendaria: alone che cresce | `card.css` `.fxlayer.charge .aura`, `.halo` (`charge`, `chargeHalo`) | CSS, opacity di due ombre fisse: una stretta che appare subito, una larga che appare piano (un `box-shadow` animato ridisegnerebbe a ogni fotogramma) | ok |
| Lampo bianco | `card.css` `.flash` | CSS, opacity di un gradiente a tutto schermo | ok (solo opacity) |
| Scintille che si raccolgono / esplodono | `card.css` `.gather`, `.burst` (`reveal.js`) | CSS, 18–26 elementi, transform + opacity; ognuno ha il suo alone (gradiente radiale) e la stella in un `::after` con `clip-path` (un `drop-shadow` sul contenitore le ridisegnerebbe tutte a ogni fotogramma) | ok |
| Luccichii intorno alle Epiche e Leggendarie | `card.css` `.twinkle` | CSS infinito, come le scintille | ok |
| Alone che respira (Epiche, Leggendarie) | `card.css` `.tcard.shine .aura` (`aura`), in `.in` | CSS infinito, opacity di un `box-shadow` fisso. Sta nella parte che gira: fuori, la carta girerebbe dentro un alone fermo | ok |
| Riassunto di una bustina: le carte vanno ai loro posti | `reveal.js` `gather()`, `flight.js` `home()`, `slideIn()` | Web Animations, transform. Quattro carte arrivano in volo da sinistra, 70 ms l'una dall'altra, prima quelle che vanno più lontano (così nessuna passa sopra un'altra). L'ultima vista va da dov'è al suo posto: vola proprio la carta che era sullo stage, già disegnata (dalla posa in cui è, anche inclinata: `poseOf()`); quella del riassunto aspetta sotto senza farsi vedere (`.homing`) e prende il suo posto quando l'altra le è sopra, della stessa misura e con gli stessi angoli. Scartato: far volare quella del riassunto ingrandita (sfocata, il browser la disegna piccola) o impaginata grande (65 ms fermi al tocco). L'ombra che scende con lei è già della misura finale (`.hm-sh`); quella sul tavolo, l'alone e le scintille si spengono in 0,24 s; il riflesso di Epiche e Leggendarie continua da dov'era. Tutte le carte del riassunto hanno solo il fronte | ok, da provare |
| Riassunto: una carta toccata si ingrandisce e torna al suo posto | `zoom.js` (`way()`), `packs.css` `dialog.zoom`, `.away` | Web Animations, transform, 0,42 s e 0,38 s; in un dialog suo. La carta grande è una seconda, impaginata grande e fatta partire piccola (ingrandire quella del riassunto la sfocava); la piccola è nascosta (`.away`) e si ridisegna, senza farsi vedere, poco prima che l'altra le atterri sopra. Chiusa a metà volo riparte da dov'è. Una carta mezza fuori dalla lista di "Apri 10" la fa scorrere, sotto il velo, così torna su un posto tutto in vista. Poi si trascina con `grab()` | ok, provato sul telefono (2/1/2027) |
| Riassunto di "Apri 10": bustine che entrano | `packs.css` `.sum-pack` (`deal`) | CSS con ritardo | ok |
| Percentuali delle bustine che spariscono durante l'apertura | `base.css` `#openRates` | transizione di opacity + transform | ok |

### Collezione

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Riflesso delle Epiche e Leggendarie | `card.css` `.front .c-in::after` (`sheen`), tagliato da `.c-in` con gli angoli interni della cornice | CSS infinito, transform di una striscia in `mix-blend-mode: soft-light` | ok. Nelle griglie (Collezione, mazzo) gira solo sulle carte visibili (`.lit`, `watchShine()` in `card.js`, `IntersectionObserver`): sulle carte impaginate fuori dallo schermo Chrome non lo mette sul compositor e ricalcola la pagina a ogni fotogramma |
| Onde di luce della carta segreta, al posto del riflesso | `card.css` `.v-mirror .front .c-in::before`, `::after` (`wave`) | CSS infinito, 4,2 s, transform + opacity di due sfumature sotto la molecola, senza `mix-blend-mode`; nelle griglie solo sulle carte visibili (`.lit`), ferme come il riflesso mentre mano e pila si muovono | da provare |
| Parallasse della molecola (Epiche: finestra su un fondo; Leggendarie in rilievo) | `card.css`, `lean()`/`leanStyle()` in `card.js`, `rail.js`, `flight.js` | z·tan θ calcolato in JS e scritto come `translate` della molecola e della parete di esagoni (`.c-wall`), e come `filter` (ombra) della molecola Leggendaria; in CSS solo le altezze (`--mol-z`, `--wall-z`). Angoli: carta presa e carte di lato nel carosello (`rail.js` `place()`), volo in battaglia (animazioni Web sulla molecola e sulla parete). Non nel giro (la molecola scivolerebbe fino al bordo) né nel fluttuare (invisibile, e ridisegnerebbe la carta di continuo). Livello proprio (`will-change: translate`) per molecola e parete nel carosello (solo fronte visibile) e nelle carte in volo | da provare. Tenere un'Epica o una Leggendaria costa come una Comune: niente variabili CSS cambiate a ogni fotogramma, e la parete è una PNG da canvas perché un'immagine SVG su un livello che cambia scala si ridisegna |
| Carosello del dettaglio: la carta corrente grande, le vicine piccole e trasparenti | `album.css` `.cv-slide` | transizione di transform + opacity | ok |
| Carosello mosso a mano | `rail.js` | `requestAnimationFrame`: transform della riga; a molla verso la carta (vedi "Trascinare" sotto) | ok. Il passo tra le slide si misura alla pressione, in `go()` e dopo un resize, non a ogni fotogramma: leggere `offsetLeft` dopo aver scritto il transform ricalcola lo stile a metà fotogramma. Le slide lontane si disegnano, e la carta si segna come vista, solo a carosello fermo (`whenStill` in `album.js`, non un timer, che può cadere a metà di uno scorrimento) |
| Carta posseduta trascinata nel carosello | `rail.js` + `drag.js` (`held`, `back`) | `translate`/`rotate`/`scale` + transform 3D della carta; l'ombra (sorella della carta) segue salita, rotazione e dimensione; la carta esce dal pannello (`#cardDlg.loose`, che toglie il ritaglio del pannello quando il contenuto ci sta; calcolato quando il pannello è salito, `fitSheet` in `album.js`, perché cambiare `overflow` ricalcola lo stile di tutto il carosello). Alla presa `take()` misura tutto prima di scrivere | ok (`will-change` sulla carta e sull'ombra solo mentre è tenuta) |
| Carta posseduta in rilievo sopra la sua ombra | `album.css` `.cv-shade` | statica (elemento sfocato) | ok |
| Ombra che si gira con la carta (collezione, bustine, battaglie) | `flight.js` `turnShade()`, chiamata da `album.js`, `reveal.js`, `fight.js` | `requestAnimationFrame` per la durata del giro: calcola l'angolo dalla curva della transizione della carta (`TURN_MS` e `turnEase` in `flight.js`, uguali alla transizione di `.tcard .in` in `card.css`: se cambi una, cambia l'altra), senza leggere lo stile a ogni fotogramma; se la carta torna indietro a metà giro riparte dall'angolo dov'è, mette `scale` in orizzontale (pari a \|cos\|) e opacity sull'ombra; la proprietà `scale` perché `transform` è dell'ondeggiamento CSS e `translate` di `hop()` | ok, da provare |
| Giro della carta nel dettaglio | `card.css` `.tcard .in` | come sopra | ok |
| Creazione con la polvere | `forge.js` + `reveal.js` | le stesse del giro nelle bustine | come sopra |

### Sfida (tab e mazzi)

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Bustina premio che ondeggia sulle battaglie che devono ancora darla (di solito una, in cima) e nel riquadro del premio prima della battaglia | `duel.css` `.bt-mark.pk .pack`, `.pp-body .pack` (`bob`) | CSS infinito, transform; si trascina come la bustina da aprire (sotto, "Trascinare") | ok |
| Riflesso che passa sulla battaglia da giocare, solo se ha una bustina da dare | `duel.css` `.bt-in i` (`btsweep`) | CSS infinito, transform + opacity: un bagliore di circa 0,6 s ogni 4,2 s, ritagliato da `.bt-in`, come quello del mazzo (sotto) | da provare |
| Mazzo scelto nella tab Sfida: le sue carte arrivano e un riflesso passa una volta sul banner | `duel.css` `.dx-box.now` (`dxdeal`, `dxsweep`); li avvia `dealDeck()` in `ui/deck.js` sulla pagina, non nell'HTML: un ridisegno non li fa ripartire. Il riflesso è un elemento solo (`.dx-li`), ritagliato nella forma di ritratto e banner insieme (`joinedPath()`), e sparisce quando ha finito; a pezzi, quelli dei due angoli interni (uno sfondo che si muove, fuori dal compositor) potevano restare indietro. È inclinato di 10° come le battaglie sotto, ed è un bagliore (2/1/2027): si accende partendo, a metà è più forte, più largo e più veloce, e si spegne prima del bordo (a velocità costante era piatto; rallentando in piena luce sembrava fermarsi sul bordo destro) | CSS, transform e opacity, 0,5 s le carte e 0,45 s il riflesso, dopo 0,1 s | da provare |
| Carte piccole nel riquadro del mazzo, da girare e trascinare (solo per bellezza) | `minis.js`, `drag.js` (`held`) | `requestAnimationFrame`: un solo transform per carta (posto, inclinazione, giro), su un livello suo solo finché qualcosa si muove (`.mv`). Da ferme le carte sono rimesse in ordine nella pagina, senza transform. Simboli e molecole stanno a un pixel intero dall'angolo della loro carta (`round()` in `duel.css`): a una frazione di pixel saltavano tutti di 1px entrando e uscendo da `.mv`. L'altro lato (molecola e barre delle statistiche) si crea al primo giro. Aprendo una schermata intera (editor, battaglia, sfida con un amico) le carte tornano al loro posto solo quando la pagina è coperta (`whenCovered()` in `sheet.js`): prima si vedevano saltare durante la dissolvenza | ok |
| Barrette del mazzo appena scelto: si accorciano fino a un cerchio e tornano alte con un rimbalzo, una dopo l'altra | `duel.css` `.dx.now` (`dxbar`), classe messa da `dealDeck()` | CSS, `height` e `scale`, 0,7 s in tutto; l'altezza vera perché `scaleY` schiacciava le punte rotonde (cinque elementi piccoli in un riquadro a posizione assoluta) | ok |
| Esagono della potenza del mazzo appena scelto: cresce con un rimbalzo fino alla sua misura, un po' più grande che sugli altri (34px invece di 30) | `duel.css` `.dx.now>.dk-pw` (`dxpw`) | CSS, solo `scale`, 0,46 s | ok |
| Card del mazzo nell'editor che si riempie con i punti, e scopre la molecola | `duel.css` `.dk-fill i`, `#dkMol`; `deckState()` in `deck.js` | CSS transition su `translate`, tanto più lunga quanti più sono i punti (`fillMs()`: 0,55 s per un punto, 0,94 per una Leggendaria; con 0,35 s fissi le Leggendarie schizzavano): il colore avanza e la molecola dentro arretra di altrettanto, così sta ferma e si vede solo dove il colore è arrivato | da provare |
| La stessa card che lampeggia (carte o punti finiti) | `duel.css` `.dk-top.bump` (`dkBump`), `bump()` in `deck.js` | CSS a classe, `scale` + **`filter` + `box-shadow`** | ok (elemento piccolo, classe tolta a fine animazione) |
| Carte scelte nell'editor del mazzo | `duel.css` `.dkgrid .tile>.tcard` | transizione di transform; le carte non scelte si scuriscono subito, senza dissolvenza (su circa 100 carte ricalcolerebbe lo stile della griglia a ogni fotogramma) | ok |
| Mazzo selezionato | `duel.css` `.dk` | transizione di `box-shadow` | ok (piccolo) |

### Battaglia

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Carta dell'altro che cade dall'alto | `flight.js` `throwIn()`, `.ft-slot.air` in `fight.css` | Web Animations sulla carta già nello slot: vedi "La carta sbattuta sul tavolo" | ok, da provare |
| Carte che galleggiano sul campo | `fight.css` `.ft-float`, `.ft-shade` (`ftfloat`, `ftshade` di `card.css`) | CSS infinito, transform 3D (4 px, 1,8–2,5°); l'ombra è un elemento sfocato (`filter: blur`) che si muove con transform | **controllare**: il blur dovrebbe essere disegnato una volta sola e poi solo spostato; verificare con "Paint flashing" |
| Carta dell'altro che salta mentre si gira (solo in difesa tra due telefoni) | `flight.js` `hop()` | Web Animations, transform | ok |
| Carta vincente in alto, perdente grigia | `fight.css` `.ft-slot.win/.lose` | transizione di transform e opacity dello slot; il grigio (`filter: grayscale`) è sulla faccia della carta e sul valore, non sullo slot: sopra la carta che ondeggia verrebbe riapplicato a ogni fotogramma | ok |
| Valore della statistica che compare | `fight.css` `.ft-val` (`pop`) | CSS, `scale` + opacity | ok |
| Carte che volano nel mazzo o nel piatto | `flight.js` `fly()` | Web Animations, 37 fotogrammi di transform 3D calcolati sulla curva (ogni volta un po' diversa, `swerve()`), copia della carta in un livello sopra il campo. La carta arriva girata e alta quanto il riquadro: perché gli angoli davanti non escano dall'altro lato, quando la punta è tutta dietro il riquadro (`hiddenAt`, negli ultimi istanti) una maschera fissa (`.fl-mask`) taglia quello che supera il centro del riquadro; parte circa 3 fotogrammi prima del necessario, perché sul telefono può arrivare in ritardo. La carta prosegue qualche pixel oltre il centro (`beyond`), così anche gli angoli dietro finiscono coperti. Non vale per il piatto, che è solo un numero (`hides`) | ok, da provare. **Controllare**: il primo fotogramma di una Leggendaria copiata (ha `isolation` e il riflesso) |
| Carte del piatto che volano al vincitore | `flight.js` `fly(…, { kind: 'lob' })` | come sopra, dorsi piccoli | ok |
| Carte della mano (difesa) e della pila (attacco) trascinate, riordinate, giocate | `hand.js`, `pile.js`, `drag.js` (`held`, `write`, `castShade`) | `requestAnimationFrame`: transform della carta, `translate` + opacity dell'ombra, ognuna su un livello suo già da ferma; il riflesso è in pausa finché qualcosa si muove (`.mv`). Una carta che va nello slot ci sbatte (sotto, "La carta sbattuta sul tavolo") | ok, da provare |
| Carta giocata che colpisce il tavolo | `flight.js` `intoSlot()`, `impact()`, `fight.css` `.ft-hit` | Web Animations. Volo, colpo e rimbalzo sono **un'animazione sola** della carta già disegnata, data al browser al tocco. Intorno: un'onda (due dall'Epica in su) e 13-18 sbuffi, transform + opacity, tolti dopo 0,8 s; l'altra carta sobbalza | ok, da provare. Misurato (2/1/2027, processore 4 volte più lento): al colpo nessun fotogramma perso; prima, con la carta ridisegnata nello slot in quel momento, lo schermo restava fermo 130-170 ms |
| Riquadro del mazzo che pulsa a ogni carta che arriva | `flight.js` `pulse()` | Web Animations, `scale` + `rotate` + **`filter: brightness`** | ok (piccolo) |
| Vetro dei pulsanti della pila che sparisce in volo (resta solo quello scelto) | `fight.css` `.pl-c.plain`, `pickPile` in `fight.js` | nessuna: un solo fotogramma a metà del volo; niente cambia misura (con una dissolvenza ogni vetro prenderebbe un livello suo) | ok, da provare |
| Carta ripresa dallo slot (attacco, sfida tra due telefoni) | `repick` in `fight.js` (`BACK_MS`) | Web Animations: la carta scende fuori dallo schermo (transform, 0,32 s) mentre la barra e le carte dell'altro si dissolvono (opacity), poi risale la pila | ok, da provare |
| Le 3 carte coperte dell'altro che salgono per fare posto alle barre (difesa, sfida tra due telefoni) | `tapMark` in `fight.js` (`ROOM_MS`), `.ft-bars.after`, `fhin` in `fight.css` | Web Animations: transform, 0,42 s, dalla posizione di prima a quella nuova; le barre entrano da sinistra 0,16 s dopo. All'arrivo le carte salgono una dopo l'altra (translate, opacity) | ok, da provare |
| Carta dell'altro che si gira, scelte forma e statistica (difesa, sfida tra due telefoni) | `turnFoe` in `fight.js` (`TURN_WAIT`, `TURN_MS`), `hop()` e `turnShade()` di `flight.js` | Come la carta del computer al confronto: transizione CSS del giro, un saltello, l'ombra che si stringe. Il fronte entra nella pagina solo in quel momento | da provare |
| Statistica attaccata che si evidenzia (difesa; in attacco il vetro resta dal pulsante scelto allo slot) | `fight.css` `[data-hit]`, `hit()` in `fight.js` | il vetro (`.c-stats::after`) compare con una transizione di opacity, 0,3 s, solo sulla carta già sul campo; nella mano c'è già quando sale | ok, da provare |
| Barre delle statistiche che entrano (le tue da destra, quelle dell'altro da sinistra), scattano via | `fight.css` `.sb` (`sbin`, `sbgo`; `--from`: il lato) | CSS, transform | da provare |
| Riquadri dei catalizzatori, in battaglia e toccandoli nel mazzo della tab Sfida: entrano uno dopo l'altro dal lato di chi li ha, ed escono dallo stesso lato al tocco fuori | `fight.css` `.ct-pop` (`cbin`, `cbout`; il velo `fadein`, `cbveil`), `readIn()` in `ui/catalysts.js` (lo chiamano i `readCats()` di `ui/fight.js` e `ui/duel.js`), che toglie l'HTML a uscita finita | CSS, transform (il velo opacity): 0,36 s ognuno per entrare, 0,24 s per uscire. Durante l'uscita non prendono tocchi. Con "riduci movimento" compaiono e spariscono subito | da provare |
| "Sta scegliendo…", "Tocca per continuare" che respirano | `fight.css` `.ft-msg.wait`, `.ft-hint>span` (`breathe`) | CSS infinito, opacity | ok. "Tocca per continuare" respira sul testo dentro, non sul `.ft-hint`, che ha già l'entrata `popin`: due animazioni di opacità sullo stesso elemento Chrome non le dà al compositor, e il respiro ridisegnerebbe la battaglia a ogni fotogramma |
| Spareggio: cornice rossa e numeri che battono (la pillola in alto resta ferma) | `fight.css` `#fightDlg.sudden::before`, `beat`, `sdpulse` | CSS infinito, `scale` e opacity di un'ombra interna fissa | ok |
| Spareggio: scritta che entra | `fight.css` `.ft-sd` (`sdin`) | CSS, `scale` + opacity | ok |
| Fumetto del tutorial | `fight.css` `.coach` (`popin`) | CSS | ok |
| Fine: raggi che girano dietro la vittoria | `fight.css` `.win .end-bg::before` (`spin`) | CSS infinito, rotate di un quadrato di 760 px con gradiente conico e maschera | **controllare**: livello grande, ma solo transform; verificare che non si ridisegni |
| Fine: i riquadri entrano uno dopo l'altro (tabellone da sinistra, premio da destra con la bustina subito dietro, battaglia sbloccata da sinistra), poi salgono i pulsanti; la barra del tabellone si riempie | `fight.css` `.ec` (`endin`), `.ep-pack` (`endpk`), `.es-bar i` (`endbar`), `.end-btns` (`endup`); i ritardi (`--d`) in `ui/fightend.js` | CSS, transform (i pulsanti anche opacity), 0,35-0,7 s, tutto entro 1,4 s | da provare |
| Fine: titolo, coriandoli | `fight.css` `.end-t` (`popin`), `.confetti i` (`fall`) | CSS, transform + opacity, 28 coriandoli | ok |

## Ombre

Carte, bustine e molecola Leggendaria (non l'interfaccia) hanno l'ombra proiettata da **un sole** sopra lo schermo
(`sun.js`: `ray`, `aim`, `aimAll`, `shadeGrid`), al centro in orizzontale e al 12% dell'altezza, alto 2200 px.

- **Il calcolo**: l'ombra di un oggetto alto `z` va lontano dal punto sotto il sole, di (posizione − sole) · z / 2200, con un
  tetto morbido oltre 700 px, ed è un po' più grande dell'oggetto (1 + z / 2200), così sotto il sole resta un alone intorno.
- **Le altezze** sono in CSS, `--z` di ogni ombra: bustina 150, carta da girare 170, campo 120 (`FIELD_Z`), vinta 220, persa 70,
  carosello 150, mano 40 (le carte sono sovrapposte: più alta l'ombra si stacca; sale a 120 andando nello slot), pila 90.
  Un oggetto sollevato (trascinato, in volo) sale: `RISE` in `drag.js`, meno per la bustina (`PACK_RISE`) e per la mano
  (`HAND_RISE`), dove l'ombra si staccherebbe troppo.
- **Il sole è più basso** dove un'ombra lunga coprirebbe il testo o si staccherebbe: dettaglio della collezione (44%,
  `SUN.album`), bustina da aprire (41,5%, `SUN.pack`), carta da girare e creazione (33%, `SUN.reveal`).
- **Oggetti fermi**: la direzione è scritta una volta sola (`--sx`, `--sy`) sugli elementi che la usano (`USERS`), al disegno, al
  cambio di tab, al ridimensionamento e quando un pannello è salito. Sono registrate con `@property` e non si ereditano
  (`base.css`): scritte sulla scatola dell'oggetto ricalcolerebbero lo stile di tutta la carta. Le animazioni dell'ombra
  (ondeggiamento, salto, giro) la allungano o accorciano lungo la stessa direzione.
- **Oggetti in movimento**: chi li muove scrive il `translate` dell'ombra a ogni fotogramma (`ray()`, `castShade`), mai una
  variabile CSS sulla carta. Le carte che volano nello slot portano con sé la loro ombra, che arriva dove c'è quella dello
  slot; anche l'ombra della molecola Leggendaria segue la luce e torna al CSS quando la carta si ferma.
- **Le posizioni** si misurano come saranno a pannello fermo (`restRect`). In `put()` (`fight.js`) lo slot si misura prima di
  scriverci la carta, e la prima direzione si scrive prima che il browser disegni l'ombra: altrimenti scivola al suo posto
  quando la carta atterra.
- **Griglia del mazzo**: tutte le ombre in un solo livello sotto la griglia (`.g-sh`, `shadeGrid`), ingrandito attorno al punto
  sotto il sole e spostato da un'animazione legata allo scorrimento (`animation-timeline: view()`). Un'ombra animata per carta
  promuove ogni carta a un livello suo. I bordi della finestra (`--vt-top`, `--vt-bot`) sono scritti sul livello, non sulla
  griglia; l'ingrandimento sta solo nei keyframes, così ad animazione spenta lo strato resta sotto le carte.
- **Griglia della collezione**: niente ombre. Con il dettaglio aperto la pagina smette di scorrere, l'animazione si spegne e
  le ombre comparirebbero storte.
- **Apertura delle bustine e creazione**: le ombre stanno in uno strato sotto le carte (`.rv-ground` in `.rv-spot`, `liftHTML` in
  `reveal.js`), ognuna in una scatola che `flight.js` muove come la sua carta (`.rv-gm`, `moverOf`); lo strato ha l'opacità di
  un'ombra sola, così dove due si incrociano non si scuriscono (il sole è uno). Dove l'ombra della carta che esce cade sulla
  carta nuova c'è una sua copia ritagliata (`.rv-cast`, `cast()`), scritta a ogni fotogramma solo durante l'uscita.

## La carta sbattuta sul tavolo

La carta che giochi (`throwAt`, `throwWay`, `intoSlot`, `impact` in `flight.js`; dalla mano `flight()` in `hand.js`).

- **Su, poi giù**: per il 56% del tempo sale verso di te rallentando (il 60% della strada), poi cade accelerando fino al colpo. Con una
  curva sola che rallenta alla fine, com'era, la carta scivola e non pesa.
- **Il lato in alto è alzato verso di te** (circa 25°, `rotateX` negativo) e scende per ultimo. Con il lato in basso alzato sembrava planare.
- **Dalla pila** sale quasi dritta e si sposta di lato solo cadendo: così esce da dietro le altre carte e non dal bordo dello schermo.
- **Al colpo la pagina non fa niente**: arriva bassa (`DOWN`, `FLAT`) e un po' storta, rimbalza (`bounceAt`) e si ferma nella posa da cui
  parte l'oscillazione del campo (`LANDED` in `sun.js`, `.landed` in `fight.css`), tutto nella stessa animazione (`intoSlot`). Solo allora, da ferma, lo
  slot disegna la sua e la prende al suo posto (`onRest` di `thrown()` in `fight.js`). Onda e fumo (`impact()`) si preparano nel punto più alto del lancio, dove la carta
  è quasi ferma, e partono da soli al colpo (`startTime`). Ogni pezzo parte da invisibile: con il primo
  fotogramma già pieno, un browser che lo mostra in anticipo illumina lo slot sotto la carta ancora in aria. La luce sulla molecola Leggendaria non cambia in volo: ogni cambio ridisegna la carta.
- **Una carta alla volta**: in attacco quella dell'altro parte quando la tua è ferma e ridisegnata. Insieme, i disegni dell'una fermavano l'altra.
- **Quella dell'altro** cade dall'alto con il lato in basso alzato, come giocata da chi ti siede di fronte (`throwIn()`, `facing: -1`). È già nello slot: mentre cade
  non ondeggia (`.air`), perché due animazioni della stessa proprietà non vanno sulla scheda grafica.
- **Il risultato** compare appena la seconda carta è ferma nello slot, chiunque la giochi (`onRest`), mai al colpo: i bordi verdi e rossi si confondevano con l'onda.
- **L'onda ha sempre il colore della rarità** della carta, tua o dell'altro (`.ft-hit`): Comune e carta coperta grigia, Non comune verde, Rara blu, Epica viola, Leggendaria oro, segreta lilla.
- **Il caso** (`vary()`, `swerve()` per i mazzi): curva, inclinazioni, angolo del colpo e durata (±7%). Il punto d'arrivo non cambia mai.
- **La forza** (`forceOf()`) va con la rarità, da 0,75 a 1,5: rimbalzo, onda, fumo. Un'alternativa neon ha il 10% in più, la carta segreta il 15% in più di una Leggendaria,
  anche nella larghezza dell'onda e nel fumo (`spread()`).
  Il sobbalzo della carta già sul campo è la forza di quella che cade divisa per la sua (`shock()`): pari rarità, sempre uguale; una Leggendaria
  su una Comune 2 volte tanto, il contrario la metà. Una carta coperta colpisce sempre come una Comune.
- **Riduci movimento**: dalla pila la carta è subito nello slot, dalla mano ci va dritta e in fretta; nessun colpo.

## Trascinare

Bustina (`packs.js`), bustine in premio nella Sfida (lista delle battaglie, foglio prima della battaglia, vittoria: `heldPackHTML()` in `card.js`, `holdPacks()` in `drag.js`; un tocco senza trascinare resta del pulsante che c'è sotto), carta ingrandita del riepilogo (`zoom.js`), carosello della collezione (`rail.js`), mano e pila della battaglia (`ui/hand.js`, `ui/pile.js`, vedi
[variante-mano.md](variante-mano.md#muovere-le-carte)) usano lo stesso motore, `drag.js`; i valori sono in `TUNE`.

- **Segue il dito con un ritardo morbido**: a ogni fotogramma copre una frazione della distanza, calcolata dalla durata del
  fotogramma (`share`: 26 al secondo, 30 per la carta del carosello, `CARRY`).
- **La leva**: quanto il punto preso è lontano dal centro, da -1 a 1 sui due assi. La rotazione è
  `(movimento.y × leva.x) − (movimento.x × leva.y)`, al massimo 12°, e dipende dalla velocità; presa al centro (sotto 0,15) o
  quasi ferma non ruota. In più si inclina in 3D verso il punto preso e si solleva, e l'ombra si allontana e si schiarisce.
- **Lasciata**, torna al suo posto a molla, con un piccolo rimbalzo.
- **Sotto gli 8 px** (`MOVE`) è un tocco: gira la carta, apre la bustina. Dopo un trascinamento il `click` va ignorato.
- **Carosello**: la riga segue il dito uno a uno (con il ritardo non si riesce a scorrere in fretta); il ritardo è solo in
  rotazione, inclinazione, salita e su e giù. La carta posseduta al centro si prende subito, in ogni direzione, e su di lei il
  pannello non scorre (`touch-action: none`). Sulle altre, dopo 8 px si decide: in orizzontale è uno scorrimento, in verticale
  il dito è del pannello. Si passa alla carta dopo oltre il 22% del passo o sopra 500 px/s, una per gesto.
- **Bustina**: la tab non deve scorrere (`body.lock`) né allargarsi. La bustina grigia non si trascina.
- **Costi**: solo `transform` e `opacity`, `setPointerCapture` per non perdere l'elemento. La posizione trascinata è stato
  temporaneo: il ridisegno ogni 30 s non deve toccarla.

## Apertura delle bustine: vincoli

- Tenere premuto deve sempre far andare avanti le carte da solo; "Apri 10" ne apre 50, quindi ogni carta deve costare poco
  (niente elementi in più per carta, solo transform e opacity); con "riduci animazioni" niente movimento.
- **Scartati**: lo strappo della bustina (in CSS non viene bene); per "Apri 10" il ventaglio che esplode da sinistra a destra
  (le bustine si coprono e le schegge cadono sulle carte) e l'anello che si stringe e scoppia in una volta sola.
- **Idea aperta**: il presagio della rarità. Prima di aprirsi, il bordo della bustina si illumina del colore della carta più
  rara che contiene.
