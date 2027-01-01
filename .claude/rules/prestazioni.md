---
paths:
  - "css/**"
  - "js/ui/**"
---

# Prestazioni di stile, impaginazione e animazioni

- **Finita una modifica a questi file, chiedi all'utente se vuole lanciare `npm run perf`: mai di tua iniziativa**, perché
  dura molti minuti. Se dice di sì (in background; non far girare altro intanto): prova nel browser solo le scene toccate, contro l'ultimo commit, e dice quali sono più lente e perché. Una
  scena "PIÙ LENTA" o "DA GUARDARE" va corretta, o detta all'utente con i numeri. Un'animazione nuova importante vuole la sua scena in
  `tools/perf/scenes.mjs`. Come si legge e come si aggiunge: [docs/prestazioni.md](../../docs/prestazioni.md).
- **Il costo delle carte è nello stile e nell'impaginazione, non nel JS**: 111 carte impaginate insieme rallentano
  ogni apertura di un popup. La griglia della collezione si costruisce solo con la tab visibile (`route()` la
  ridisegna quando la apri), con le stesse carte riscrive solo le caselle cambiate (chiave per casella: carta,
  posseduta, nuova), e le carte fuori
  dallo schermo saltano il lavoro (`content-visibility:auto`, per questo l'ombra sta sulla `.tcard` stessa).
  L'editor del mazzo tiene le caselle tra un'apertura e l'altra (le rifà solo se cambiano le carte possedute). A ogni
  apertura ci sono tutte, così si scorre subito fino in fondo, ma solo quelle sullo schermo (`firstTiles()` in `ui/filters.js`) hanno la
  carta, metà al tocco e metà dopo il primo fotogramma (`firstHalf()`): le altre sono vuote (`.wait`) e la ricevono a dissolvenza finita, o al primo scorrimento o filtro, due righe a
  fotogramma a partire da quella che si guarda (`filler()` in `ui/filters.js`). La Collezione fa lo stesso la prima volta, poi una riga a fotogramma. Impaginarle tutte insieme rallentava anche le aperture
  con le carte già pronte (24/12/2026). Le griglie (collezione e mazzo) usano `cardHTML(..., { mode: 'flat' })`: solo il fronte, senza il retro
  né il 3D del giro (impaginati e disegnati per niente). Il disegno delle molecole è in cache (`moleculeSVG`).
  I filtri non rifanno le carte: nascondono le caselle (`hidden`), dopo che il pulsante toccato è stato disegnato
  (`changed()` in `ui/filters.js`). `showTiles()` disegna subito solo le carte sullo schermo (`.now`) e le altre due righe
  a fotogramma (`.late`): da solo `content-visibility:auto` ne disegnava 36 invece di 12, vuote per un fotogramma. Provato e scartato (24/12/2026): tenere le caselle nascoste fuori
  schermo già impaginate. Con `content-visibility:auto` tornano vuote per un fotogramma, e `visibility:hidden`
  ricalcola lo stile di ogni elemento delle carte.
  Il carosello del dettaglio all'apertura disegna solo la carta, le due vicine dopo il primo fotogramma, le altre dopo l'apertura.
  In battaglia, quando si comincia in attacco, le carte della mano (nascosta) arrivano una alla volta dopo il tocco (`dressHand()` in `ui/fight.js`).
  Misurato (22/12/2026, 111 carte piatte): il costo è stile + impaginazione, e conta più *come* sono scritti gli stili
  che quanti elementi ci sono. **Una dichiarazione lunga che contiene `var()` si rianalizza per ogni elemento**:
  le barre delle statistiche con sfondi a più livelli e `var()` erano il ~20% del tempo della griglia. Su elementi
  ripetuti (5 statistiche × 111 carte) tieni i `var()` in dichiarazioni corte (`background-color`, `color`), i
  gradienti fissi con `currentColor`, e i valori come classi (`.v1`…`.v5`, generate in `card.js`) invece di
  `style="--v:…"`. Cambiare impaginazione (flex, altezza fissa, `contain`) non cambia niente. Una statistica è un solo
  elemento (`.st`: barra e icona insieme nel `::before`, tagliate da una sola maschera per statistica e valore: con due immagini separate il telefono le arrotonda ognuna per conto suo e il bordo intorno all'icona viene storto); i legami della molecola sono un solo
  `<path>`. Restano il testo SVG delle lettere degli atomi (~16%) e la formula (~7%).
  Ogni nodo in una carta pesa 111 volte: le icone delle statistiche sono maschere, non SVG. Le animazioni che girano sempre sulle carte (il riflesso) muovono solo
  `transform`/`opacity`: animare uno sfondo ricalcola stile e disegno di ogni carta a ogni frame.
  Niente `isolation`/`z-index` negativi dentro la carta per mettere un livello sotto un altro (con il giro in 3D
  della collezione raddoppiavano il tempo di costruzione della griglia): si usa l'ordine di disegno (gli esagoni
  del riquadro sono un `.c-wall` posizionato, la molecola è posizionata dopo). Fa eccezione solo la Leggendaria.
  Le linee della molecola si fermano prima delle lettere con un calcolo in `molecule.js`, non con una `<mask>` SVG
  (un livello in più da disegnare per carta), e il disegno non ha id: la stessa carta dà sempre lo stesso HTML, ed è
  questo che fa saltare la ricostruzione della griglia quando non cambia niente.
- **Niente variabili CSS cambiate a ogni fotogramma** (la parallasse, `lean()`/`leanStyle()` in `card.js`): scrivi da JS il valore
  finale (`translate`, `filter`) sull'elemento che si muove, e lascia in CSS solo le costanti (`--mol-z`). Misurato:
  una variabile ereditata cambiata sulla carta ricalcola lo stile di tutti i suoi elementi; una non ereditata
  sull'elemento stesso lo fa ridisegnare se ha un'immagine (sfondo o maschera), anche con un livello suo. Anche
  un'immagine SVG di sfondo su un livello che si muove e cambia scala si ridisegna a ogni fotogramma: lì serve una
  bitmap (gli esagoni sono una PNG fatta da un canvas in `card.js`).
  Nel JS che muove qualcosa a ogni fotogramma non leggere misure (`offsetLeft`…) dopo aver scritto stili: misura prima.
  Anche `innerHeight` e `document.documentElement.clientWidth` forzano l'impaginazione: la misura dello schermo è
  `screen()` in `sun.js`, tenuta fino al ridimensionamento. In un gesto (un tocco che fa partire dei voli) prima leggi
  tutto, poi scrivi tutto: ogni lettura dopo una scrittura impagina di nuovo la battaglia.
- **Lo stile ricalcolato da una classe o da una variabile su un contenitore pesa quanto quello che contiene**: una
  regola `html.x .views *` ricalcola tutto il documento quando cambia la classe; cambiare `overflow` di un pannello
  ricalcola tutto il pannello; una variabile scritta su una griglia (o sulla scatola di una carta) passa a tutti i suoi
  elementi. Scrivi le variabili sull'elemento che le usa, registrate con `@property` e `inherits: false` (come
  `--sx`/`--sy` in `base.css`), e nascondi con `visibility` sul contenitore invece che con regole sui discendenti.
  Lo stesso vale per le proprietà ereditate, anche quelle messe da un attributo: `inert` su un dialog ricalcola tutti i
  suoi elementi (per questo `sheet.js` blocca i tocchi con `deaf()`).
- **`:has()` con dentro `[hidden]`** (`:has(.btn[hidden])`): a ogni `hidden` messo o tolto in qualunque punto dell'app Chrome
  ricontrolla gli antenati. Una sola regola nell'elenco dei catalizzatori raddoppiava gli elementi ristilizzati nel tracker e
  nell'apertura del mazzo, e quasi triplicava quelli di ogni ridisegno. Meglio una classe messa dal JS (un test lo controlla).
- **Spegnere il riflesso delle carte sotto il velo dei catalizzatori in battaglia** non conviene (provato): meno passaggi grafici
  (da 7 a 3 per fotogramma), ma le carte si ridisegnano e il lavoro sale del 27%, quello della scheda grafica del 42%.
- **Un'animazione legata allo scorrimento (`animation-timeline: scroll()`) costa anche dove non scorre niente**: le sfumature ai bordi
  dei pannelli, su ogni dialog, facevano perdere una decina di fotogrammi a ogni tocco che tiene occupato il thread principale. Stanno
  solo sui dialog che scorrono: la classe `.scrolls` la mette `sheet.js` con un `ResizeObserver`, che legge le misure a impaginazione fatta.
- **Due animazioni della stessa proprietà sullo stesso elemento** (un'entrata con `opacity` e un respiro infinito con
  `opacity`): Chrome non le dà al compositor e le fa sul thread principale per sempre. La seconda va su un elemento
  dentro (`.ft-hint>span`). Una transizione di opacità su molte carte insieme (l'editor del mazzo) ricalcola lo stile
  di tutte a ogni fotogramma: lì il cambio è immediato.
- **Un elemento sfocato che si muove dentro un livello che si muove** (l'ombra sotto una carta trascinata) senza un
  livello suo fa rifare la sfocatura e ridisegnare tutta la carta a ogni fotogramma: `will-change` sull'ombra e sulla
  faccia, dato da ferme (dato alla presa, si disegnano proprio quando la carta deve partire).
- **`mix-blend-mode` su un livello animato** (il riflesso) costa alla GPU qualche passaggio di rendering in più per
  carta a ogni fotogramma: mentre le carte si muovono va nascosto con `opacity` + `visibility` (con la sola opacità
  zero i passaggi restano, in parte). Si contano nella traccia (categoria `viz`: `DirectRenderer::DrawRenderPass`).
- **Animazioni infinite sulle carte di una griglia** (il riflesso): Chrome non le mette sul compositor sulle carte
  impaginate fuori dallo schermo, e lì girano sul thread principale ridisegnando la pagina a ogni fotogramma. Nelle
  griglie il riflesso gira solo sulle carte visibili (`.lit`, `watchShine()` in `card.js`, da chiamare dopo ogni
  ricostruzione della griglia).
- **Effetti grandi e brevi (l'esplosione della bustina, la Leggendaria): il collo di bottiglia è la scheda grafica, non
  il JS.** Copie di elementi ritagliate con `clip-path`, `filter: blur` su un elemento la cui opacity è animata (sfocato di
  nuovo a ogni fotogramma), gradienti e `box-shadow` grandi: li disegna lei a metà animazione, e la prima volta deve
  anche preparare i programmi per farlo (200–400 ms fermi su un PC, molto di più su un telefono). Si dipingono prima su
  canvas piccoli tenuti fuori dalla scheda grafica (`willReadFrequently`), nei momenti liberi (`ahead()` in `ui/paint.js`), e
  l'animazione muove immagini pronte. La luce sfumata si dipinge a 128 px e si ingrandisce. Si misura con una traccia
  (`CrGpuMain`, fotogrammi mostrati) su un **profilo nuovo** del browser: con uno già usato il primo avvio non si vede.
- **Un effetto fatto di molte sfumature dentro un pulsante** (il vetro della spunta e dell'esagono della potenza) si ridisegna quando il pulsante si
  schiaccia, e la prima volta la scheda grafica ne prepara i programmi: 99 ms invece di 38, 5 fotogrammi persi di fila. Per questo il vetro è
  un'immagine trasparente sopra il colore pieno (`icons/glass`, `--glass-disc` e `--glass-hex` in `base.css`; come si rifà:
  [docs/prestazioni.md](../../docs/prestazioni.md)). Provati e scartati (2/1/2027): un livello suo (`will-change`) per ogni spunta, che sposta il costo sull'apertura
  della tab Sfida (vuoto da 83 a 283 ms); togliere da sole la sfocatura, la maschera o l'ombra, che non cambia niente.
