# Idee per nuovi set di carte

Proposte, non decisioni: niente di questo è nel gioco. Quando un'idea viene scelta, le sue regole vanno in
[decisioni.md](decisioni.md). Oggi la collezione è un solo set: le 111 sostanze della lista FDA HPHC.

Le idee sono divise per quanto si allontanano dalle regole attuali.

## 1. Set con le regole di adesso

Carte di sostanze, con le 5 statistiche calcolate dalle classificazioni ufficiali come nel [README](../README.md):
niente punteggi inventati.

### Svapo e tabacco riscaldato

FDA ha proposto nel 2019 un elenco di sostanze dannose (HPHC) per le sigarette elettroniche: una trentina, tra cui
glicerolo, glicole propilenico, mentolo, 2,3-pentandione, glicidolo, metalli rilasciati dalla resistenza, aldeidi.
Alcune sono già tra le 111, le altre sarebbero nuove (elenco da verificare sulla fonte prima di partire).

- Pro: stesse regole e stesse fonti delle 111; messaggio attuale ("svapare non è aria pulita").
- Contro: molte sostanze avrebbero statistiche basse. Serve una scala di rarità propria del set, non le quote
  29 / 29 / 28 / 20 / 5 calcolate sulle 111.
- Si lega alla modalità svapo: vedi [idee-svapo.md](idee-svapo.md).

### Fumo passivo e di terza mano

Set piccolo: le sostanze che restano su divani, vestiti e auto e reagiscono con l'aria di casa (per esempio le
nitrosammine che si formano dalla nicotina depositata). Forte valore educativo; si potrebbe ottenere da un evento
invece che dai pacchetti normali.

### Mozziconi e ambiente

Cosa rilascia un mozzicone in acqua: acetato di cellulosa, metalli, nicotina.

- Difficoltà: trovare fonti ufficiali per le statistiche attuali, che parlano del corpo umano.
- Possibile soluzione: una statistica nuova, "Ambiente", dalle classificazioni CLP per l'ambiente acquatico.

## 2. Set con un'altra meccanica

Non sono sostanze: le 5 statistiche non si applicano, quindi serve decidere come si ottengono e che ruolo hanno in
Sfida.

### Traguardi del corpo (il più adatto all'app)

Le tappe del recupero pubblicate dall'OMS:

| Tempo senza fumare | Cosa succede |
| --- | --- |
| 20 minuti | Il battito e la pressione si normalizzano |
| 12 ore | Il CO nel sangue torna normale |
| 2 settimane – 3 mesi | La circolazione e la funzione dei polmoni migliorano |
| 1 – 9 mesi | Tosse e fiato corto diminuiscono |
| 1 anno | Il rischio di malattie del cuore si dimezza |
| 10 anni | Il rischio di cancro al polmone si dimezza |

- Non escono dai pacchetti: si sbloccano con le ore passate dall'ultima sigaretta (l'app le conosce già da `smokes`).
- Per chi riduce senza smettere sono raggiungibili le prime tappe; si possono aggiungere tappe intermedie
  (8 h, 24 h, 48 h, 72 h).
- È l'unico set che racconta cosa si guadagna invece di cosa fa male.
- Tono: una carta presa resta per sempre. Fumare non toglie niente, ferma solo il prossimo traguardo.

### Alleati per smettere

Cerotto, gomma, citisina, vareniclina, bupropione, più qualche abitudine (attività fisica, respirazione).

- Statistica: l'efficacia, presa dalle revisioni Cochrane (dati veri, non inventati).
- In Sfida potrebbero essere carte di supporto: annullano un pareggio, raddoppiano una statistica per un turno.

### Organi

Polmoni, cuore, bocca, vescica, pelle e altri: 12–15 carte.

- In Sfida farebbero da "campo" della partita: "su questo campo la statistica Polmoni vale doppio".
- Danno varietà alle battaglie senza toccare le statistiche delle sostanze.

### Cronologia

Le tappe storiche della lotta al fumo: lo studio di Doll e Hill (1950), il rapporto del Surgeon General (1964),
la Convenzione quadro dell'OMS (2003), la legge Sirchia (in vigore dal 2005), la lista FDA HPHC (2012).
Set da album, senza battaglia.

## 3. Varianti delle 111 carte

Nessun dato nuovo: stesse carte, aspetto diverso. Solo lavoro di stile in `card.css`.

### Varianti delle feste

Le stesse carte con cornici di Natale, Halloween, Pasqua e Ferragosto, presenti solo nei 10 pacchetti della festa.
Danno un motivo in più per aprire l'app quel giorno (il regalo esiste già, vedi "Feste" in
[decisioni.md](decisioni.md)).

### Varianti olografiche o 3D

Una versione rarissima di ogni carta, con la molecola a sfere e bastoncini e un riflesso animato. Allunga la vita
della collezione dopo averla completata (oggi circa 400 pacchetti, 4–5 mesi).

## Ordine consigliato

1. **Varianti delle feste**: poco lavoro, si collegano a un sistema che c'è già.
2. **Svapo**: il vero "set 2", con regole e fonti già pronte.
3. **Traguardi**: l'idea più forte, ma serve una meccanica nuova da decidere.

## Da sapere prima di fare qualsiasi set

- **Identificativi**: oggi le carte sono numerate da 1 a 111 e il gioco salva quei numeri. Un set nuovo ha bisogno
  di identificativi che non si sovrappongano, per esempio con un prefisso.
- **`GAME_VERSION`**: non va alzato per aggiungere un set, perché ricreerebbe il gioco da zero e cancellerebbe tutte
  le collezioni. Serve una migrazione.
- **Catalogo**: oggi è un solo foglio (`data/sostanze.tsv` → `npm run cards`). Un set nuovo può avere il suo foglio
  o una colonna `set`; in ogni caso il file generato va aggiunto alla lista `APP` di `sw.js`.
- **Pacchetti**: decidere se ogni set ha pacchetti suoi o se le carte nuove si mescolano a quelli attuali. La seconda
  strada cambia le probabilità e i tempi per completare l'album, da ricalcolare con la simulazione.
- **Collezione**: serve un modo per passare da un set all'altro, senza costruire più griglie di carte insieme
  (vedi le trappole sul costo delle carte in `CLAUDE.md`).
- **Sfida**: decidere se i mazzi possono mescolare i set, e se le carte senza statistiche entrano nei mazzi.
- **Testi**: nomi e descrizioni delle carte stanno nel foglio; i testi dell'interfaccia in `locales/` nelle tre lingue.
