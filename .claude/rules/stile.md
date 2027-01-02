---
paths:
  - "css/**"
  - "js/ui/**"
  - "index.html"
---

# Icone, disegni e colori

- **Niente emoji né caratteri Unicode come icone** (↶, ✕, ‹ ›…): ogni simbolo è un disegno SVG nello stile dell'app.
  Icone piccole: SVG `viewBox="0 0 24 24"`, `fill="none" stroke="currentColor"`, tratto arrotondato, come `ICONS` in
  `js/ui/card.js`; in un `::before` CSS, SVG in data URL (vedi `.wk-down`). Disegni dei popup (`.popicon`, 72px):
  SVG `viewBox="0 0 64 64"`, di due tipi. Concetti e occasioni (benvenuto, domenica, feste, sfida, mazzo): una
  piastrella come l'icona dell'app (`<use href="#art-t-<colore>"/>`: angoli continui di iOS, un solo colore sfumato,
  luce in alto e bordo di vetro, ombra del suo colore) con sopra un simbolo bianco pieno e semplice (`#fff`, i livelli
  dietro più trasparenti, ombra `art-gsh`) e al massimo un dettaglio colorato (la stella, l'impugnatura). Oggetti del
  gioco (bustine, polvere): l'oggetto com'è nell'app (`art-pack`; `art-pk0` senza simbolo), con l'ombra del suo
  colore (`art-glow`). Niente stelline sparse. Piastrelle, sfumature e ombre sono definite una volta in `index.html`
  (`.art-defs`, id `art-*`): riusale e aggiungi lì le nuove.
  I colori che cambiano col tema vanno in variabili CSS con `light-dark()` (es. `--tile-gloss` in `base.css`).
- **Colori delle rarità solo in `base.css`** (`--r1` … `--r5`): `RARITIES[r].color` in `cards.js` è `var(--rN)`, e
  nel CSS le carte usano `--rc`. Mai un esadecimale di rarità altrove; le tinte derivate con `color-mix()`. Non sono
  i colori dell'interfaccia: `--r2` vale come `--good`, ma si cambiano separatamente.
- **Colore d'accento solo in `base.css`** (`--accent`, `--accent2` più scuro, `--accent-hi` la luce in alto delle
  sfumature): uno dei 10 scelti nelle impostazioni (`ACCENTS` in `ui/settings.js`; i colori in `base.css`,
  `:root[data-accent=<id>]` per l'app e `[data-acc=<id>]` per il quadratino che lo mostra). Usa sempre le variabili,
  così ogni posto segue il colore scelto, con il testo bianco sopra: mai un esadecimale d'accento altrove; le tinte e le ombre con `color-mix(in srgb,var(--accent) N%,transparent)`,
  i disegni dei popup con `art-t-accent` (piastrella) e `art-bg-accent`. Il verde delle bustine (bustine, retro delle carte, contatori)
  è a parte: `--pack-a/b/c`, i colori della prima espansione, e `--pack-d`, il fondo scuro di ciò che le manca (ogni espansione avrà i suoi quattro). Su quei colori le scritte sono bianche. L'accento non deve somigliare a un colore di rarità, né richiamare rosso o arancione (`--bad`, "cancella").
- **Dimensioni dei testi: solo le otto di `base.css`**, `--t1` (12px) … `--t8` (50px): `font-size:var(--t3)`, `font:900 var(--t5)/1 Nunito,sans-serif`. Fuori
  scala solo ciò che è grande quanto il suo oggetto o il suo posto (carte in `cqw`, `clamp()`). `tests/text.test.js` lo controlla. Sotto i 350px di larghezza
  i testi lunghi scendono di un gradino: dopo una modifica guarda anche 320 × 568, in inglese e spagnolo.
- **Simbolo della rarità solo da `rarMark()` (simbolo intero) e `rarGem()` (un rombo, o la stella) in `card.js`**, e
  il suo stile solo nel blocco `.rmark` di `base.css`: tutte le misure vengono da `--rm` (il lato del rombo), il
  colore da `--rc`. Un posto nuovo usa quelle funzioni e imposta solo `--rm`; dentro una carta `rarMark(r, { own:
  false })`, perché il colore lo dà già la carta.

- **I riquadri inclinati sono solo per battaglie, mazzi e catalizzatori** (`skewX`; `.bt`, `.dk`, `.cb`, `.ct-slot`, `.cg-t`, `.cg-h`, `.al-cats`, `.sb`, `.ec`): niente altro nell'app
  si inclina. Restano dritti anche lì la scelta del mazzo nella Sfida (`.dx`, `.dx-box`: è alta), i pulsanti `.btn`, i popup e i testi da leggere (tutorial, QR).
- **Le scritte su un riquadro colorato hanno un'ombra**, da tre sole variabili di `base.css`: `--ink-sh` sotto le scritte del colore del tema (leggera nel tema chiaro), `--white-sh` sotto quelle bianche, `--btn-sh` (più leggera) sui pulsanti.
  **La polvere**, simbolo pieno e numero, è `--dust-ink` sugli sfondi del tema e `--dust-hi` con la sua ombra sui colori di un'espansione; mai contorni (le regole con `.dust` in `base.css`: aggiungi lì un posto nuovo). `--dust` è solo la tinta dei pulsanti che la spendono.
  Un'ombra sua solo dove il colore sotto lo chiede (giorni del calendario, battaglia da giocare e boss). Niente ombra su ciò che è bloccato o vuoto, sui bollini piccoli (`.badge`, `.new-dot`) e dove il fondo è tenue o bianco (badge della media, pill dell'editor del mazzo).

## Verifica dell'interfaccia

I test Node coprono solo la logica. Per l'interfaccia serve un browser: Chrome headless pilotato via DevTools Protocol
su `npm run serve`, viewport da telefono (390×844, e 320×568 per i casi stretti). In Chrome headless le animazioni CSS
non avanzano: verifica le classi o gli stati, non `animationend`.
