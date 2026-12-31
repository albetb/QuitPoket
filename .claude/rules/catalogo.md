---
paths:
  - "data/**"
  - "tools/**"
  - "fonti/**"
---

# Catalogo delle carte

`data/sostanze.tsv` è la fonte (modificabile in Excel/Sheets); `tools/build-cards.mjs` calcola i livelli 0–5, i
punteggi e le rarità per classifica con quote fisse e scrive `data/sostanze.json`, che l'app carica a runtime. Non
modificare i JSON a mano: si rigenerano con `npm run cards`. I test
verificano quote, regole e coerenza del catalogo. Le regole del foglio sono nel README.
Un valore scritto a mano (colonna `valori`) deve avere motivo e fonte (colonne `motivo` e `fonte`, con le stesse
chiavi), altrimenti il build si ferma; nel JSON finisce in `man`, con il valore che darebbe la regola.

Traduzioni: per ogni `data/sostanze.<lang>.tsv` (solo i testi: nome, descrizione, dove, note, motivo) `build-cards` scrive
`data/sostanze.<lang>.json`, che `loadCatalog` in `cards.js` sovrappone al catalogo italiano.

`fonti/` contiene le fonti usate per verificare il foglio, incrociando per numero CAS: gli elenchi ufficiali IARC e
CLP, i due PDF delle tabelle OEHHA/ARB e `fonti/oehha.tsv`, cioè quello che ne è stato letto per ognuna delle 111
sostanze (potenza, da dove viene, pagina, organi bersaglio). Le statistiche usano solo la tabella cronica.

Molecole: `tools/fetch-molecules.mjs` (`npm run molecole`, rete) scarica da PubChem le coordinate 2D (per CAS,
accettando solo il composto con la formula del foglio) in `data/molecole.json`; `build-cards` le copia nel campo
`mol` di ogni carta e `js/ui/molecule.js` le disegna come formula di struttura.
