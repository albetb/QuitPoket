# QuitPoket: idee su cui riflettere

Qui ci sono solo le idee per il futuro. Le cose da realizzare stanno in `da-fare.md`.

Legenda: **[Deciso]** scelto da te · **[Proposta]** suggerimento di Claude, non confermato · **[Aperto]** da decidere

I numeri delle simulazioni sono indicativi: giocava il computer, con le regole del 24-29 dicembre 2026.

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
- **Svapo:** poco adatto come set di sostanze, perché glicerolo, glicole propilenico, 2,3-pentandione e glicidolo sono già nel set 1. `docs/idee-nuovi-set.md` su questo è superato.
- **Set 1:** pulegone, alcol furfurilico e metileugenolo sono candidati alla lista FDA, quindi potrebbe arrivare a 114 carte.

### Set droghe

- Bozza da 60 carte: 10 hanno i testi completi, a 50 mancano formula e descrizione. Quasi tutti i valori sono stime da verificare.
- **[Proposta]** Set facoltativo, senza dosi, modi d'uso o immagini invitanti, con un rimando ai servizi di aiuto.
- Le tabelle ONU dicono quanto una sostanza è controllata, non quanto è dannosa: non usarle come punteggio.
- La IARC non ha valutato eroina, morfina e fentanyl: non ereditano il gruppo 1 dell'oppio.

### Bilanciamento tra set

- La bozza delle droghe è troppo forte: 7,7 punti medi per carta contro 3,6. Vince il 67% delle volte a parità di rarità. Da riprovare con il limite di 20 punti per mazzo, che frena la differenza tra i set.
- La Dipendenza più comune è un pregio: oggi ce l'hanno 5 carte su 111 e attaccare con 1 batte il 95% delle carte. Con le droghe si scende al 64%.
- Le carte Cancro del set 1 diventano la risposta naturale ai mazzi di droghe.
- **[Proposta]** 3 o 4 carte davvero più forti per set, le altre al livello del set 1. Carte forti ma specializzate.
- **[Proposta]** Due controlli: il miglior mazzo misto contiene almeno 3-4 carte vecchie; un buon mazzo solo vecchio vince almeno il 45% contro uno nuovo di pari rarità.

### Quando far uscire un set

- **[Deciso]** Si deve poter finire la collezione normale con agio, senza supporter e prima dell'uscita del set successivo.
- Con le nuove regole di `da-fare.md` servono circa 320 bustine per 111 carte e circa 165 per 60. È il caso migliore: tutta la polvere va in carte e niente in catalizzatori.

| Set | A 4 al giorno | A 3 | A 2 |
|---|---|---|---|
| 111 carte | 2 mesi e mezzo | 3 mesi e mezzo | 5 mesi e mezzo |
| 60 carte | 1 mese e mezzo | quasi 2 mesi | quasi 3 mesi |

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

Il limite di 20 punti è in `da-fare.md` (R6). Qui le idee collegate:

- **[Proposta]** Sfide speciali con un limite diverso, per esempio un boss da battere con soli 12 punti: lì le Comuni diventano protagoniste. L'idea viene da un noto gioco di carte, dove chi organizza sceglie il tetto.
- Se il costo per rarità non bastasse, il passo successivo è un costo per singola carta, come fanno altri giochi di carte: più preciso, ma è un numero in più da imparare e da mantenere.
- **[Aperto]** Sentire su Reddit (r/gamedesign) se le carte economiche sono una scelta interessante o solo un riempitivo.

## 4. Supporter

- **[Deciso]** **1 bustina extra al giorno per 30 giorni**, a circa 2,30 €.
- **[Deciso]** Le bustine finiscono tra le extra e si aprono quando si vuole: saltare un giorno non fa perdere niente. Vale il limite di 999.
- **[Deciso]** Uno solo attivo alla volta, nessun rinnovo automatico.
- **[Deciso]** Le penalità per le sigarette non toccano queste bustine.
- **[Deciso]** Un extra estetico diverso ogni mese.
- **[Deciso]** Niente acquisti senza limite, tipo 10 bustine a X euro.
- **[Proposta]** Gli oggetti estetici restano per sempre e quelli passati tornano, per non mettere fretta. Idee in CSS: dorsi, bustine, cornici, tavoli, simbolo accanto al nome.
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

## 5. Timer e sigarette: come funziona e perché resta così

- **[Deciso]** Le regole del ritardo non cambiano. Cambia solo l'ora in cui finisce la giornata (R9 in `da-fare.md`).
- Conta il confronto con la propria media, non quante sigarette si fumano in assoluto. Lo scopo è rimandare la prossima.
- Una bustina richiede da 6 a 12 ore. Il ritardo in coda arriva al massimo a 24 ore, su 4 bustine.
- Senza fumare: 4 bustine al giorno. Alla media o sempre sopra: 2.
- Dopo giorni sopra la media servono circa 3 giorni a metà della media per smaltire la coda.
- Per riempire la coda in un giorno serve circa il 55% in più della propria media.

## 6. File già preparati in chat

- `set2-bozza.tsv`: le 60 carte del set droghe
- `altri-temi.tsv`: 73 sostanze divise per tema
- `protein.js` e `carte-proteine.png`: disegno delle proteine e anteprima
