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
| `data/sostanze.json` | Le 111 carte (per ora segnaposto) |
| `sw.js` | Cache offline: quando aggiungi un file, aggiungilo alla lista `APP` |

## Regole decise in costruzione

- Ogni sigaretta allunga il timer di 12 h / media, sempre, anche oltre il doppio della media.
- Il timer può andare in debito; anche con 4 pacchetti in attesa (timer fermo) le sigarette aggiungono debito.
- Le penalità si applicano quando la sigaretta viene registrata: i pacchetti già ottenuti non si perdono mai.
- Polvere unica: una doppia vale 1 / 4 / 16 / 64 / 256 secondo la rarità; una carta mancante costa 10 doppie della sua rarità.
