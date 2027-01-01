---
paths:
  - "js/ui/**"
  - "js/main.js"
  - "css/**"
  - "index.html"
---

# Interfaccia: pezzi comuni e trappole

Cosa fa ogni modulo è scritto nel commento in cima al file. Qui c'è quello che non si vede da un modulo solo.

## Pezzi comuni

- **Carta da girare**: una sola, in una bustina e nella creazione con la polvere: `deal()` in `ui/reveal.js` (carta coperta,
  carica della Leggendaria, giro, nome, etichetta). `ui/packs.js` e `ui/forge.js` decidono solo i testi.
- **Aspetto e nome di una versione** (neon, segreta): solo in `LOOKS` di `ui/card.js` (classe `.v-<id>` in `card.css`, testo `look.<id>`).
- **Immagini di quello che esplode** (schegge, luci, aloni): canvas dipinti da `ui/paint.js`, mai durante l'animazione, che le
  sposta e basta. Si dipingono nei momenti liberi mentre la bustina o la carta aspettano (`ahead()`; `prepare()` per la bustina,
  `legendKit()` per la Leggendaria, `prepareVolley()` per "Apri 10") o, per le schegge che dipendono dal tocco, subito dopo, a pochi ms per volta (`soon()`).
- **Aprendo una bustina, tutto lo schermo è la carta**: tocchi e pressione lunga si ascoltano su `document` (`ui/packs.js`, `.pk-all`).
- **Icone a tratto**: si disegnano con `svg()` di `ui/icons.js`, dove stanno quelle usate da più moduli.
- **Pressione dei pulsanti (`ui/press.js`)**: un effetto solo, dato da sé a ogni `button`: niente `:active` con `scale` nei CSS;
  chi non deve averlo va in `LEFT`.
- **Ombre degli oggetti di gioco (`ui/sun.js`)**: `--sx`/`--sy` le scrive `aim` sugli elementi in `USERS`, mai a ogni
  fotogramma; chi muove un oggetto scrive il `translate` dell'ombra da `ray()`. La griglia del mazzo e l'apertura delle bustine
  hanno le ombre in un solo livello (`shadeGrid`, `liftHTML`), la griglia della collezione non ne ha. Il perché e le altezze
  (`--z`): [docs/animazioni.md](../../docs/animazioni.md#ombre).

## Trappole

- **Stato temporaneo e ridisegno ogni 30 s**: come lo protegge chi ce l'ha già (una vista nuova deve fare lo stesso):
  - il carosello del dettaglio della collezione (`album.js`, `rail.js`): la traccia si costruisce solo all'apertura, con le carte
    disegnate solo vicino a quella corrente (`NEAR`); poi si ridisegna solo la carta la cui firma è cambiata, conservando il lato
    girato e la posizione, e mai la carta trascinata;
  - la sequenza di apertura (`ui/packs.js`): con `res` impostato `render()` non tocca lo stage, anche durante il salvataggio dentro `openPacks`;
  - la bustina da aprire: `showIdle` la riscrive solo se l'HTML cambia, mai mentre è trascinata (`drag.js`);
  - la barra dei filtri con il suo menu aperto (`filters.js`, collezione ed editor del mazzo): costruita una volta, il render non la tocca;
  - la battaglia: un dialog a tutto schermo che il render non ridisegna.
- **`dialog.close()` non chiude subito**: `sheet.js` lo avvolge per l'animazione di uscita (0,26 s). Durante
  l'uscita il dialog ha ancora l'attributo `open` ma `.open` è falso e ha `data-closing`: nei selettori usa
  `dialog[open]:not([data-closing])`; l'evento `close` arriva alla fine. Per chiudere senza animazione: `closeNow`.
  Un popup con `data-locked` si chiude solo con il suo pulsante: a Esc e "indietro" pensa `sheet.js`, non serve un listener.
- **Animazioni CSS a classe** (es. `.pk-pen.go`): togli la classe a fine animazione, altrimenti riparte quando la
  tab torna visibile.
- **La tab Bustine non deve mai scorrere**: `body.lock` (impostato in `route()`), altezze in `dvh`, lo stage si
  adatta (`flex:1; min-height:0`). Su telefono `100vh` è più alto dello schermo visibile: usa `dvh`.
