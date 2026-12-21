---
paths:
  - "data/**"
  - "tools/**"
  - "fonti/**"
---

# Catalogo delle carte

`data/sostanze.tsv` è la fonte (modificabile in Excel/Sheets); `tools/build-cards.mjs` calcola i livelli 0–6, le
stime e le rarità per classifica con quote fisse e scrive `data/sostanze.json`, che l'app carica a runtime. Non
modificare i JSON a mano (sono bloccati in `.claude/settings.json`): si rigenerano con `npm run cards`. I test
verificano quote e coerenza del catalogo. Le regole del foglio sono nel README.

Traduzioni: per ogni `data/sostanze.<lang>.tsv` (solo i testi: nome, descrizione, dove, note) `build-cards` scrive
`data/sostanze.<lang>.json`, che `loadCatalog` in `cards.js` sovrappone al catalogo italiano.

`fonti/` contiene gli elenchi ufficiali IARC e CLP usati per verificare il foglio (incrocio per numero CAS).

Molecole: `tools/fetch-molecules.mjs` (`npm run molecole`, rete) scarica da PubChem le coordinate 2D (per CAS,
accettando solo il composto con la formula del foglio) in `data/molecole.json`; `build-cards` le copia nel campo
`mol` di ogni carta e `js/ui/molecule.js` le disegna come formula di struttura.
