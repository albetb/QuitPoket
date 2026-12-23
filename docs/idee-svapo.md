# Idee per una modalità svapo

Proposte, non decisioni: niente di questo è nel gioco. Quando un'idea viene scelta, le sue regole vanno in
[decisioni.md](decisioni.md).

## Il problema

Le sigarette si contano da sole: una sigaretta è un'unità. Lo svapo no. Chi svapa può fare una lunga serie di
svapate di fila oppure due o tre tiri isolati, e in nessuno dei due casi è chiaro quante "volte" ha svapato.

- Contare ogni boccata è preciso ma troppo faticoso.
- Contare le "volte" mette sullo stesso piano un'ora di svapo continuo e due tiri.

Serve un'unità che sostituisca la sigaretta nel timer dei pacchetti, nella media e nella scelta della domenica.

## Le unità possibili

### 1. Boccate

Un tocco per ogni boccata. Nessuno lo farebbe per settimane. Leggere il contatore dei tiri dallo svapo non si può:
ogni marca usa un sistema suo e su iPhone il browser non può collegarsi in Bluetooth. **Scartata.**

### 2. Liquido o nicotina consumati

Si registra quando si finisce un pod, una usa e getta o un flacone; con la concentrazione si ricavano i mg di
nicotina.

- Pro: oggettivo, pochissimi tocchi.
- Contro: grossolano nel tempo. Un pod dura 1–3 giorni, quindi la penalità arriva in ritardo e il timer di 6 ore
  perde senso.
- Va bene per un bilancio settimanale, non per il timer.

### 3. Sessioni con intensità

Un tocco, poi si sceglie "poche boccate", "normale" o "lunga" (valgono 1, 2, 3).

- Pro: distingue i due casi; l'app si fida già dell'utente.
- Contro: una scelta in più a ogni registrazione. Oggi registrare è immediato e conviene che resti così.

### 4. Finestre di tempo (consigliata)

L'unità non è lo svapo ma la **finestra** in cui si è svapato:

- un tocco apre una finestra di 30 minuti e conta come una "sigaretta";
- i tocchi dentro la finestra sono gratis: nessuna penalità e nessun "+x min";
- il pulsante mostra un anello che si svuota con il tempo rimasto della finestra;
- finita la finestra, il tocco successivo ne apre un'altra.

Come si comporta:

| Caso | Finestre |
| --- | --- |
| Lunga serie di svapate | 1 (2 se dura più di mezz'ora) |
| Due o tre tiri isolati a ore diverse | 2 o 3 |
| Svapo in mano tutto il giorno | Tante: è un uso pesante, ed è giusto che pesi |

Quello che conta è quante volte nella giornata si torna allo svapo, e questo misura bene la dipendenza. Chi tocca
"per sicurezza" in una finestra già aperta non viene punito, quindi non c'è motivo di evitare di registrare.

## Come entra nel motore attuale

Si adatta quasi senza toccare il motore dei pacchetti:

- i tocchi si salvano come oggi le sigarette (`smokes: [{id, t}]`, tutti i tocchi, anche quelli gratis);
- `recount()` in `js/stats.js` conta per ogni giorno le finestre invece dei tocchi;
- la curva delle penalità, il tetto di 12 h a sigaretta, il tetto di 12 h per pacchetto, i 4 pacchetti e il rimborso restano
  uguali, misurati in finestre;
- la media diventa "finestre al giorno"; la scelta della domenica resta identica;
- la durata della finestra va in `js/appsettings.js`, da tarare (20, 30 o 45 minuti).

Da verificare: cancellare un tocco può spostare le finestre del resto della giornata (il tocco dopo può diventare
l'inizio di una finestra nuova). Le finestre si ricalcolano dai tocchi rimasti e il rimborso di `reconcile` fa già
la differenza, quindi è gestibile, ma va coperto dai test.

## Idee in più

### Scalare la nicotina come premio

La strada classica per smettere di svapare è abbassare la concentrazione (20 → 12 → 6 → 3 → 0 mg/ml). Si può
affiancare alla scelta della domenica: un premio grande la prima volta che si scende a una concentrazione mai
usata prima. Così si premia anche chi svapa lo stesso numero di volte ma con meno nicotina, cosa che il conteggio
delle finestre non vede.

### Correggere dopo

Con lo svapo ci si dimentica di registrare molto più che con le sigarette. Il dettaglio del giorno nel calendario
potrebbe mostrare le fasce orarie della giornata, da toccare per segnare "qui ho svapato".

### Chi fuma e svapa

Servono due pulsanti, e va deciso quanto pesa una finestra di svapo rispetto a una sigaretta. Pesarla meno vorrebbe
dire dire all'utente che svapare è meglio, e oggi le fonti dell'app (FDA) non lo dicono. Scelta prudente: pesano
uguale, e ognuno dei due ha la sua media.

## Decisioni da prendere

1. Per chi è la modalità: solo chi svapa, o anche chi fuma e svapa?
2. Quanto dura una finestra?
3. La finestra parte dal tocco ed è fissa, o si allunga se si svapa ancora poco prima della fine? Allungandosi
   rispecchia meglio le serie lunghe, ma chi svapa senza sosta avrebbe una finestra sola tutto il giorno: servirebbe
   un tetto alla durata.
4. Il premio per la concentrazione di nicotina: subito o dopo?
5. La modalità si sceglie al primo avvio, come la media, o si può cambiare dopo?
