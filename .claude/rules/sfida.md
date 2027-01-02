---
paths:
  - "js/{hand,battle,enemies,duel,catalysts,pvp,run,relics}.js"
  - "js/ui/{duel,deck,fight,fightend,flight,foes,marks,hand,pile,catalysts,pvp,run,runart}.js"
  - "js/vendor/**"
  - "css/{duel,fight,run}.css"
  - "tools/sim-*.mjs"
  - "tests/{hand,battle,duel,catalysts,catalysts-ui,pvp,flight,run}.test.js"
---

# Sfida (battaglie a carte)

Regole e schermate: [docs/modalita-sfida.md](../../docs/modalita-sfida.md), [docs/variante-mano.md](../../docs/variante-mano.md)
(la "Mano di 3": mazzi da 8, 3 carte in mano; vale anche tra due telefoni), [docs/catalizzatori.md](../../docs/catalizzatori.md).

- **Il motore è puro** (`hand.js`, pezzi comuni in `battle.js`): stesso seme e stesse scelte = stessa partita. Su questo si
  regge la sfida tra due telefoni (`pvp.js`), che ricalcola la partita dalle mosse.
- **Mazzi e premi** stanno in `game.duel` (`duel.js`), creato al primo uso.
- **Un valore in battaglia si legge con `valueOf()` e le statistiche giocabili con `playable()`** (`hand.js`), mai dalla carta: i
  catalizzatori li cambiano.
- **Le regole dei catalizzatori sono scritte due volte**, in `catalysts.js`/`hand.js` e in `tools/sim-catalysts.mjs` (un test le
  confronta): si cambiano insieme, alzando `PROTO` in `pvp.js`. `CATALYSTS_ON` in `appsettings.js` li spegne.
- **Battaglia (`ui/fight.js`)**: un dialog a tutto schermo, non ridisegnato dal render ogni 30 s. I numeri dei riquadri
  contano le carte in volo (`ui/flight.js`) solo quando atterrano.
- **Due telefoni**: ogni carta in mano ha una forma (cerchio, triangolo, quadrato) da dire a voce (`playMove` in `pvp.js`). Si
  sblocca per tutti vincendo la prima battaglia contro il computer (`pvpHTML` in `ui/duel.js`).
- **Spedizione** (`run.js`, `relics.js`, `ui/run.js`; [docs/idea-roguelike.md](../../docs/idea-roguelike.md)), un prototipo nascosto (`RUN.gate`): i suoi
  catalizzatori entrano nel motore con `addEffects()` e si leggono con `effectOf()`; `catalystOf()` conosce solo quelli della collezione.
- **Le due librerie di `js/vendor/`** (QR) sono script classici caricati solo da `ui/pvp.js`: non vanno nei `modulepreload`, ma
  sì in `APP` di `sw.js`.
