---
name: nuovo-evento
description: Crea un nuovo evento speciale in QuitPoket (popup con titolo e testo che regala pacchetti e/o polvere, in certi giorni o fino a una certa ora). Usala quando l'utente chiede un evento, un regalo temporaneo, un popup di scuse o di ringraziamento, o di allegare pacchetti o polvere a un evento.
---

# Nuovo evento speciale

Un evento è un popup che regala **pacchetti extra** e/o **polvere** a chi apre l'app in un certo periodo, **una volta
per giocatore**. Il motore è `js/events.js` (puro), la lista è `EVENTS` in `js/appsettings.js`, il popup è `js/ui/event.js`.
Regole di prodotto: sezione "Eventi speciali" di `docs/decisioni.md`.

## Passi (tutti obbligatori)

1. **Riga in `EVENTS`** (`js/appsettings.js`):
   ```js
   { id: 'update-sorry', from: '2026-12-23', to: '2026-12-23', until: '17:00', packs: 1, dust: 25 },
   ```
   - `id`: nuovo, **mai riusato** (è la chiave che segna l'evento come preso in `game.events`). Minuscolo con trattini.
   - `from` / `to`: giorni `YYYY-MM-DD` ora locale, compresi. Senza `to` dura un solo giorno.
   - `until` (facoltativo): `'HH:MM'` ora locale; nell'**ultimo giorno** l'evento finisce a quell'ora. Senza `until`
     dura fino a mezzanotte. Un popup già aperto resta e il regalo si può prendere; dopo l'ora non ne compaiono di nuovi.
   - Premi: `packs: N` (pacchetti extra, fuori dal limite di 4, tetto `MAX_EXTRA`) e/o `dust: N` (polvere, tetto
     `MAX_DUST`). Almeno uno dei due. Un premio a 0 o assente non viene dato né mostrato.
   - `need` (facoltativo): nome di una condizione in `NEEDS` di `js/events.js`, `(g, today) => boolean`. Il popup appare
     appena è vera, entro i giorni dell'evento. Senza `need` vale per tutti.
2. **Testi nelle tre lingue** (`locales/it.js`, `en.js`, `es.js`, stesse chiavi, prima l'italiano):
   - `'event.<id>.title'` e `'event.<id>.text'`. Il testo può usare `{packs}` e `{dust}`.
   - In app si dice "pacchetto" (in spagnolo "sobre"), non "bustina".
   - Niente testi nel codice; niente emoji.
3. **Un tipo di premio nuovo** (oltre a packs e dust): aggiungilo a `GIVE` in `js/events.js` (con il tetto), a `ART` in
   `js/ui/event.js` (disegno SVG nello stile dell'app), e le chiavi `event.gift.<tipo>` nelle tre lingue.
4. **Documenta** l'evento in `docs/decisioni.md`, sezione "Eventi speciali" (giorni, ora, premi, motivo).
5. **Service worker**: alza il numero di `CACHE` in `sw.js` (`quitpoket-vN`), altrimenti i telefoni restano sulla
   versione vecchia. Nessun file nuovo da aggiungere a `APP`, se hai toccato solo file esistenti.
6. **Test**: se l'evento usa una logica nuova (un `need`, un tipo di premio, un orario) aggiungi un test in
   `tests/events.test.js`. I test esistenti controllano già id unici, giorni validi, premi presenti e testi nelle tre
   lingue per ogni evento della lista.
7. **Verifica**: `npm test` e `npm run i18n` devono passare. Se serve vedere il popup, `npm run serve` (porta 8080)
   e un browser in viewport da telefono; il popup appare solo dopo il primo avvio (`setup.packsIntro`), dopo festa e
   domenica.

## Comportamento da ricordare

- L'evento si valuta a ogni `sync()` (ogni 30 s e a ogni salvataggio): scaduto l'orario sparisce da solo.
- Il regalo si prende col pulsante del popup (`claimEvent`): con pacchetti porta alla tab Pacchetti, con sola polvere
  mostra un toast "+N polvere!".
- Più eventi nello stesso giorno: uno alla volta, nell'ordine della lista.
- Un evento scaduto si può lasciare in lista (non fa danni) o toglierlo; **non riusare mai il suo id**.
- Non modificare `data/sostanze*.json` né `data/molecole.json` (non riguardano gli eventi).
