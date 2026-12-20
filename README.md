# Tracker

Contatore di sigarette che diventa una collezione di carte: meno fumi, più pacchetti ricevi.
Il progetto del gioco è in [Tracker collezione di carte.md](Tracker%20collezione%20di%20carte.md).

## Usarla sul telefono

È una PWA statica servita da GitHub Pages (Settings → Pages → Deploy from branch → `main`, cartella `/`).
Dal browser del telefono: menu → "Aggiungi a schermata Home". Funziona anche offline.

I dati stanno solo nel browser del telefono: **Impostazioni → Backup → Esporta** ogni tanto.

## Sviluppo

Nessuna build: HTML, CSS e moduli JS così come sono.

```sh
npm run serve   # http://localhost:8080 (i moduli JS non funzionano aprendo il file direttamente)
npm test        # test del motore pacchetti e carte (Node 20+)
```

| Cartella | Cosa c'è |
| --- | --- |
| `js/packs.js` | Motore del timer dei pacchetti, puro e testato |
| `js/cards.js` | Rarità, apertura pacchetti, doppioni e polvere |
| `js/stats.js` | Conteggi, giorni stimati, risparmio |
| `js/store.js` | Stato, salvataggio in localStorage, backup JSON |
| `js/actions.js` | Ogni modifica ai dati passa da qui, così il timer è sempre aggiornato |
| `js/ui/` | Viste: tracker, widget pacchetti e apertura, album, impostazioni, carta |
| `data/sostanze.tsv` | **Il foglio** delle 111 sostanze (si apre con Excel o Google Sheets) |
| `data/sostanze.json` | Generato dal foglio con `npm run cards`: non modificarlo a mano |
| `tools/build-cards.mjs` | Calcola livelli e rarità dal foglio |
| `sw.js` | Cache offline: quando aggiungi un file, aggiungilo alla lista `APP` |

## Regole decise in costruzione

- Ogni sigaretta allunga il timer di 12 h / media, sempre, anche oltre il doppio della media.
- Il timer può andare in debito; anche con 4 pacchetti in attesa (timer fermo) le sigarette aggiungono debito.
- Le penalità si applicano quando la sigaretta viene registrata: i pacchetti già ottenuti non si perdono mai.
- Polvere unica: una doppia vale 1 / 4 / 16 / 64 / 256 secondo la rarità; una carta mancante costa 10 doppie della sua rarità.

## Il foglio delle sostanze

Le 111 sostanze sono la lista FDA delle HPHC (93 del 2012 + 18 aggiunte ad aprile 2026).
`fonti/iarc-classificazioni.csv` è l'elenco IARC completo (1061 agenti), estratto dalla pagina
[Agents classified by the IARC Monographs](https://monographs.iarc.who.int/agents-classified-by-the-iarc/) il 20/12/2026.
`fonti/clp-annex-vi-atp23.xlsx` è la tabella dell'Allegato VI del regolamento CLP (classificazioni armonizzate UE, 23° adeguamento), scaricata da ECHA.

Dopo aver modificato `data/sostanze.tsv` lancia `npm run cards` e poi `npm test`.

| Colonna | Cosa contiene |
| --- | --- |
| `cas` | Numero CAS, usato per incrociare il foglio con gli elenchi ufficiali |
| `fda` | Categorie FDA: CA cancro, RT vie respiratorie, CT cuore e vasi, RDT riproduzione, AD dipendenza |
| `iarc` | Gruppo IARC: 1, 2A, 2B, 3 oppure `-`. Verificato su `fonti/iarc-classificazioni.csv` |
| `carc`, `repr` | Classificazione CLP (UE) armonizzata come cancerogeno / tossico per la riproduzione: 1A, 1B, 2 oppure `-`. Verificato su `fonti/clp-annex-vi-atp23.xlsx` |
| `inal` | Tossicità per inalazione CLP: 2 = mortale se inalato (H330), 1 = tossico se inalato (H331) o sensibilizzante respiratorio |
| `ridotta` | `si` se la sostanza è nella lista ridotta FDA (le 18 che i produttori devono misurare per prime nel fumo) |
| `valori` | Valori scritti a mano: `heart=~4` è una stima (barra a strisce), `addict=6` un valore fissato |
| `rarita` | 1–5 per forzare la rarità di una carta; vuoto = decide la classifica |
| `note` | Perché un valore è stato scelto così (es. composti invece del metallo) |

### Come si calcolano le statistiche (0–6)

| Statistica | Regola |
| --- | --- |
| Cancro | solo FDA 1 · IARC 2B 2 · IARC 2A 3 · IARC 1 4; +1 CLP Carc 1A/1B; +1 lista ridotta |
| Polmoni | FDA RT 3 + `inal` + 1 lista ridotta; senza FDA RT vale 0 (`inal` misura la tossicità acuta, non il danno ai polmoni) |
| Cuore | FDA CT 3 + 1 lista ridotta |
| Riproduzione | FDA RDT 3 + CLP Repr (1A +2, 1B +1) + 1 lista ridotta; senza FDA RDT: Repr 1A/1B = 2, Repr 2 = 1 |
| Dipendenza | FDA AD 3 + 1 lista ridotta (nicotina fissata a 6) |

0 significa "nessuna classificazione": non è una stima.

### Rarità

Le carte sono ordinate per punteggio totale (somma delle cinque statistiche): le prime 5 sono R5, le 20 successive R4,
poi 28 R3, 29 R2 e 29 R1. A pari punteggio conta il valore più alto, poi la lista ridotta.

Pull rate per pacchetto: carte 1–3 sempre R1; carta 4: R5 0,1% · R4 1% · R3 5% · resto R2; carta 5: R5 1% · R4 10% · resto R3.
Al primo avvio arrivano 5 pacchetti di benvenuto, e l'ultima carta del quinto è sempre R5.
