# Variante del fronte della carta: senza numero, rarità nell'angolo della molecola

Documento di progetto per Claude Code. Descrive una modifica al fronte delle carte. **Applicata il 22/12/2026**
(markup, stile, sagoma della carta mancante, `decisioni.md`, `sw.js`; `total` tolto da `cardHTML`/`front`/`deal`),
verificata come in "Verifica". Fatto lo stesso giorno anche il componente unico per il simbolo (`rarMark`, `rarGem`,
blocco `.rmark` di `base.css`, misure da `--rm`: spazio 0,4, raggio 0,22, stella 1,58 volte il lato, alta quanto un
rombo e centrata dove starebbe un rombo). Senza `title` sul simbolo della carta (l'app è per il telefono).
Dal 30/12/2026 l'Epica non ha più 4 rombi ma una stella a 4 punte (vedi `decisioni.md`).

## Cosa cambia

1. **Niente numero di serie sul fronte.** La riga in alto (`.c-top`, "012 / 111" e simbolo della rarità) sparisce.
   Il numero resta dov'è già utile: nella griglia della Collezione, nella sagoma delle carte mancanti (`missingHTML`)
   e nei testi della creazione (`craft.title`, `craft.card`). Motivo: la collezione si segue dal raccoglitore, e lo
   spazio in alto rende di più alla molecola.
2. **Il riquadro della molecola parte dall'alto** e prende lo spazio della riga tolta. Non serve altro: `.c-art` ha
   già `flex:1`, quindi cresce da solo (circa +10% di altezza).
3. **Il simbolo della rarità va dentro il riquadro, nell'angolo in alto a destra**, più o meno dove è oggi. Il
   simbolo resta lo stesso per tutte le rarità (1-4 rombi, stella per la Leggendaria): non cambia niente nel suo
   disegno.
4. Sotto il nome resta la famiglia chimica, da sola nella sua riga, com'è oggi.

## Come farlo (riferito al codice al 22/12/2026)

### Markup (`front()` in `js/ui/card.js`)

Oggi:

```js
`<div class="face front"><div class="c-top"><span>${pad3(c.id)} / ${total}</span><span class="c-rar" title="${rarityName(c.rarity)}">${rarMark(c.rarity)}</span></div>
<div class="c-art">${wall}${moleculeSVG(c.mol, 'var(--art)')}<span class="c-form">${esc(c.formula)}</span></div>
…`
```

Diventa (senza `.c-top`; il simbolo è l'ultimo figlio di `.c-art`):

```js
`<div class="face front">
<div class="c-art">${wall}${moleculeSVG(c.mol, 'var(--art)')}<span class="c-form">${esc(c.formula)}</span><span class="c-rar" title="${rarityName(c.rarity)}">${rarMark(c.rarity)}</span></div>
…`
```

`total` resta nella firma di `front()`/`cardHTML()` solo se serve ancora altrove; `pad3` in `card.js` resta per
`missingHTML`. Un elemento in meno per carta (la riga e lo span del numero tolti): non peggiora il costo della
griglia (vedi "Trappole" in `CLAUDE.md`).

### Stile (`css/card.css`)

- Togliere la regola `.c-top`.
- Il simbolo nell'angolo, come la formula è nell'angolo in basso:
  `.c-art>.c-rar{position:absolute;top:3.4cqw;right:3.6cqw}`
  (provato così nella pagina di prova; `.c-form` sta a `right:3.2cqw;bottom:2.6cqw`, si può allineare a quello).
- Ordine di disegno: il simbolo viene dopo la molecola nel markup, quindi è disegnato sopra (posizionato, senza
  `z-index`, come chiede la trappola su `isolation`/`z-index` dentro la carta).
- **Parallasse** (Epica e Leggendaria, `lean()` e `--mol-z`/`--wall-z`): muove solo la molecola e la parete di
  esagoni, non il simbolo. Il simbolo resta fermo sul riquadro, come la formula: controllare che resti così e che la
  molecola inclinata passi sotto il simbolo senza scatti.
- **Leggendaria**: `.r-4 .c-art` non ha sfondo e ha `overflow:visible` (la molecola esce dal riquadro). Il simbolo
  sta comunque nell'angolo: controllare a occhio, nel tema chiaro e scuro, che la stella si legga sulla carta crema
  e oro.

### Molecole vicine al simbolo

Prova fatta su tutte le 111 carte (simbolo a `top:3.4cqw;right:3.6cqw`): **nessuna molecola tocca il simbolo**, non
serve cambiare niente. Le più vicine sono **Stirene** (n. 103, il doppio legame del vinile finisce appena sotto i
rombi) e **o-Toluidina** (n. 104, l'NH₂ sotto i rombi); poi Acido cianidrico (64), Diacetile (43), Cresoli (40),
Formaldeide (56). Se si sposta il simbolo, ricontrollare queste.

### Da aggiornare insieme

- `docs/decisioni.md`, punto **"Carta, fronte"**: oggi dice "in alto il numero (es. 007 / 111) e il simbolo della
  rarità". Va riscritto: niente numero; il riquadro della molecola parte dall'alto, con il simbolo della rarità
  nell'angolo in alto a destra e la formula in quello in basso a destra; poi nome, famiglia, statistiche.
- `sw.js`: cambiare il nome di `CACHE` (`quitpoket-vN`).
- La sagoma della carta mancante (`missingHTML`, `.miss.rar .c-rar` in `album.css`) ha già il simbolo in alto a
  destra: controllare che la posizione corrisponda a quella nuova della carta, così passando nel carosello da una
  carta posseduta a una mancante il simbolo non salta.

## Facoltativo: un solo componente per il simbolo della rarità

Indipendente dalla modifica sopra, ma conviene farla insieme visto che si tocca il simbolo. Oggi lo stesso simbolo è
disegnato in più posti con regole e misure separate:

| Dove | Markup | Stile |
|---|---|---|
| Fronte della carta | `front()` in `ui/card.js`, `<span class="c-rar">${rarMark(r)}</span>` | `.c-rar` in `card.css` (cqw: rombo 4, spazio 1,2, stella 8) |
| Sagoma della carta mancante | `missingHTML()` in `ui/card.js`, stesso `.c-rar` | `.c-rar` + `.miss.rar .c-rar` in `album.css` |
| Tabelle delle probabilità | `mark()` in `ui/odds.js`, `<span class="rmark" style="--rc:…">${rarMark(r)}</span>` | `.rmark`, `.bonus .rmark` in `base.css` (px: rombo 11, spazio 5, stella 20) |
| Filtri (collezione e mazzo) | `filterBar()` in `ui/filters.js`, `rarGem()` nel pulsante e nel menu | `.fbar` (`--rm: 11px`), `.fsym`, `.fic` in `album.css` |
| Gemme del mazzo (Sfida) | `gems()` in `ui/duel.js`, un `<i>` per carta, la stella copiata a mano | `.dk-gems` in `duel.css` |

La stella è scritta due volte (`STAR` in `card.js` e `gems()` in `duel.js`). Proposta: una funzione che restituisce
il simbolo completo con il suo contenitore (`rarMark(r)` → `<span class="rmark rm-${r}" …>`, non `.r-N`, che è la
classe della carta), una per il singolo rombo o stella (filtri e gemme), e lo stile in un solo blocco di `base.css`
con le misure derivate dal lato del rombo (es. `--rm`), che ogni posto imposta (`4cqw` sulla carta, `11px` nelle
tabelle). Senza elementi in più per carta: il simbolo è in ogni carta della griglia, 111 volte.

## Verifica

Chrome/Edge headless su `npm run serve`, viewport 390×844 e 320×568:

- una carta per rarità, nel tema scuro e in quello chiaro;
- le molecole più vicine all'angolo (Stirene, o-Toluidina, Acido cianidrico, Diacetile, Cresoli, Formaldeide);
- Epica e Leggendaria inclinate (parallasse) nel carosello del dettaglio;
- griglia della Collezione, carosello del dettaglio (anche il passaggio a una carta mancante), apertura di un
  bustina, creazione con la polvere, carte nella sfida.

Prove già fatte (pagina di prova fuori dal progetto, con le carte vere e la modifica applicata nel browser):
`C:/Users/albet/AppData/Local/Temp/claude/s/573921106525/scratchpad/variante-b-epica.png` (una carta per rarità) e
`…/scratchpad/variante-b-tutte.png` (tutte le 111). Sono in una cartella temporanea e potrebbero non esserci più.
