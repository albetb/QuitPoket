# Animazioni

Documento di lavoro per Claude Code. Due parti:

1. **Inventario**: tutte le animazioni dell'app, schermata per schermata, con come sono fatte e cosa ricontrollare
   per renderle più fluide ed efficienti.
2. **Da fare**: le animazioni nuove, da fare dopo aver provato sul telefono quelle della battaglia.

Le regole generali (cosa costa, cosa no) sono nelle "Trappole" di [CLAUDE.md](../CLAUDE.md); qui sotto c'è la
lista di controllo che ne viene fuori.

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
che costa o che può andare a scatti; **bug** = non fa quello che dovrebbe.

## Inventario

### Generali

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Schermata di avvio (30/12/2026). Primo fotogramma: verde piatto e icona, come la schermata del telefono; dopo 0,1 s, se c'è ancora da aspettare (classe `.in`), si dissolvono dentro gradiente, reticolo, velo scuro ed etichetta (0,35 s); se l'attesa passa 1 s l'icona respira. Uscita (`.out`): il telo sale in 0,34 s finché il suo bordo è quello della fascia (stessa pendenza e stesso gradiente, spostato in px), poi in 0,1 s svanisce e lascia vedere l'etichetta del titolo; a 0,43 s è tolto con un timer (non `animationend`). Mentre copre, la pagina sotto non si impagina (`content-visibility`): ripaga il tempo del suo disegno. Senza uscita animata se non è mai stata disegnata, con la pagina nascosta o con "riduci movimento" | `index.html` `#splash` (stile, disegno e script in linea, prima dei fogli di stile, che per questo stanno nel `body`, richiesti in anticipo con `preload` nel `head`: un foglio nuovo va in tutti e due i posti); `main.js` chiama `splash.leave()` e apre i popup in `splash.then()` | CSS, solo transform e opacity: transizioni per l'entrata (se l'app è pronta a metà tornano indietro da dove sono), animazioni per l'uscita. Se cambiano la fascia (`.banner::before`) o l'icona, va cambiata anche qui | da provare sul telefono |
| Apertura dei pannelli dal basso | `base.css` `dialog[open]` (`up`), velo `::backdrop` (`veil`) | CSS, transform, 0,34 s, `cubic-bezier(.32,.72,0,1)`: il pannello sale intero e opaco da sotto lo schermo, il velo dietro si dissolve insieme (dal 22/12/2026; prima 40 px e dissolvenza in `ease-out`, che sembrava fermarsi verso l'80% e poi strisciare). Su schermo largo `popin` | da provare sul telefono |
| Chiusura di ogni dialog | `sheet.js` (avvolge `dialog.close()` e `showModal()`) | Web Animations, 0,26 s, `cubic-bezier(.4,0,.85,.4)`: il pannello scende fuori dallo schermo, il popup si rimpicciolisce e sfuma, quello a tutto schermo sfuma; il velo sfuma insieme. Durante l'uscita il dialog ha `data-closing`, non prende tocchi né tasti (`deaf()`, non `inert`: ricalcolava lo stile di tutto il dialog, circa 90 ms con CPU 4× nell'editor del mazzo) e `.open` è falso; si chiude davvero (e arriva l'evento `close`) alla fine, con un timer. Esc e il gesto indietro vanno allo stesso modo. Il pannello trascinato via usa `closeNow` | da provare sul telefono |
| Apertura dei popup | `base.css` `dialog.pop[open]` (`popin`) | CSS, transform + opacity | ok |
| Apertura del menu dei filtri (Rarità, Effetti) | `album.css` `.fmenu` (`fmenu`), creato da `ui/filters.js` | CSS, transform + opacity, 0,22 s; il menu nasce all'apertura e sparisce alla chiusura (niente classe da togliere) | ok |
| Pulsante dei filtri che diventa attivo | `album.css` `.fb` | transizione di `background-color` e `box-shadow`, 0,2 s, su tre pulsanti | ok (piccoli, solo al tocco) |
| Apertura delle schermate intere (battaglia, apertura, creazione) | `packs.css` `dialog.full[open]` (`fadein`) | CSS, opacity. Dietro non c'è sfocatura (`dialog.full::backdrop` in `base.css`), e quando la schermata è salita la pagina sotto è nascosta (`html.covered`, messa da `sheet.js` 280 ms dopo l'apertura e tolta all'inizio della chiusura): non si disegna, e le sue animazioni infinite non costano | ok (dal 23/12/2026). La pagina sotto si nasconde con `visibility`, non con una regola `.views *` sotto la classe di `html`: quella ricalcolava lo stile di tutto il documento a ogni apertura e chiusura |
| Pressione di un pulsante, la stessa per tutti (S3, 31/12/2026): premuto si rimpicciolisce (70 ms) e la sua ombra si accorcia al 40%, lasciato torna con un piccolo rimbalzo (260 ms). Il lato lungo perde circa 5 px, mai meno dell'1,5% né più del 6% (tondi piccoli .94, pulsanti medi circa .97, larghi .985). La discesa finisce sempre, così si vede anche un tocco brevissimo. Si annulla se il dito si sposta (8 px) o la pagina scorre. Fatti salvi: carte, bustina, veli della battaglia, tab (hanno la loro), pulsanti disabilitati, bloccati o già scelti; niente con "riduci movimento". Un tocco sul bordo, che il pulsante rimpicciolito non coprirebbe più, arriva lo stesso | `ui/press.js` (`PRESS`: tutti i valori; nessuna regola `:active` di scala nel CSS) | Web Animations su `scale` (si somma ai `transform`, come quello di `.sb`), solo sul pulsante premuto. L'ombra cambia di colpo, non è animata: animata si ridipingeva a ogni fotogramma e portava anche `scale` sul thread principale, fermo proprio dopo un tocco (misurato il 31/12/2026: entrando in battaglia un vuoto di 183 ms, creando una carta 100 ms). È ricavata da quella che ha (`shorter`: restano quelle interne e gli anelli) | da provare sul telefono (soprattutto iPhone) |
| Catalizzatori che hanno agito nel turno, o che si accendono per restare accesi (Combustione, Bioaccumulo, Reazione a catena, Assuefazione): il loro simbolo sotto il nome pulsa una volta (fino a 1,45, 620 ms). Niente con "riduci movimento" | `ui/fight.js` `lightCats` | Web Animations su transform, al massimo 6 simboli piccoli | da provare sul telefono (spenti fino a R5) |
| Pressione di una tab in basso (S8, 1/1/2027): ogni icona ha il suo movimento. Tracker: si stringe solo l'anello esterno (380 ms). Bustine: tutta l'icona si stringe e rimbalza (320 ms). Collezione: le carte si chiudono a mazzetto e si aprono a ventaglio (520 ms). Sfida: le spade si aprono e si colpiscono (480 ms). Non sulle tab disattivate, né con "riduci movimento" | `ui/tabs.js` (`MOVES`), livelli `.ti` in `index.html` | Web Animations, transform, su `pointerdown`. Ogni parte che si muove è un SVG suo (`data-p`): li muove la scheda grafica. Dentro un SVG solo giravano sul thread principale, e alla prima apertura della Collezione su un processore lento il ventaglio quasi non si vedeva. Da ferme la parte dietro è ritagliata da una maschera; in movimento (`.go`) la maschera si toglie e quella davanti ha un fondo del colore della barra | da provare sul telefono |
| Barra delle tab che si nasconde durante l'apertura | `base.css` `.tabs` | transizione di transform | ok |
| Cambio di tab: la pagina nuova entra dal lato della sua tab (28 px, 220 ms, con dissolvenza), la vecchia sparisce subito. L'etichetta in alto è ferma sul bordo sinistro e non segue la direzione: il nome entra sempre da sinistra (18 px, ritagliato dall'etichetta) mentre lei si allunga o si accorcia dalla larghezza vecchia alla nuova, negli stessi 220 ms (24/12/2026); se si cambia tab a metà, riparte dalla larghezza di quel momento. Piccola e breve perché si vede a ogni cambio; anche quando l'app cambia tab da sola (una bustina arrivata, "Apri" dopo una battaglia); niente con "riduci movimento". Le pagine stanno in `.views`, con `overflow-x: clip`: una pagina che entra da destra allargava il documento di 28 px (Collezione e Sfida, che scorrono; Bustine è bloccata), sul telefono la finestra si allargava con lui e la barra in basso saltava. Il `clip` di `body` non basta: passa alla finestra, dove non tiene. In più la barra ha un suo livello (`will-change`) | `main.js` `tabMotion` | Web Animations su transform e opacity; solo l'etichetta anima `width` (`stretchTag`): è un elemento piccolo, e una scala schiaccerebbe angoli e nome | da provare sul telefono (soprattutto la Collezione, che costruisce la griglia all'apertura) |
| Ombre degli oggetti di gioco: il sole (carte, bustine, molecola Leggendaria; non l'interfaccia). Un sole sopra lo schermo, al centro in orizzontale e in alto (12% dell'altezza, alto 2200 px): l'ombra di un oggetto alto `z` va lontano dal punto sotto il sole, di (posizione − sole) · z / 2200, con un tetto morbido oltre 700 px; ed è un po' più grande dell'oggetto (1 + z / 2200), così sotto il sole resta un alone tutto intorno. Le altezze sono in CSS (`--z` di ogni ombra: bustina 150, carta da girare 170, campo 120, vinta 220, persa 70, carosello 150, mano 40 (le carte sono sovrapposte: con 120 l'ombra si staccava; sale a 120, quella del campo, solo mentre la carta va nello slot), pila 90, griglia del mazzo 70); nel dettaglio della collezione il sole è più basso (44%, `SUN.album`; era 35%, alzato di circa 5 px il 23/12/2026), perché l'ombra non copra il testo sotto la carta; per la bustina da aprire (Bustine) il sole è più basso anche lì (41,5%, `SUN.pack`: a riposo l'ombra era lunga circa 23 px, poi circa 11 al 38%, poi 2 px più corta dal 23/12/2026), anche per la carta tirata fuori dalla bustina e per quella creata con la polvere (33%, `SUN.reveal`: ombra da circa 21 a circa 14 px, poi circa 9 dal 23/12/2026); la sua ombra ondeggia girando con lei (`pkshade`), e trascinata si solleva meno (`PACK_RISE` 1,1 in `packs.js`, invece di 1,8: l'ombra si staccava troppo); sollevata (trascinata, in volo) l'altezza cresce (`RISE` in `drag.js`) | `sun.js` (`ray`, `aim`, `aimAll`, `shadeGrid`), `card.css` | Fermi: la direzione è scritta una volta sola (`--sx`, `--sy`) sugli elementi che la usano, cioè le ombre e la molecola Leggendaria (`USERS` in `sun.js`), al disegno, al cambio di tab, al ridimensionamento e quando un pannello è salito (fine della sua animazione; prima a ogni animazione CSS finita nella pagina). Sono registrate con `@property` e non si ereditano (`base.css`): scritte sulla scatola dell'oggetto, come prima, ricalcolavano lo stile di tutti gli elementi della carta; il CSS ne fa il `translate` dell'ombra, e le animazioni dell'ombra (ondeggiamento, salto, giro, entrata, uscita) la allungano o accorciano lungo la stessa direzione. In movimento (bustina e carta trascinate, carosello che scorre, mano, carte in volo) chi muove l'oggetto scrive il `translate` dell'ombra a ogni fotogramma, mai una variabile CSS sulla carta. Le posizioni si misurano come saranno a pannello fermo (`restRect`: toglie lo spostamento dei contenitori che si stanno animando, come il pannello che sale; prima l'ombra del carosello si riposizionava a pannello aperto), e la prima direzione dell'ombra del campo è scritta sull'ombra nuova prima che il browser la disegni, quindi senza la sua transizione di 0,3 s (`put()` in `fight.js` misura lo slot prima di scriverci la carta; fino al 23/12/2026 serviva la classe `.sun-new`, perché prima l'ombra partiva dalla direzione predefinita e scivolava al suo posto quando la carta atterrava, e l'entrata della carta avversaria finiva con un salto). La carta che vola dalla pila allo slot finisce nella posa da cui parte il suo ondeggiamento (`.landed`: un quarto del ciclo, dritta e 2 px più in alto, ombra 15% più lontana; prima l'ondeggiamento partiva inclinato e la carta scattava di 2-3 gradi all'arrivo). Nella mano la carta trascinata si solleva meno della bustina (`HAND_RISE`), così l'ombra non si stacca troppo. Le carte che volano nello slot (dalla pila e dalla mano) portano con sé la loro ombra, che arriva dove c'è quella dello slot (altezza del campo, `FIELD_Z`; sfocatura uguale alla fine). Anche l'ombra della molecola Leggendaria segue la luce durante il volo (pila: animazione del suo `filter` dalla direzione della pila a quella dello slot; mano: `lean()` a ogni fotogramma, scritto solo se cambia) e torna fissa in CSS quando la carta si ferma; prima restava quella di partenza e cambiava di colpo all'arrivo nello slot. Griglia del mazzo: tutte le ombre in un solo livello sotto la griglia (`.g-sh`, una cella per carta, riscritta solo quando cambia: `shadeGrid`; i bordi della finestra, `--vt-top` e `--vt-bot`, sono scritti sul livello e non sulla griglia, dove ricalcolavano lo stile delle 111 carte), ingrandito attorno al punto sotto il sole e spostato da un'animazione legata allo scorrimento (`animation-timeline: view()`), sul compositor; l'ingrandimento sta solo nei keyframes, così ad animazione spenta lo strato resta sotto le carte. Apertura delle bustine (e creazione con la polvere): le ombre non sono dentro le carte ma in uno strato sotto di loro (`.rv-ground` in `.rv-spot`, `liftHTML` in `reveal.js`), ognuna piena dentro una scatola che `flight.js` muove come la sua carta (`.rv-gm`, `moverOf`), e lo strato ha l'opacità di un'ombra sola: quando la carta che esce passa sopra quella che entra, la sua ombra passa nello strato della nuova e dove si incrociano resta un'ombra sola, non più scura (con un solo sole due ombre sovrapposte non si sommano; deciso il 23/12/2026). Dove l'ombra della carta che esce cade sulla carta nuova, una sua copia ritagliata sulla carta (`.rv-cast`, `cast()` in `reveal.js`, a ogni fotogramma solo durante l'uscita). La griglia della collezione non ha ombre (deciso il 23/12/2026: con il dettaglio aperto la pagina smette di scorrere, l'animazione si spegneva e le ombre comparivano storte). Misurato (23/12/2026): un'ombra animata per carta faceva 274 livelli (ogni carta promossa per sovrapposizione), lo strato unico nessuno in più; le animazioni con `var()` nei keyframes (`ftshade`, `pkshade`) hanno gli stessi livelli dei valori fissi | da provare sul telefono (soprattutto lo scorrimento della collezione) |
| Interruttori | `base.css` `.switch` | transizione di background e transform | ok |
| Pannelli trascinabili per chiuderli | `js/ui/sheet.js` | trascinamento, poi transizione; a fine corsa un timer, non `transitionend` | ok |
| Alone colorato dietro le schermate (`--glow`) | `card.css` `.glow`, `reveal.js` `glowIn` | il colore cambia subito, l'alone appare e sparisce con una transizione di `opacity` (classe `.glowing`) | ok (ottimizzato: prima la transizione del colore dentro il gradiente ridisegnava tutto lo schermo per 0,4 s) |

### Tracker

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Anello del timer | `tracker.css` `#ring` | transizione di `stroke-dashoffset` e `stroke` | ok (SVG piccolo) |
| Secondo anello, sopra la media | `tracker.css` `#over`, `tracker.js` | transizione di `stroke-dashoffset` di due cerchi (bordo e rosso scuro); tornato a 0 (Annulla) si nasconde dopo il rientro (`visibility` ritardata di 0,5 s) | ok (SVG piccolo), da provare sul telefono |
| Barre del grafico | `tracker.css` `.bar i` | transizione di `height` | ok: ricalcola l'impaginazione, ma solo quando cambiano i dati e su pochi elementi; con `scaleY()` gli angoli arrotondati si schiaccerebbero. Lasciata |
| Numeri che scorrono: risparmi (centesimo per centesimo), media della settimana (un decimale alla volta), tempo alla prossima bustina (minuto per minuto, nel tracker e nella tab Bustine) e la sua barra | `js/ui/roll.js` (`roll`), usato da `tracker.js` e `packs.js` | JS in `requestAnimationFrame`, un solo orologio per tutti: quello che cambia scorre insieme e finisce nello stesso momento. 450 ms (`ROLL_MS`), uscita morbida; a ogni cambio riparte dal valore mostrato e dura quanto restava + 120 ms (`ROLL_MORE`), mai più di 900 ms (`ROLL_MAX`): 200 tocchi di fila non si sommano. Il primo disegno, la pagina nascosta e "riduci movimento" vanno subito al valore. Le cifre sono `tabular-nums` (non ballano); la misura per far stare il numero nel riquadro (`fitTop`) si fa solo all'inizio (sul testo più lungo fra prima e dopo) e alla fine, mai a ogni fotogramma. La barra cambia `width` (impaginazione a ogni fotogramma, ma su un elemento piccolo; prima era una transizione CSS di 0,5 s, tolta) | da provare sul telefono |
| Pulsante "+1" che pulsa al tocco | `tracker.css` `.pulse` (`smokepop`) + `tracker.js` | CSS a classe, transform; la classe si toglie a fine animazione | ok (corretto: si chiamava `pop` come quella di `duel.css`, che vinceva) |
| Dettaglio di un giorno: passare al giorno prima o dopo (N5, 31/12/2026). Il giorno vicino segue il dito ed entra; si passa oltre il 22% della larghezza o con un lancio (0,4 px/ms), un lancio all'indietro annulla; oltre oggi la riga cede al 30%. Anche con le freccine e le frecce della tastiera. L'altezza del foglio va da quella di un giorno a quella dell'altro insieme al dito | `js/ui/days.js` (`dayCarousel`), `tracker.css` `.days` | Tre pannelli sempre uguali (quello mostrato e i due ai lati): al rilascio il giorno cambia subito, i tre si riscrivono e la riga si sposta di un pannello, poi scorre a casa (Web Animations su transform e height, 0,26–0,32 s, curva dei pannelli; fine con un timer). Così i pulsanti agiscono sempre sul giorno al centro, e il ridisegno ogni 30 s non tocca la posizione. Col dito: transform e altezza scritti a ogni evento. "Riduci movimento": segue il dito, poi scatta senza animazione. Con CPU 4× nel Chrome del PC fotogrammi a 60 al secondo | da provare sul telefono |
| Penalità/guadagno che sale e svanisce | `packs.css` `.pk-pen.go` (`pen`) | CSS a classe, transform + opacity | ok (la classe si toglie dopo 1,9 s) |

### Bustine (apertura delle buste)

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Bustina che ondeggia in attesa, sopra la sua ombra | `packs.css` `.pk-float` (`float`), `.pk-shade` (`pkshade`) | CSS infinito, transform; l'ombra è un elemento sfocato che si sposta e rimpicciolisce | ok (misurato: fermo non ridisegna niente; l'ombra sfocata è disegnata una volta). Prima il ridisegno ogni 30 s riscriveva la bustina e faceva ripartire l'ondeggiamento: ora `showIdle` lo riscrive solo se cambia |
| Bustina trascinata | `drag.js` `grab()` | `requestAnimationFrame`: `translate`/`rotate`/`scale` sul pulsante (si sommano al `float`), 3D sul `.pack`, `translate`/opacity sull'ombra; ritorno a molla | ok (misurato: quasi niente raster mentre la tieni) |
| Bustina che esplode | `burst.js` `explode()`, da `packs.js` `unpack()` | Web Animations, transform + opacity. Carica (`CHARGE_MS` 620 ms): si inclina sotto il dito, si schiaccia, si gonfia e trema, e si rompe davvero **a partire dal punto toccato** (`hitOf()`: le coordinate del tocco sulla bustina com'è, anche inclinata mentre ondeggia; da tastiera o con un lettore di schermo poco sopra il centro). Nessuna crepa è disegnata: sono le fessure fra 24 schegge (`PACK_N`), ritagli della stessa immagine, con la luce sotto. Le crepe **corrono** dal punto verso i bordi in sei passi vicini (`RUN`, da 0,14 a 0,38 s): prima le schegge a punta intorno al tocco, poi quelle sempre più lontane (`beatOf`), e intanto si allargano. Poi le stesse schegge volano in 3D lontano da quel punto, con anello, bagliore e pezzetti che partono da lì, in un livello fisso su `body` (lo stage taglierebbe). Geometria in `shatter()` (pura e testata, anche toccando un bordo o un angolo): otto crepe lunghe dal punto ai bordi, più fitte verso il lato lontano; poi ogni parte si spezza di traverso, o si biforca dove è larga, e la crepa nuova si ferma su quelle che ci sono già; tratti dritti con spigoli, in comune fra le schegge vicine; il bordo di ogni scheggia è chiaro dove guarda la luce e scuro dall'altra parte (`splinter()`). **Chi è dipinto quando** (31/12/2026): l'immagine della bustina, il calore, l'anello e il bagliore non dipendono dal tocco e si dipingono mentre aspetta (`prepare()`); schegge e luce delle fessure si ritagliano dopo il tocco, a pochi ms per volta (`soon()` in `paint.js`), mentre la bustina si muove già sul compositor e prima che si apra la prima crepa. Durante la carica lo stage non taglia (`.uncut`) | ok (31/12/2026), da provare sul telefono. Misure prima e dopo sotto la tabella |
| Dieci bustine che esplodono a catena ("Apri 10") | `volley.js` `volley()`, `formation()`, da `packs.js` `unpack()` | Web Animations, solo transform + opacity, circa 1,1 s in tutto. La bustina che aspettava si scopre essere dieci: escono da sotto di lei e si dispongono in file da 3, 4 e 3 al centro dello schermo (0,34 s); esplodono una alla volta in senso orario, sempre più in fretta (`GAPS`, da 72 a 38 ms, un colpetto di vibrazione ciascuna), 5 schegge verso l'esterno e due carte in volo verso il centro, dove si ammucchiano; le due in mezzo, davanti al mucchio, esplodono insieme e lì c'è la prima carta (`unveil()`), grande quanto il mucchio. Ogni bustina, scheggia, luce e carta è un'immagine dipinta mentre la bustina aspetta (`prepareVolley()`, solo quando c'è il pulsante; quello che manca si dipinge poco alla volta dopo il tocco) e riceve subito tutta la sua parte, con il suo ritardo (`unseen()` in `burst.js`): durante lo scoppio la pagina non lavora. L'ombra di ogni bustina è già nella sua immagine, dalla parte dove la manda il sole. Le bustine spariscono con `scale(0)` e non con l'opacità, e i gruppi di schegge non hanno `scale`: ognuna di queste cose costava un passaggio di rendering in più per bustina a ogni fotogramma (da 2 a 10) | ok (rifatta il 31/12/2026), da provare sul telefono. Misurato (Chrome headless, 390×844 a 3×, CPU 4×, mediana di 5, 3 s dal tocco, prima e dopo): carta a 1,73 e 1,26 s; lavoro 913 e 789 ms; scheda grafica 205 e 167 ms; blocco più lungo 57 e 60 ms (il tocco stesso); fotogrammi persi 1 e 0 |
| Riepilogo di "Apri 10": le righe entrano da sinistra | `packs.js` `dealRows()`, `rowAhead()`; `packs.css` `.sum-pack` | Web Animations, transform. Le righe sono vuote (`.wait`, con il loro posto) e ricevono le carte una riga alla volta, ogni 70 ms, quando entrano; quelle sotto lo schermo dopo, o al primo scorrimento. Mentre l'ultima carta aspetta, una riga è disegnata una prima volta senza vederla (la prima volta di carte così piccole fermava la scheda grafica circa 70 ms). Ogni riga tiene il suo livello (`will-change`): riunite alla fine, si ridisegnavano tutte | ok (nuova, 31/12/2026). Il riflesso delle Epiche e Leggendarie gira solo sulle righe in vista (`watchShine`). Misurato come sopra, prima e dopo: blocco più lungo 140 e 37 ms, fotogrammi persi 9 e 0, scheda grafica 204 e 99 ms, lavoro 417 e 337 ms |
| Carte che escono dall'esplosione | `flight.js` `unveil()`, da `reveal.js` `deal(..., { from: 'burst' })` | Web Animations, transform: la prima carta è lì dov'era la bustina, grande quanto lei (`explode()` passa il suo riquadro), si gonfia con lo scoppio e si posa; la pila le esce da sotto 0,2 s dopo (`PILE_OUT`: disegnata insieme alla carta perdeva un paio di fotogrammi proprio allo scoppio) | ok (31/12/2026), da provare sul telefono |
| Pila delle carte ancora da girare, sotto quella che si guarda | `reveal.js` `pileHTML()`, `packs.css` `.rv-pile`, `flight.js` `PILE` | Ferma. Solo le carte che restano nella bustina corrente, anche in "Apri 10": la prima carta della bustina dopo sale dal basso con la sua pila (`rise()`). Al massimo 4 carte (`PILE_MAX`): la prima è un retro vero (si vede tutta quando la carta sopra si gira di taglio), di quelle sotto si vede solo il bordo e sono sagome chiare. Ognuna 4 px più in basso di quella sopra e l'1% più piccola. Stanno sul tavolo, una sull'altra: un filo d'ombra ciascuna; l'ombra della carta che fluttua (`.rv-ground`) cade su tutta la pila. I numeri sono in `PILE` e in `packs.css` (li confronta `tests/flight.test.js`) | ok (31/12/2026) |
| Carta presa dalla pila (bustine) | `flight.js` `draw()`, da `reveal.js` `deal(..., { from: 'pile' })` | Web Animations, transform; ombra con `translate` + opacity: parte dalla posa che aveva in cima alla pila (nessuno stacco), sale verso chi guarda e si posa, l'ombra le esce da sotto; la pila sotto sale di un posto (`pileUp`). Parte 120 ms dopo l'uscita della carta prima (`AFTER_LEAVE`) | ok (31/12/2026), da provare sul telefono |
| Carta vista che va via a destra (bustine; l'ultima solo nel riassunto di "Apri 10") | `flight.js` `leave()`, `reveal.js` `swap()` | Web Animations, transform + opacity, 0,42 s. La carta non è copiata né spostata (l'ondeggiamento ripartirebbe con un salto): resta nello stage, fissata dov'è (`position:absolute`, `.rv-gone`, sopra la nuova), e intorno si sostituisce il resto; parte dalla posizione attuale, anche a metà dell'entrata | ok (nuova, da provare). Misurato su PC, 900 ms intorno al passaggio: 2 Layout (fissarla e la carta nuova), 24 Paint, 19 RasterTask, meno di quanti ne fa il giro della carta in stile (22 contro 82 UpdateLayoutTree). Mentre ci sono carte da girare o che vanno via lo stage non ritaglia (`.stage:has(>.piled)`): su desktop è solo la colonna centrale, e le tagliava in alto e a destra; ai bordi dello schermo ritaglia `.views`. **Safari**: le ombre erano tagliate con un bordo dritto a sinistra e in alto mentre le carte si muovono (WebKit lascia la sfocatura fuori dalla misura del livello `.rv-ground`): ora `.rv-gm` ha un `box-shadow` trasparente che lo allarga, e `.rv-cast` ritaglia con `clip-path`. Da confermare su iPhone |
| Carta che sale dal basso | `flight.js` `rise()` | Web Animations, transform + opacity; non più usata (nella creazione con la polvere la carta della conferma resta e diventa quella da girare dal 23/12/2026: `settle()`, sotto; esce a destra con `leave()` prima che la schermata si chiuda) | ok |
| Carta della conferma della creazione che diventa quella da girare | `flight.js` `settle()`, da `reveal.js` `deal(..., { from: 'here' })` | Web Animations, transform, sulla carta e sulla scatola della sua ombra: dal posto di prima al nuovo, con un piccolo salto (ombra più lontana in alto) | da provare sul telefono |
| Carta da girare che ondeggia | `packs.css` `.rv-float`, `.rv-shade` (`ftfloat`, `ftshade` di `duel.css`) | CSS infinito, transform | ok |
| Salto della carta mentre si gira | `flight.js` `hop()` | Web Animations, transform, `composite: 'add'`: si somma all'entrata se la carta si gira mentre arriva (tenendo premuto) | ok |
| Carta della conferma "Crea" che entra dal basso | `packs.css` `.stage>.tcard` (`deal`) | CSS, transform + opacity | ok |
| Giro della carta | `card.css` `.tcard .in` | transizione 3D di transform, 0,55 s | ok |
| Etichetta "Nuova" / polvere | `packs.css` `.tag` | transizione di opacity + transform | ok |
| Carta neon appena girata: la molecola si accende come un tubo (due lampi, poi fissa); per una Leggendaria quando è atterrata | `reveal.js` `lightUp()`, `card.css` `.lights` (`lights`) | CSS a classe, solo opacity della molecola, 0,85 s | ok (la classe si toglie alla fine; con "riduci animazioni" non c'è) |
| Carta segreta appena girata: sembra la nicotina comune, poi un lampo e la molecola si gira nella sua forma | `reveal.js` `lightUp()`, `card.css` `.reflect` (`reflect`, `letters`), `.c-flash` (`flash`) | CSS a classe, transform e opacity, 1,15 s da quando la carta è atterrata; il lampo è un elemento aggiunto solo per quel momento; le lettere si rigirano quando la molecola è di taglio, così si leggono sempre dritte | nuova il 31/12/2026, da provare sul telefono. Con il processore 4 volte più lento: 1-3 fotogrammi da 33 ms in tutta la scoperta, le altre Leggendarie 0-2 |
| Carta segreta, la scoperta: carica e scoppio della Leggendaria con la luce che da oro diventa iridescente, raggi nei due versi | `reveal.js` `legendKit()`, `backdrop()` | Le stesse animazioni della Leggendaria: cambiano solo i colori dei canvas dipinti prima; in più un secondo canvas di raggi, copia del primo, che gira al contrario (transform) | come sopra |
| Carica della Leggendaria: la carta sale, tre battiti, trema | `reveal.js` `chargeUp()` (`LEGEND_MS` 1,75 s, `BEATS`) | Web Animations, transform sulla carta e sul livello degli effetti insieme; a ogni battito un anello e altre schegge del retro che si staccano, con la luce d'oro nelle fessure (`burst.js` `breakUp`, 20 schegge) | ok (24/12/2026), da provare |
| Leggendaria: buio e raggi dietro la carta | `reveal.js` `backdrop()`, `card.css` `.lg-back` | opacity del velo; i raggi sono un canvas da 400 px disegnato una volta, che gira (transform, infinito) finché la carta è lì: li toglie `glowIn()` quando il bagliore si spegne. Il centro (di raggi, scintille e schegge) è quello del posto della carta da ferma (`restRect` di `.rv-spot`), anche se la si tocca mentre arriva o fluttua | ok, da provare |
| Leggendaria: il retro va in frantumi e la carta piomba giù | `burst.js`, `flight.js` `slam()` | Web Animations; nessun giro: il fronte c'è già sotto il lampo. Atterra dopo circa 0,4 s (`SLAM_MS` · `SLAM_AT`) con un secondo anello, una scossa dello stage e il nome della rarità. Tutte le immagini sono canvas dipinti mentre la carta aspetta coperta (`legendKit()`), e il fronte è disegnato una prima volta, senza farsi vedere, in quel momento; compare due fotogrammi dopo il lampo (`afterBlow`) | ok, da provare. Misurato con un profilo nuovo, prima e dopo i canvas: vuoto più lungo da 278 a 73 ms (sotto il lampo), scheda grafica da 1660 a 490 ms |
| Carica della Leggendaria: alone che cresce | `card.css` `.fxlayer.charge .aura`, `.halo` (`charge`, `chargeHalo`) | CSS, opacity di due ombre fisse: una stretta che appare subito, una larga che appare piano | ok (ottimizzato: prima un `box-shadow` animato da 8 a 60 px; ridisegni durante la carica da circa 130 a 40 al secondo, quasi tutti una volta sola all'inizio, raster da 300 a 50) |
| Lampo bianco | `card.css` `.flash` | CSS, opacity di un gradiente a tutto schermo | ok (solo opacity) |
| Scintille che si raccolgono / esplodono | `card.css` `.gather`, `.burst` (`reveal.js`) | CSS, 18–26 elementi, transform + opacity; ognuno ha il suo alone (gradiente radiale) e la stella in un `::after` con `clip-path` | ok (ottimizzato: prima un `drop-shadow` sul contenitore ridisegnava tutte le scintille a ogni fotogramma; raster dell'esplosione da 44 a 1 al secondo) |
| Luccichii intorno alle Epiche e Leggendarie | `card.css` `.twinkle` | CSS infinito, come le scintille | ok (ottimizzato come sopra: era infinito) |
| Alone che respira (Epiche, Leggendarie) | `card.css` `.tcard.shine .aura` (`aura`), in `.in` | CSS infinito, opacity di un `box-shadow` fisso. Sta nella parte che gira (24/12/2026: prima era fuori, e la carta girava dentro un alone fermo) | ok |
| Riassunto di una bustina: le carte vanno ai loro posti | `reveal.js` `gather()`, `flight.js` `home()`, `slideIn()` | Web Animations, transform. Quattro carte arrivano in volo da sinistra, 70 ms l'una dall'altra, prima quelle che vanno più lontano (così nessuna passa sopra un'altra). L'ultima vista va da dov'è al suo posto: vola proprio la carta che era sullo stage, già disegnata (dalla posa in cui è, anche inclinata: `poseOf()`); quella del riassunto aspetta sotto senza farsi vedere (`.homing`) e prende il suo posto quando l'altra le è sopra, della stessa misura e con gli stessi angoli. Provato e scartato: far volare quella del riassunto ingrandita (sfocata, il browser la disegna piccola) o impaginata grande (65 ms fermi al tocco, per disegnarla). L'ombra che scende con lei è già della misura finale (`.hm-sh`); quella sul tavolo, l'alone e le scintille si spengono in 0,24 s; il riflesso di Epiche e Leggendarie continua da dov'era. Tutte le carte del riassunto hanno solo il fronte | ok (31/12/2026), da provare sul telefono |
| Riassunto di "Apri 10": bustine che entrano | `packs.css` `.sum-pack` (`deal`) | CSS con ritardo | ok |
| Percentuali delle bustine che spariscono durante l'apertura | `base.css` `#openRates` | transizione di opacity + transform | ok |

**Apertura della bustina singola, prima e dopo** (31/12/2026: Chrome senza finestra, processore rallentato 4 volte, profilo
nuovo, mediana di 5 prove, versioni alternate). Task più lungo e fotogrammi persi (saltati del tutto): esplosione 53 → 58 ms, 1 → 0; giro e
passaggio di due carte 30 → 32 ms, 7 → 2; volo nel riassunto 74 → 67 ms, 0 → 1. Il lavoro in più dell'esplosione (circa
470 → 600 ms in tutto) sono le schegge ritagliate dopo il tocco: prima si facevano mentre la bustina aspettava.

### Collezione

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Riflesso delle Epiche e Leggendarie | `card.css` `.front .c-in::after` (`sheen`), tagliato da `.c-in` con gli angoli interni della cornice | CSS infinito, transform di una striscia in `mix-blend-mode: soft-light` | ottimizzato il 22/12/2026: nelle griglie (Collezione, mazzo) gira solo sulle carte visibili (`.lit`, `watchShine()` in `card.js`, `IntersectionObserver`). Sulle carte impaginate fuori dallo schermo Chrome non lo metteva sul compositor e lo faceva girare sul thread principale: a ogni fotogramma stile e Layerize di tutta la pagina (200–475 ms ogni 2 s a CPU 4×, anche sotto il carosello), ora ~2 ms |
| Onde di luce della carta segreta, al posto del riflesso | `card.css` `.v-mirror .front .c-in::before`, `::after` (`wave`) | CSS infinito, 4,2 s, transform + opacity di due sfumature sotto la molecola, senza `mix-blend-mode`; nelle griglie solo sulle carte visibili (`.lit`), ferme come il riflesso mentre mano e pila si muovono | nuova il 31/12/2026, da provare sul telefono |
| Parallasse della molecola (Epiche: finestra su un fondo; Leggendarie in rilievo) | `card.css`, `lean()`/`leanStyle()` in `card.js`, `rail.js`, `flight.js` | z·tan θ calcolato in JS e scritto come `translate` della molecola e della parete di esagoni (`.c-wall`), e come `filter` (ombra) della molecola Leggendaria; in CSS solo le altezze (`--mol-z`, `--wall-z`). Angoli: carta presa e carte di lato nel carosello (`rail.js` `place()`), volo in battaglia (animazioni Web sulla molecola e sulla parete). Non nel giro né nel fluttuare (tolti il 22/12/2026: il giro faceva scivolare la molecola fino al bordo, il fluttuare era invisibile e ridisegnava la carta di continuo). Livello proprio (`will-change: translate`) per molecola e parete nel carosello (solo fronte visibile) e nelle carte in volo | ottimizzato il 22/12/2026, da provare sul telefono. Misurato: con variabili CSS ereditate si ricalcolava tutta la carta a ogni fotogramma; con variabili non ereditate la parete (un'immagine) si ridisegnava lo stesso; un'immagine SVG su un livello che cambia scala pure (ora è una PNG da canvas). Ora tenere un'Epica o una Leggendaria costa come una Comune |
| Carosello del dettaglio: la carta corrente grande, le vicine piccole e trasparenti | `album.css` `.cv-slide` | transizione di transform + opacity | ok |
| Carosello mosso a mano (prima scroll-snap) | `rail.js` | `requestAnimationFrame`: transform della riga; a molla verso la carta | ok. Il passo tra le slide si misura alla pressione, in `go()` e dopo un resize, non a ogni fotogramma: leggere `offsetLeft` dopo aver scritto il transform ricalcolava lo stile a metà fotogramma. Misurato: a ogni fotogramma c'è un `Layerize` di circa 0,4 ms (su PC), metà per la griglia della collezione dietro il pannello; togliere il transform alle slide vuote non cambiava niente. Da guardare solo se va a scatti sul telefono. Le slide lontane si disegnano, e la carta si segna come vista, solo a carosello fermo (`whenStill` in `album.js`; prima con un timer, che poteva cadere a metà di uno scorrimento). Misurato il 23/12/2026 (CPU 4×, 4 scorrimenti): compiti lunghi da 18 a 0, ricalcoli dello stile forzati da 350 a 0, elementi ristilizzati da 6755 a 3348 |
| Carta posseduta trascinata nel carosello | `rail.js` + `drag.js` (`held`, `back`) | `translate`/`rotate`/`scale` + transform 3D della carta; l'ombra (sorella della carta) segue salita, rotazione e dimensione; la carta esce dal pannello (`#cardDlg.loose`, che toglie il ritaglio del pannello quando il contenuto ci sta; calcolato quando il pannello è salito, `fitSheet` in `album.js`, non più a ogni presa e rilascio: cambiare `overflow` ricalcolava lo stile di tutto il carosello). Alla presa `take()` misura tutto prima di scrivere (prima 242 ricalcoli forzati, ora 1) | ok (ottimizzato: `will-change` sulla carta e sull'ombra solo mentre è tenuta; prima la carta era ricalcolata a ogni fotogramma, raster da 80 a 16 al secondo) |
| Carta posseduta in rilievo sopra la sua ombra | `album.css` `.cv-shade` | statica (elemento sfocato) | ok |
| Ombra che si gira con la carta (collezione, bustine, battaglie) | `flight.js` `turnShade()`, chiamata da `album.js`, `reveal.js`, `fight.js` | `requestAnimationFrame` per la durata del giro: calcola l'angolo dalla curva della transizione della carta (`TURN_MS` e `turnEase` in `flight.js`, uguali alla transizione di `.tcard .in` in `card.css`: se cambi una, cambia l'altra), senza leggere lo stile a ogni fotogramma come prima; se la carta torna indietro a metà giro riparte dall'angolo dov'è, mette `scale` in orizzontale (pari a \|cos\|) e opacity sull'ombra; la proprietà `scale` perché `transform` è dell'ondeggiamento CSS e `translate` di `hop()` | ok (nuovo, da provare sul telefono) |
| Giro della carta nel dettaglio | `card.css` `.tcard .in` | come sopra | ok |
| Creazione con la polvere | `album.js` + `reveal.js` | le stesse del giro nelle bustine | come sopra |

### Sfida (tab e mazzi)

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Bustina premio che ondeggia accanto alle battaglie | `duel.css` `.bt-mark.pk .pack` (`bob`) | CSS infinito, transform | ok |
| Contatore del mazzo pieno che lampeggia | `duel.css` `.dk-count.bump` (`dkBump`) | CSS a classe, transform + **`filter` + `box-shadow`** | ok (elemento piccolo, classe tolta a fine animazione). Un tocco durante il lampeggio non lo fa ripartire: tocchi continui danno un lampeggio regolare |
| Carte scelte nell'editor del mazzo | `duel.css` `.dkgrid .tile>.tcard` | transizione di transform; le carte non scelte si scuriscono subito, senza dissolvenza | ok (dal 23/12/2026: la dissolvenza di opacità su circa 100 carte, quando il mazzo si riempie, ricalcolava lo stile della griglia a ogni fotogramma; misurato con CPU 4×: elementi ristilizzati da 6157 a 2487, impaginazione da 99 a 20 ms) |
| Mazzo selezionato | `duel.css` `.dk` | transizione di `box-shadow` | ok (piccolo) |

### Battaglia

| Animazione | Dove | Come | Stato |
|---|---|---|---|
| Carte che entrano dai lati, inclinate in 3D | `flight.js` `deal()` | Web Animations, transform; ombra con `translate` + opacity | ok (nuova, da provare sul telefono) |
| Carte che galleggiano sul campo | `duel.css` `.ft-float` (`ftfloat`), `.ft-shade` (`ftshade`) | CSS infinito, transform 3D; l'ombra è un elemento sfocato (`filter: blur`) che si muove con transform | **controllare**: il blur dovrebbe essere disegnato una volta sola e poi solo spostato; verificare con "Paint flashing". Deciso: resta, ma ridotto (vedi "Da fare", punto 3) |
| Carta dell'avversario che salta mentre si gira | `flight.js` `hop()` | Web Animations, transform | ok |
| Carta vincente in alto, perdente grigia | `duel.css` `.ft-slot.win/.lose` | transizione di transform e opacity dello slot; il grigio (`filter: grayscale`) è sulla faccia della carta e sul valore | ok (ottimizzato: il filtro era sullo slot, sopra la carta che ondeggia, e veniva riapplicato a ogni fotogramma finché la carta restava grigia) |
| Valore della statistica che compare | `duel.css` `.ft-val` (`pop`) | CSS, `scale` + opacity | ok |
| Carte che volano nel mazzo o nel piatto | `flight.js` `fly()` | Web Animations, 37 fotogrammi di transform 3D calcolati sulla curva, copia della carta in un livello sopra il campo. La carta arriva girata e alta quanto il riquadro: perché gli angoli davanti non escano dall'altro lato, quando la punta è tutta dietro il riquadro (`hiddenAt`, negli ultimi istanti) una maschera fissa (`.fl-mask`) taglia quello che supera il centro del riquadro; parte circa 3 fotogrammi prima del necessario, perché sul telefono può arrivare in ritardo. La carta prosegue qualche pixel oltre il centro (`beyond`), così anche gli angoli dietro finiscono coperti. Non vale per il piatto, che è solo un numero (`hides`) (24/12/2026) | ok (nuova, da provare). **Controllare**: il primo fotogramma di una Leggendaria copiata (ha `isolation` e il riflesso) |
| Carte del piatto che volano al vincitore | `flight.js` `fly(…, { kind: 'lob' })` | come sopra, dorsi piccoli | ok |
| Carte della mano (difesa) e della pila (attacco) trascinate, riordinate, giocate | `hand.js`, `pile.js`, `drag.js` (`held`, `write`, `castShade`) | `requestAnimationFrame`: transform della carta, `translate` + opacity dell'ombra, ognuna su un livello suo già da ferma; il riflesso è in pausa finché qualcosa si muove (`.mv`) | ok (24/12/2026), da provare sul telefono. Misurato trascinando una Leggendaria (Edge headless, 390×844 a 3×, CPU 4×), difesa / attacco: attività di raster per fotogramma da 2,6 / 2,4 a 0,1 / 0,4; passaggi di rendering da 4,4 / 6 a 1,4 / 1,7; GPU da 1,9 / 1,1 a 0,3 / 0,4 ms; thread principale solo da 5,1 / 5,1 a 4,3 / 4,7 ms (è il costo di spostare le carte da JS). Una carta che va nello slot arriva nella posa da cui poi parte l'oscillazione del campo (`LANDED` in `sun.js`, `.landed` in `duel.css`: dritta, 2 px su, con l'ombra dello slot), sia dalla pila sia dalla mano: prima dalla mano arrivava dritta e si inclinava di colpo di 2-3 gradi, con l'ombra che saltava |
| Riquadro del mazzo che pulsa a ogni carta che arriva | `flight.js` `pulse()` | Web Animations, `scale` + `rotate` + **`filter: brightness`** | ok (piccolo) |
| Vetro dei pulsanti della pila che sparisce in volo (resta solo quello scelto) | `duel.css` `.pl-c.plain`, `pickPile` in `fight.js` | nessuna: un solo fotogramma a metà del volo; niente cambia misura | ok (24/12/2026), da provare sul telefono. Con una dissolvenza di 0,2 s ogni vetro prendeva un livello suo. Misurato nel volo (Edge headless, 390×844 a 3×, CPU 4×, mediana di 5): passaggi di rendering per fotogramma 1,7 con la dissolvenza, 1,4 senza; ridisegni 56 e 47. I quadrati e il vetro non pesano più delle barrette di prima: trascinando una carta (pila e mano) il ridisegno per fotogramma è quasi zero in tutte le versioni |
| Carta ripresa dallo slot (attacco, sfida tra due telefoni) | `repick` in `fight.js` (`BACK_MS`) | Web Animations: la carta scende fuori dallo schermo (transform, 0,32 s) mentre la barra e le carte dell'altro si dissolvono (opacity), poi risale la pila | ok (24/12/2026), da provare sul telefono |
| Le 3 carte coperte dell'altro che salgono per fare posto alle barre (difesa, sfida tra due telefoni) | `tapMark` in `fight.js` (`ROOM_MS`), `.ft-bars.after`, `fhin` in `duel.css` | Web Animations: transform, 0,42 s, dalla posizione di prima a quella nuova; le barre entrano da sinistra 0,16 s dopo. All'arrivo le carte salgono una dopo l'altra (translate, opacity) | ok (24/12/2026), da provare sul telefono |
| Carta dell'altro che si gira, scelte forma e statistica (difesa, sfida tra due telefoni) | `turnFoe` in `fight.js` (`TURN_WAIT`, `TURN_MS`), `hop()` e `turnShade()` di `flight.js` | Come la carta del computer al confronto: transizione CSS del giro, un saltello, l'ombra che si stringe. Il fronte entra nella pagina solo in quel momento | nuova (30/12/2026), da provare sul telefono |
| Statistica attaccata che si evidenzia (difesa; in attacco il vetro resta dal pulsante scelto allo slot) | `duel.css` `[data-hit]`, `hit()` in `fight.js` | il vetro (`.c-stats::after`) compare con una transizione di opacity, 0,3 s, solo sulla carta già sul campo; nella mano c'è già quando sale | ok (24/12/2026), da provare sul telefono |
| Barre delle statistiche che entrano, escono, scattano via | `duel.css` `.sb` (`sbin`, `sbout`, `sbgo`) | CSS, transform | ok |
| Barra scelta che si accende | `duel.css` `.sb.pick` | transizione di transform, **`background`**, **`box-shadow`** | ok (piccolo) |
| "Sta scegliendo…", "Tocca per continuare" che respirano | `duel.css` `.ft-msg.wait`, `.ft-hint>span` (`breathe`) | CSS infinito, opacity | ok (dal 23/12/2026). "Tocca per continuare" respira sul testo dentro, non sul `.ft-hint`, che ha già l'entrata `popin`: due animazioni di opacità sullo stesso elemento Chrome non le dà al compositor (`incompatibleAnimations`), e il respiro ridisegnava la battaglia a ogni fotogramma. Misurato con CPU 4×, battaglia ferma per 2 s: da 1556 a 31 ms di lavoro |
| Spareggio: pillola, cornice rossa, numeri che battono | `duel.css` `.ft-turn.sd`, `#fightDlg.sudden::before`, `beat`, `sdpulse` | CSS infinito, `scale` e opacity di un'ombra interna fissa | ok |
| Spareggio: scritta che entra | `duel.css` `.ft-sd` (`sdin`) | CSS, `scale` + opacity | ok |
| Fumetto del tutorial | `duel.css` `.coach` (`popin`) | CSS | ok |
| Fine: raggi che girano dietro la vittoria | `duel.css` `.win .end-bg::before` (`spin`) | CSS infinito, rotate di un quadrato di 760 px con gradiente conico e maschera | **controllare**: livello grande, ma solo transform; verificare che non si ridisegni |
| Fine: titolo, coriandoli | `duel.css` `.end-t` (`popin`), `.confetti i` (`fall`) | CSS, transform + opacity, 28 coriandoli | ok |

## Da fare

Da fare **dopo** aver provato sul telefono le animazioni della battaglia (`flight.js`), così si parte da quello che
funziona. Le tre animazioni nuove dovrebbero usare lo stesso motore: un modulo di trascinamento (per esempio
`js/ui/drag.js`) con la parte pura (posizione, inclinazione, ritorno) testabile in Node, come `flight.js`.

### 1. Carta della collezione trascinabile — fatto (`rail.js`, `drag.js`), da provare sul telefono

**Cosa**: nel dettaglio della collezione (il carosello), una carta posseduta si può afferrare e trascinare, a destra
e a sinistra, e segue il dito in modo fluido, inclinandosi a seconda di **dove la afferri**. Le carte non ancora trovate restano come adesso, senza animazione.

**Come funziona**:

- La carta segue il dito **con un ritardo morbido**: a ogni fotogramma si avvicina alla posizione del dito (più lo
  scarto di dove è stata afferrata) di una frazione, con un `lerp`. La velocità al secondo
  (`TUNE.follow` in `drag.js`) è 26 per la bustina, 30 per la carta del carosello (`CARRY` in `rail.js`). **Nel
  carosello il ritardo non è nello scorrimento**: la riga segue il dito uno a uno (con il ritardo non si riusciva a
  scorrere velocemente), il ritardo resta solo nella rotazione, nell'inclinazione, nella salita e nel su e giù.
- **La leva**: quanto il punto afferrato è lontano dal centro della carta, da -1 a 1 su tutti e due gli assi.
  Afferrata al centro (leva sotto 0,15) non si inclina.
- **La rotazione** è una coppia fisica: `(movimento.y × leva.x) − (movimento.x × leva.y)`, per al massimo 12°,
  moltiplicata per la forza della leva e per la velocità (da ferma a una velocità minima non si inclina). Anche la
  rotazione arriva con un `lerp` (10 al secondo). Così una carta presa per l'angolo in alto e tirata a destra
  ruota come se la tirassi davvero da lì.
- **Al rilascio** torna al suo posto, posizione con `lerp` 12 al secondo e rotazione 8 al secondo.

In più c'è un'inclinazione 3D (`rotateX`/`rotateY`) verso il punto afferrato, e l'ombra che si
allontana e si sfuma mentre la carta è sollevata.

**Deciso: il trascinamento è lo scorrimento.** Il carosello già scorre con il dito a destra e a sinistra
(scroll-snap): il dito sposta la carta, che si inclina secondo la leva e si porta dietro il carosello. Se la lasci
dopo averla spostata abbastanza (o con un colpo veloce) passa alla carta dopo, altrimenti torna al centro. Serve
togliere lo scroll-snap e muovere il carosello a mano. Le carte del dettaglio stanno **ferme** (niente
ondeggiamento): si muovono solo quando le trascini.

Il tocco senza movimento (sotto circa 8 px) deve continuare a girare la carta.

**Com'è fatto**: il carosello non usa più lo scroll-snap: la riga si muove con un transform (`rail.js`), una carta
per gesto come prima. La riga segue sempre il dito uno a uno, dal primo pixel. **La carta posseduta al centro si
prende subito, in ogni direzione** (dal 22/12/2026: da muovere per gioco, come una carta vera): in più ruota, si
inclina e si solleva (lag di `drag.js`) e segue il dito anche in su e in giù, del tutto; lasciata, torna al suo
posto a molla con un piccolo rimbalzo. Sotto gli 8 px è un tocco e la gira. Su quella carta il pannello non scorre
(`touch-action: none`): scorre toccando fuori dalla carta. Sulle altre carte, dopo 8 px si decide: in orizzontale è
uno scorrimento, in verticale il dito è del pannello e la riga torna a posto (anche dopo un tocco). Si passa alla
carta dopo (solo col movimento in orizzontale) oltre il 22% del passo o sopra 500 px/s.
Ci sono anche l'inclinazione 3D (la carta si solleva dal lato dove la tieni), l'ombra e il ritorno a
molla; le frazioni per fotogramma sono calcolate dalla durata del fotogramma (`1 - e^(-k·dt)`).

**Costi da tenere d'occhio**: il trascinamento muove solo `transform` di una carta, con `requestAnimationFrame`;
`touch-action: none` solo sulla carta afferrabile, `setPointerCapture` per non perderla. Il carosello ridisegna solo
la carta la cui firma cambia (vedi CLAUDE.md): la posizione trascinata è stato temporaneo dell'interfaccia e va
protetta dal ridisegno ogni 30 s.

### 2. Bustina trascinabile — fatto (`drag.js`, `packs.js`), da provare sul telefono

**Cosa**: nella tab Bustine, la bustina da aprire si può premere e trascinare senza rilasciare: **non si apre**,
segue il dito in modo fluido, inclinandosi a seconda di dove la afferri (stesso motore della carta), e quando lo
lasci **torna al suo posto**, con un piccolo rimbalzo. Un tocco senza movimento la apre come adesso. Quando non la
tocchi **continua a ondeggiare** come adesso (`float`), sopra la sua ombra (punto 3).

**Attenzione**:

- Oggi la bustina è un `<button>` che si apre al `click`: dopo un trascinamento il `click` va ignorato.
- La tab Bustine non deve scorrere (`body.lock`): la bustina trascinata non deve far scorrere niente né uscire
  dallo stage in modo da allargarlo.
- La bustina grigia (nessuna bustina da aprire) non si trascina.
- Con "Apri 10" il pulsante resta com'è.

### 3. Ombra e rilievo — fatto

**Deciso**:

- **Carta nel dettaglio della collezione**: ferma, sollevata, con un'ombra sotto, in 3D. Si muove solo trascinata
  (punto 1). Le carte non trovate restano come adesso.
- **Bustina da aprire**: continua a ondeggiare, ma con l'ombra sotto che si allontana e si rimpicciolisce quando
  la bustina sale (come le carte in battaglia).
- **Carte in battaglia**: continuano a ondeggiare, un po' meno di prima (ridotto: `ftfloat` sposta di 4 px e
  inclina di 1,8–2,5°, prima 6 px e 2,5–3,5°).

**Dal 23/12/2026** le ombre non vanno più tutte in basso a destra: le proietta un sole sopra lo schermo (vedi
"Generali", e `sun.js`).

**Come** (proposta): la stessa ombra staccata della battaglia (`.ft-shade`: un elemento sfocato, spostato in basso a
destra), più un'inclinazione 3D fissa e leggera o un riflesso di luce sul bordo, per dare spessore. Quando la si
afferra (punti 1 e 2) l'ombra si allontana e si sfuma, come se la carta si sollevasse di più.

### 4. Apertura delle buste più bella

**Fatto il 24/12/2026**: la bustina esplode (`burst.js`, vedi la tabella "Bustine"). Le carte entrano una alla volta
e si girano al tocco.

**Rifatta il 31/12/2026** (bustina singola): si rompe dal punto toccato, dentro c'è la pila delle carte, si tocca
ovunque per andare avanti e nel riassunto le carte volano al loro posto.
**Rifatta il 31/12/2026 anche "Apri 10"** (`volley.js`): dieci bustine in file che esplodono a catena e versano le carte in un
mucchio. Provate e scartate: il ventaglio che esplode da sinistra a destra (le bustine si coprono, non si contano, e le schegge
cadono sulle carte) e l'anello che gira, si stringe e scoppia in una volta sola (un solo scoppio, 50 schegge tutte insieme
sopra la prima carta). Quello che segue è la storia di prima.

**Lo scorrimento delle carte — deciso: come ora, ma più belle. Fatto** (`flight.js` `rise()`, `reveal.js`). Sempre una carta alla volta, ma entra in 3D con
l'ombra, come le carte in battaglia (`flight.js` `deal()`): arriva inclinata e sollevata, si assesta, l'ombra le
viene sotto; e si gira con lo stesso salto della carta dell'avversario (`hop()`).
**Poi: entra da sinistra ed esce a destra. Fatto** (`flight.js` `deal()` e `leave()`, `reveal.js` `swap()`): la
carta presa si solleva e va via a destra, la prossima entra da sinistra sotto di lei, come in battaglia.

**Lo strappo — scartato**: la bustina esplode, non si strappa (in CSS uno strappo non viene bene). Le idee raccolte, delle
quali resta possibile solo il presagio della rarità:

- **Striscia che vola via**: si strappa la striscia in alto della bustina, che vola via ruotando; la bustina trema
  un attimo e le carte escono dall'alto.
- **Strappo col dito**: si trascina il dito lungo il bordo per aprirlo. Il tocco semplice deve continuare ad aprirlo,
  e il gesto va distinto dal trascinamento del punto 2.
- **Presagio della rarità**: prima di aprirsi, il bordo della bustina si illumina del colore della carta più rara
  che contiene. Si somma bene alla carica della Leggendaria che c'è già.

Scartato (scelto "come ora, ma più belle"): il ventaglio. La pila di carte coperte e le carte che volano nel riassunto,
allora rimandate, ci sono dal 31/12/2026.

**Vincoli**: tenere premuto per far andare avanti le carte da solo deve continuare a funzionare; "Apri 10" apre
fino a 50 carte, quindi ogni carta deve costare poco (niente nodi in più per carta, solo transform e opacity);
con "riduci animazioni" niente movimento.
