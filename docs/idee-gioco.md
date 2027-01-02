# QuitPoket: idee su cui riflettere

Qui ci sono solo le idee per il futuro. Le cose da realizzare stanno in [da-fare.md](da-fare.md), le regole in vigore in
[decisioni.md](decisioni.md). Altri tipi di set (traguardi, organi, varianti…) sono in [idee-nuovi-set.md](idee-nuovi-set.md).
La modalità roguelike è in [idea-roguelike.md](idea-roguelike.md).

Legenda: **[Deciso]** scelto da te · **[Proposta]** suggerimento di Claude, non confermato · **[Aperto]** da decidere

I numeri delle simulazioni tra set sono indicativi: fatti prima delle statistiche, delle rarità e dei punti del mazzo di adesso.

## 1. Nuovi set

- **[Deciso]** Ogni set ha un solo tema: niente droghe mischiate ad amianto o polveri sottili.
- **[Deciso]** Dimensioni libere: mini set da circa 60 carte, ma anche set più grandi di 111.
- **[Deciso]** Pull rate uguali per tutti i set: cambia solo il numero di carte.
- **[Deciso]** Alcune carte nuove possono essere più forti, ma un set nuovo non deve rendere inutile quello vecchio.
- **[Aperto]** Quale sarà il set 2.

### Candidati

| Set | Carte | Punti forti | Si disegna? | Note |
|---|---|---|---|---|
| Veleni naturali | circa 60 | Cuore, Polmoni | quasi tutto | preferito di Claude come set 2; fonti IARC ed EFSA, più stime |
| Casa e cosmetici | 60-80 | Riproduzione, Polmoni | quasi tutto | preferito di Claude come set 3 |
| Droghe e dipendenze | 60 | Dipendenza, Cuore | quasi tutto, tranne le miscele | bozza pronta; da ribilanciare quando uscirà |
| Industria e casa | 111 o più | Riproduzione, Cancro | quasi tutto | si sovrappone a Casa e cosmetici |
| Pesticidi | 40-60 | misti | quasi tutto | |
| Cosa mangiamo | 40-60 | Cancro, Riproduzione | a metà | la IARC misura la certezza, non quanto una cosa è pericolosa |
| Aria e lavoro | 40-60 | Polmoni, Cancro | poco | polveri e fumi non hanno una molecola |
| Radioattivi | 20-30 | Cancro | solo caselle | carte troppo simili tra loro |

- **[Proposta]** Lasciare fuori i medicinali salvavita (chemioterapici, talidomide).
- **Svapo:** poco adatto come set di sostanze, perché glicerolo, glicole propilenico, 2,3-pentandione e glicidolo sono già nel set 1.
- **Set 1:** pulegone, alcol furfurilico e metileugenolo sono candidati alla lista FDA, quindi potrebbe arrivare a 114 carte.

### Set droghe

- Bozza da 60 carte: 10 hanno i testi completi, a 50 mancano formula e descrizione. Quasi tutti i valori sono stime da verificare.
- **[Proposta]** Set facoltativo, senza dosi, modi d'uso o immagini invitanti, con un rimando ai servizi di aiuto.
- Le tabelle ONU dicono quanto una sostanza è controllata, non quanto è dannosa: non usarle come punteggio.
- La IARC non ha valutato eroina, morfina e fentanyl: non ereditano il gruppo 1 dell'oppio.

### Bilanciamento tra set

- La bozza delle droghe è troppo forte: 7,7 punti medi per carta contro 3,6. Vince il 67% delle volte a parità di rarità. Da riprovare con il limite di 16 punti per mazzo, che frena la differenza tra i set.
- La Dipendenza più comune è un pregio: oggi ce l'hanno 4 carte su 111, quindi attaccare con la Dipendenza batte quasi sempre. Con le droghe anche un 1 in Dipendenza, che oggi batterebbe il 96% delle carte, scende a circa il 64%.
- Le carte Cancro del set 1 diventano la risposta naturale ai mazzi di droghe.
- **[Proposta]** 3 o 4 carte davvero più forti per set, le altre al livello del set 1. Carte forti ma specializzate.
- **Il costo nel mazzo:** la rarità vale nel suo set, ma in battaglia i set si mischiano. Una droga Comune con Dipendenza alta costerebbe 1 punto e batterebbe quasi tutto il set 1: con il set 2 il costo va calcolato su tutte le carte in gioco, non dalla rarità.
- **Statistiche:** 5 vuol dire "tra le peggiori conosciute" in qualsiasi set. FDA e OEHHA non coprono droghe e molte tossine: servono fonti equivalenti per categoria e gravità, e una sola scala della Dipendenza per tutte le sostanze.
- **Rarità:** la regola del README si adatta da sola (una statistica comune nel set vale meno), ma le quote e il numero di Leggendarie vanno scelti di nuovo per ogni set.
- **[Proposta]** Due controlli: il miglior mazzo misto contiene almeno 3-4 carte vecchie; un buon mazzo solo vecchio vince almeno il 45% contro uno nuovo di pari rarità.

### Quando far uscire un set

- **[Deciso]** Si deve poter finire la collezione normale con agio, senza supporter e prima dell'uscita del set successivo.
- Servono circa 275 bustine per 111 carte, 300 comprando anche tutti i catalizzatori. Per 60 carte circa 140 e 180, stima da rifare quando si conosceranno le quote del set. La tabella è il caso migliore, con tutta la polvere in carte.

| Set | A 4 al giorno | A 3 | A 2 |
|---|---|---|---|
| 111 carte | poco più di 2 mesi | 3 mesi | 4 mesi e mezzo |
| 60 carte | poco più di 1 mese | 1 mese e mezzo | poco più di 2 mesi |

- **[Proposta]** Tra un set e il successivo: 4-5 mesi dopo un set da 111, 3 mesi dopo un mini set.
- Molti metteranno da parte bustine e polvere per il giorno dell'uscita: va bene, ma simulare anche questo caso.

## 2. Grafica dei prossimi set

- **[Deciso]** Nessun artista: tutto in HTML, CSS, SVG e JavaScript.
- Le molecole piccole si disegnano già con il sistema attuale. Quelle da 45-65 atomi sono da provare sulle carte piccole.
- **Proteine:** si possono fare come disegno a nastro, da coordinate reali del Protein Data Bank. Il prototipo `protein.js` funziona.
  - Fino a circa 150 amminoacidi si leggono bene; per quelle più grandi, una sola catena.
  - Quelle molto grandi (oltre 1.800 tracciati) vanno salvate come immagini già pronte.
  - Al posto della formula, il numero di amminoacidi.
- **[Proposta]** Icona SVG per l'origine (foglia, fungo, pesce, muffa, rana) e una cornice o uno sfondo diverso per ogni set.

## 3. Mazzo a punti: idee in più

Il limite di 16 punti è in [decisioni.md](decisioni.md#sfida). Qui le idee collegate:

- **[Proposta]** Sfide speciali con un limite diverso, per esempio un boss da battere con soli 4 punti: lì le Comuni diventano protagoniste. L'idea viene da un noto gioco di carte, dove chi organizza sceglie il tetto.
- Se il costo per rarità non bastasse, il passo successivo è un costo per singola carta, come fanno altri giochi di carte: più preciso, ma è un numero in più da imparare e da mantenere.
- **[Aperto]** Sentire su Reddit (r/gamedesign) se le carte economiche sono una scelta interessante o solo un riempitivo.

### Alzare il limite a 18 o 20 punti

**[Aperto]** Studiato il 1/1/2027 per far entrare più carte belle in un mazzo. Per ora resta 16. Se si cambia, Claude consiglia **18**.

Per ogni limite il simulatore ha cercato 18 mazzi forti con tutte le carte, e 18 con le carte di chi ha aperto 60 bustine. Battaglie
senza catalizzatori. Le vittorie sono contro nemici **rifatti** per ogni limite (dalla 7ª battaglia ai boss, nelle stesse famiglie), scelti perché
chi ha tutte le carte vinca quanto oggi.

| | 16 (oggi) | 18 | 20 |
|---|---|---|---|
| Comuni in un mazzo forte, in media | 2,3 | 1,9 | 1,3 |
| Non comuni | 1,7 | 1,4 | 1,6 |
| Leggendarie | 2,5 | 3,0 | 3,4 |
| Rare, Epiche e Leggendarie insieme | 4,1 | 4,6 | 5,1 |
| Mazzi forti senza nessuna Comune | 0 su 18 | 0 su 18 | 2 su 18 (5 su 18 in un'altra prova) |
| Vittorie contro i boss, con tutte le carte | 61% | 61% | 60% |
| Vittorie contro i boss, con 60 bustine | 41% | 43% | 38% |
| Le stesse, senza rifare i nemici: tutte le carte / 60 bustine | 61% / 41% | 63% / 46% | 69% / 46% |
| 60 bustine contro i mazzi di chi ha tutto (50% = alla pari) | 45% | 39% | 36% |

Con 60 bustine l'errore è di circa ±4: differenze di pochi punti non contano.

- **Con 20 le Comuni diventano facoltative**: 4 Leggendarie + 4 Non comuni fanno esattamente 20. Con 16, 4 Leggendarie vogliono 4 Comuni; con 18 almeno 2.
- **Le Comuni non sparirebbero** nemmeno a 20, ma ne resterebbe circa la metà.
- **I nemici più forti riportano la difficoltà a quella di oggi** contro il computer, sia a 18 sia a 20.
- **Chi ha poche carte** è più svantaggiato contro chi le ha tutte, ma non è un motivo per dire no: 30-60 bustine sono circa le prime 1-3 settimane, ed è
  normale in questi giochi.
- **Alternativa**: lasciare 16 e fare ogni tanto una battaglia speciale con un limite più alto.

**Cosa cambiare per passare a 18:**

- `DECK_POINTS` a 18 e `BOSS_POINTS` a 24 in `js/appsettings.js`. I testi prendono il numero da lì.
- I mazzi dei nemici dalla 7ª battaglia in poi, da cercare con i simulatori (`sim-hand.mjs pick`, `sim-catalysts.mjs foes`) e riprovare con i catalizzatori. Nella prova costavano da 13 a 22 punti.
- `PROTO` in `js/pvp.js`: un telefono non aggiornato rifiuterebbe i mazzi oltre 16 punti.
- I colori della potenza (`POWER_TIERS`), da ricontrollare: il mazzo più forte possibile vale 56 con 16 punti, 60 con 18, 65 con 20.
- I mazzi di prova dei catalizzatori (`decks`, poi `set` e `triples`), i test e i documenti. I mazzi salvati restano validi.

## 4. Supporter

- **[Deciso]** **1 bustina extra al giorno per 30 giorni**, a circa 2,30 €.
- **[Deciso]** Le bustine finiscono tra le extra e si aprono quando si vuole: saltare un giorno non fa perdere niente. Vale il limite di 999.
- **[Deciso]** Uno solo attivo alla volta, nessun rinnovo automatico.
- **[Deciso]** Le penalità per le sigarette non toccano queste bustine.
- **[Deciso]** Un extra estetico diverso ogni mese.
- **[Deciso]** Niente acquisti senza limite, tipo 10 bustine a X euro.
- **[Proposta]** Gli oggetti estetici restano per sempre e quelli passati tornano, per non mettere fretta. Idee in CSS: dorsi, bustine, cornici, tavoli, simbolo accanto al nome.
- **[Proposta]** I colori dell'app (`ACCENTS`) a pacchetti da prendere nel negozio, come ricompensa estetica. Per ora sono tutti gratis.
- **[Proposta]** La prima bustina arriva all'acquisto; i giorni si contano dalla data di acquisto.
- **[Aperto]** Recupero dell'acquisto quando si cambia telefono.
- **[Aperto]** Se una bustina extra vale per qualsiasi set, scelto all'apertura (consiglio di Claude).

### Regole da ricordare

Non è un parere legale: da ricontrollare prima della pubblicazione (vedi S7 in `da-fare.md`).

- **[Deciso]** Massima trasparenza: probabilità mostrate per rarità, alternative e segreta comprese. Unica eccezione voluta: la prima Leggendaria anticipata per i nuovi giocatori resta una sorpresa.
- Una bustina casuale a pagamento porta di norma a PEGI 16. Anche i riferimenti al tabacco portano a 16 o 18.
- Apple e Google chiedono di mostrare le probabilità prima dell'acquisto.
- Il Digital Fairness Act europeo, a dicembre 2026, è ancora una proposta.
- L'età minima per comprare tabacco è 18 anni in quasi tutta l'UE, non 16.

Fonti: [PEGI, etichette](https://www.pegi.info/what-do-the-labels-mean) · [PEGI, nuovi criteri 2026](https://better-internet-for-kids.europa.eu/sites/default/files/2026-06/PEGI%2025th%20June.pdf) · [Apple](https://www.pcgamer.com/apple-now-requires-app-store-games-to-disclose-loot-box-odds/) · [Google Play](https://fenwick.com/insights/publications/google-play-now-requires-disclosure-of-loot-box-odds) · [OCSE, età per il tabacco](https://www.oecd.org/en/publications/health-at-a-glance-europe-2026_64707ff8-en/full-report/tobacco-and-electronic-cigarette-use-among-adolescents_045b7cc0.html)

## 5. File già preparati in chat

Non sono nel repository.

- `set2-bozza.tsv`: le 60 carte del set droghe
- `altri-temi.tsv`: 73 sostanze divise per tema
- `protein.js` e `carte-proteine.png`: disegno delle proteine e anteprima
