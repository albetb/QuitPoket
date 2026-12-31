---
name: nuovo-evento
description: Crea un nuovo evento speciale in QuitPoket (popup con titolo e testo che regala bustine e/o polvere, in certi giorni o fino a una certa ora), o toglie gli eventi passati. Usala quando l'utente chiede un evento, un regalo temporaneo, un popup di scuse o di ringraziamento, di allegare bustine o polvere a un evento, o di togliere eventi scaduti.
---

# Nuovo evento speciale

Un evento è un popup che regala **bustine extra** e/o **polvere** a chi apre l'app in un certo periodo, **una volta
per giocatore**. Il motore è `js/events.js` (puro), la lista è `EVENTS` in `js/appsettings.js`, il popup è `js/ui/event.js`.
Regole di prodotto: sezione "Eventi speciali" di `docs/decisioni.md`.

## Passi (tutti obbligatori)

1. **Riga in `EVENTS`** (`js/appsettings.js`):
   ```js
   { id: 'update-sorry', from: '2026-12-23', to: '2026-12-23', until: '17:00', packs: 1 },
   ```
   - `id`: nuovo, **mai riusato** (è la chiave che segna l'evento come preso in `game.events`). Minuscolo con trattini.
     Non deve essere in `PAST_EVENTS` (gli id degli eventi passati, nello stesso file): un test lo controlla.
   - `from` / `to`: giorni `YYYY-MM-DD` ora locale, compresi. Senza `to` dura un solo giorno.
   - `until` (facoltativo): `'HH:MM'` ora locale; nell'**ultimo giorno** l'evento finisce a quell'ora. Senza `until`
     dura fino alle 4 della notte dopo (la fine della giornata). Un popup già aperto resta e il regalo si può prendere; dopo l'ora non ne compaiono di nuovi.
   - Premi: `packs: N` (bustine extra, fuori dal limite di 4, tetto `MAX_EXTRA`) e/o `dust: N` (polvere, tetto
     `MAX_DUST`; della prima collezione, o di quella in `set: N`). Almeno uno dei due. Un premio a 0 o assente non viene dato né mostrato.
   - `need` (facoltativo): nome di una condizione in `NEEDS` di `js/events.js`, `(g, today) => boolean`. Il popup appare
     appena è vera, entro i giorni dell'evento. Senza `need` vale per tutti. Oggi `NEEDS` è vuoto: una condizione
     nuova si aggiunge lì, con un test.
   - Se la data non è chiara (o l'ora, per un evento "fino a"), chiedila: un evento nel passato non appare mai.
2. **Testi nelle tre lingue** (`locales/it.js`, `en.js`, `es.js`, stesse chiavi, prima l'italiano), vicino alle altre
   chiavi `event.*`:
   - `'event.<id>.title'` e `'event.<id>.text'`. Il testo può usare `{packs}` e `{dust}`, che diventano i numeri.
   - In app si dice "bustina" (in inglese "booster", in spagnolo "sobre"), non "pacchetto", che resta per le sigarette. Si dà del tu.
   - Titolo breve (sta su una riga del popup, ~25 caratteri), testo di 1-2 frasi (~150 caratteri): il motivo, poi il
     regalo. Le quantità si vedono già sopra, nei disegni: nel testo non servono.
   - Niente testi nel codice; niente emoji.
3. **Un tipo di premio nuovo** (oltre a packs e dust): aggiungilo a `GIVE` in `js/events.js` (con il tetto), a `ART` in
   `js/ui/event.js` (il disegno dell'oggetto com'è nell'app, regole dei disegni dei popup in `CLAUDE.md`), le chiavi
   `event.gift.<tipo>` nelle tre lingue (plurale `{ one, other }`) e il colore del numero (`.ev-<tipo> b` in `base.css`).
4. **Documenta** l'evento in `docs/decisioni.md`, sezione "Eventi speciali" (giorni, ora, premi, motivo).
5. **Service worker**: alza il numero di `CACHE` in `sw.js` (`quitpoket-vN`), altrimenti i telefoni restano sulla
   versione vecchia. Nessun file nuovo da aggiungere a `APP`, se hai toccato solo file esistenti.
6. **Test**: se l'evento usa una logica nuova (un `need`, un tipo di premio, un orario) aggiungi un test in
   `tests/events.test.js`. I test esistenti controllano già id unici e non usati prima, giorni validi, premi presenti
   e testi nelle tre lingue per ogni evento della lista.
7. **Verifica**: `npm test` e `npm run i18n` devono passare. Per vedere il popup vedi sotto.

## Togliere gli eventi passati

Un evento finito non ricapita: si toglie. Per ognuno:
1. togli la sua riga da `EVENTS` e aggiungi il suo `id` a `PAST_EVENTS` (`js/appsettings.js`);
2. togli `event.<id>.title` e `event.<id>.text` dalle tre lingue;
3. in `docs/decisioni.md` spostalo sotto "Eventi passati";
4. alza `CACHE` in `sw.js`, poi `npm test` e `npm run i18n`.

I giocatori che l'avevano preso tengono l'id in `game.events`: non dà fastidio, non serve toglierlo.

## Il popup

- In alto un disegno per ogni premio, con il numero e il nome sotto (`event.gift.packs`, `event.gift.dust`): fino a 3
  bustine a ventaglio (dai 3 in su se ne disegnano 3), la stella della polvere. Sotto il titolo, il testo e "Grazie!".
- Il regalo si prende col pulsante (`claimEventGift` in `actions.js`, che usa `claimEvent` di `events.js`): con
  bustine porta alla tab Bustine, con sola polvere resta dov'è, senza messaggi. Il popup non si chiude in altro modo.
- Appare solo dopo il primo avvio (`setup.packsIntro`), dopo il popup della festa e la scelta della domenica.
- Più eventi nello stesso giorno: uno alla volta, nell'ordine della lista.
- Si valuta a ogni `sync()` (ogni 30 s e a ogni salvataggio): scaduto l'orario sparisce da solo.

**Vederlo senza aspettare il giorno**: `npm run serve` (porta 8080) e un browser in viewport da telefono (390×844,
320×568 per i testi lunghi). Dalla console della pagina:
```js
const { t } = await import('./js/i18n.js');
const s = await (await fetch('js/ui/event.js')).text();
const ART = eval('(' + s.slice(s.indexOf('const ART = {') + 12, s.indexOf('\n};', s.indexOf('const ART = {')) + 2) + ')');
const id = 'update-sorry', gifts = { packs: 1 };   // l'id e i premi dell'evento
document.getElementById('evGifts').innerHTML = Object.entries(gifts).map(([k, n]) =>
  `<div class="ev-gift ev-${k}"><div class="ev-art">${ART[k](n)}</div><b>${n}</b><small>${t(`event.gift.${k}`, { n })}</small></div>`).join('');
document.getElementById('evT').textContent = t(`event.${id}.title`);
document.getElementById('evTxt').textContent = t(`event.${id}.text`, gifts);
document.getElementById('evDlg').showModal();
```

## Esempi: gli eventi già fatti (passati, i loro id non si riusano)

**Ringraziamento** (`test-thanks`, solo il 22/12/2026):
```js
{ id: 'test-thanks', from: '2026-12-22', to: '2026-12-22', packs: 3, dust: 25 },
```
- it: «Grazie per i tuoi test!» / «Stai provando QuitPoket prima di tutti, e ogni tua segnalazione lo rende migliore. Per ringraziarti, ecco un piccolo regalo.»
- en: «Thanks for testing!» / «You are trying QuitPoket before anyone else, and every report you send makes it better. As a thank you, here is a small gift.»
- es: «¡Gracias por tus pruebas!» / «Estás probando QuitPoket antes que nadie, y cada cosa que nos cuentas lo mejora. Para darte las gracias, aquí tienes un pequeño regalo.»

**Scuse** (`update-sorry`, 23/12/2026 fino alle 17:00):
```js
{ id: 'update-sorry', from: '2026-12-23', to: '2026-12-23', until: '17:00', packs: 1 },
```
- it: «Stiamo aggiornando l'app» / «Stiamo aggiornando QuitPoket e ci dispiace se noti qualche disagio. Per scusarci, ecco una bustina in regalo.»
- en: «We are updating the app» / «We are updating QuitPoket, and we are sorry if you run into any trouble. To make up for it, here is a booster as a gift.»
- es: «Estamos actualizando la app» / «Estamos actualizando QuitPoket y sentimos si notas alguna molestia. Para compensarlo, aquí tienes un sobre de regalo.»

Nei file i testi sono stringhe JS con l'apostrofo protetto: `'Stiamo aggiornando l\'app'`.

## Da non fare

- Non riusare mai un id (né di `EVENTS` né di `PAST_EVENTS`).
- Non mostrare il debito del timer nei testi (vedi `docs/decisioni.md`).
- Non modificare `data/sostanze*.json` né `data/molecole.json` (non riguardano gli eventi).
