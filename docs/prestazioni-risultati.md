# Prestazioni: a che punto siamo

Fotografia del **24/12/2026**, versione `a75b409`, presa a computer libero con `npm run perf -- tutte`
([come funziona](prestazioni.md)). Serve a sapere **dove intervenire** senza rilanciare i test. Le modifiche alle carte
arrivate subito dopo (`d5c8cf3`) sono state confrontate sulle 13 scene più a rischio: nessun peggioramento confermato.

I tempi sono in ms con il processore rallentato 4 volte: servono a confrontare le scene tra loro, non sono quelli di un
telefono preciso. **Blocco** = per quanto l'app non risponde al dito; sopra 50 ms si può sentire.

## Dove intervenire

In ordine di quanto si dovrebbe sentire. Le cause vengono dalle tracce; **le idee sono da provare**, non sono misurate.

| | Scena | Cosa succede | Causa | Idea |
|---|---|---|---|---|
| 2 | **Aprire l'editor del mazzo** | blocco di circa 270 ms, poi una settantina di fotogrammi persi (il vuoto più lungo è circa 300 ms) | prima l'impaginazione delle prime 15 carte, poi `filler()` (`ui/filters.js`): ogni gruppo di 6 carte occupa più di un fotogramma | provato il 31/12/2026 con 3 carte per volta: stessi fotogrammi persi e più lavoro, quindi restano 6 |
| 3 | **Aprire il dettaglio di una carta** | blocco di 154 ms al tocco | `ui/album.js`, il click sulla griglia: dopo aver aperto il pannello `row.go()` misura subito, e il browser ricalcola circa 1600 elementi in quel momento | capire perché sono 1600, se le carte disegnate sono tre |
| 4 | **Entrare in battaglia** | blocco di 141 ms al tocco su "Gioca" | 19 ricalcoli forzati: in `fight.start` si scrive e si misura a turno (`fitFoe`, la mano) | prima scrivere tutto, poi misurare tutto |
| 5 | **Scorrere il carosello**, e tenere una carta in mano | nessun blocco lungo, ma il thread principale è occupato per circa due terzi del tempo e ci sono 23 passaggi grafici per fotogramma (in battaglia 2–7) | soprattutto disegno e stile, a ogni fotogramma | **provarlo sul telefono**: è la scena in cui la scheda grafica conta di più, e qui si vede poco |

**Sistemati il 31/12/2026** (con altre finestre aperte: numeri indicativi, confronto con `af27c61`):
- **Aprire la Collezione**: subito solo le 12 carte sullo schermo, le altre dopo, una riga per fotogramma (`filler()`, in comune con
  l'editor del mazzo). Blocco 280-350 → 125 ms, la pagina compare dopo 109 ms invece di 212. Il lavoro in tutto sale di circa un
  terzo, sparso dopo l'apertura. I fotogrammi persi restano circa 45-50: dal 30/12 l'icona della tab si muove al tocco, e il tempo in
  cui la pagina si prepara, che c'era già, ora si conta.
- **Girare una carta nel carosello**: il retro si impagina quando la carta si è fermata, non al tocco (`readyBack` in
  `ui/album.js`). Blocco 28 → 11 ms.
- **Premere un pulsante** (confronto con `0121b5b`): l'ombra non è più animata (`ui/press.js`). Fotogrammi persi creando una carta 10 → 3,
  registrando sigarette 9 → 2; entrando in battaglia sparito un vuoto di 183 ms.
- **Falsi allarmi**: nelle scene `collezione-*` i fotogrammi persi dipendono anche da quali carte sono sullo schermo: il riflesso di
  Epiche e Leggendarie, nella parte in cui sta fermo, conta come fotogrammi mancati. Se cambiano le rarità, i numeri cambiano.
- **Scorrere l'editor del mazzo**: `scrollTop` si legge solo se ci sono ancora carte da riempire (non rimisurato).

La tabella qui sotto è ancora quella del 24/12.

**Al limite** (blocchi tra 50 e 80 ms): creare una carta con la polvere (76), filtrare la collezione (63), "Apri 10" (63),
il pacchetto che esplode (61), filtrare nell'editor (57), le carte che volano nei mazzi (51).

**A posto**: tutto quello che si trascina (pila, mano, pacchetto, carosello: blocchi tra 8 e 24 ms), la Leggendaria (31), la
fine della battaglia (34), e le schermate ferme, che non fanno lavorare quasi per niente il processore (3–9 ms in un
secondo e mezzo).

## Tutti i numeri

`dove` sono le parti più grosse del lavoro; `passaggi` sono i livelli che la scheda grafica disegna a parte a ogni
fotogramma (contano sul telefono).

| Scena | Lavoro | Blocco | Persi | Grafica | Passaggi | Dove |
|---|--:|--:|--:|--:|--:|---|
| collezione-apri | 590 | **352** | 24 | 169 | 8 | impaginazione 229, disegno 107, JS 101 |
| collezione-scorri | 1306 | 43 | 4 | 589 | 11 | disegno 593, impaginazione 357 |
| collezione-filtri | 631 | 63 | 22 | 191 | 7 | disegno 227, impaginazione 178 |
| collezione-ferma | 4 | 1 | 0 | 19 | 9 | |
| collezione-ridisegno | 210 | 17 | 1 | 36 | 9 | disegno 53, JS 44 |
| carosello-apri | 370 | **154** | 7 | 158 | 14 | stile 105, impaginazione 80, disegno 66 |
| carosello-scorri | 1828 | 43 | 13 | 606 | 24 | disegno 800, stile 406, JS 162 |
| carosello-trascina | 1587 | 24 | 5 | 477 | 25 | disegno 703, stile 347, JS 153 |
| carosello-gira | 715 | 12 | 0 | 288 | 23 | disegno 313, stile 113 |
| carosello-crea | 747 | 76 | 3 | 239 | 12 | disegno 236, stile 174 |
| mazzo-apri | 1136 | **274** | 73 | 300 | 29 | impaginazione 301, disegno 226, JS 166 |
| mazzo-scorri | 1734 | 49 | 0 | 548 | 14 | disegno 1042, impaginazione 274 |
| mazzo-scegli | 977 | 27 | 1 | 354 | 31 | disegno 486, stile 105 |
| mazzo-filtri | 591 | 57 | 7 | 256 | 23 | disegno 236, impaginazione 105 |
| battaglia-apri | 497 | **141** | 10 | 180 | 4 | disegno 133, impaginazione 127, stile 91 |
| battaglia-attacco-trascina | 738 | 13 | 7 | 223 | 2 | disegno 294, stile 175, JS 118 |
| battaglia-attacco-gioca | 781 | 45 | 16 | 297 | 4 | disegno 274, stile 209 |
| battaglia-mazzi | 816 | 51 | 1 | 270 | 5 | disegno 266, stile 176 |
| battaglia-difesa-arriva | 1014 | 44 | 1 | 364 | 5 | disegno 349, stile 249 |
| battaglia-difesa-trascina | 823 | 11 | 1 | 219 | 5 | disegno 264, stile 211, JS 139 |
| battaglia-difesa-gioca | 462 | 24 | 0 | 238 | 7 | disegno 155, stile 123 |
| battaglia-ferma | 9 | 1 | 0 | 88 | 4 | |
| battaglia-fine | 582 | 34 | 2 | 217 | 3 | disegno 179, stile 139 |
| pacchetti-fermo | 3 | 1 | 0 | 30 | 2 | |
| pacchetti-trascina | 512 | 8 | 3 | 123 | 2 | stile 158, disegno 129 |
| pacchetti-apri | 508 | 61 | 3 | 134 | 3 | stile 123, disegno 89 |
| pacchetti-gira | 677 | 33 | 1 | 178 | 3 | disegno 193, stile 179 |
| pacchetti-leggendaria | 1390 | 31 | 5 | 364 | 4 | stile 337, disegno 260 |
| pacchetti-dieci | 949 | 63 | 0 | 198 | 3 | stile 197, disegno 165, JS 137 |
| tracker-sigaretta | 602 | 35 | 9 | 292 | 2 | disegno 163, stile 138, JS 119 |
| tracker-sfida | 132 | 46 | 4 | 62 | 4 | impaginazione 31, disegno 24 |

Il "dove" viene dalle prove dello stesso pomeriggio sulla stessa versione, non tutte dello stesso giro: la somma non torna al
ms. I fotogrammi persi delle due scene del tracker sono ricontati (il primo conteggio ne segnava 47 e 33: erano
animazioni fuori dallo schermo, corretto in `trace.mjs`).

## Quando aggiornarla

Dopo aver sistemato una voce: `npm run perf -- <scena> --contro <commit di prima>` dice quanto si è guadagnato; poi si
aggiorna la riga e si toglie la voce. Per rifare tutta la tabella: `npm run perf -- tutte --solo`, a computer libero.
