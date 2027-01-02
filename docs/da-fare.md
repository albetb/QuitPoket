# QuitPoket: cose da fare

Solo quello che resta da fare. Quando un punto è finito si cancella da qui, e le sue regole vanno in
[decisioni.md](decisioni.md) (la storia sta in git). Le idee su cui riflettere ancora stanno in [idee-gioco.md](idee-gioco.md).

## Come usare questo file

- Prima di iniziare leggi `CLAUDE.md` e `docs/decisioni.md`. Dopo ogni modifica di regole o testi aggiorna `docs/decisioni.md`.
- I testi vanno cambiati in tutte e tre le lingue (`locales/it.js`, `en.js`, `es.js`).
- I numeri del gioco stanno in `js/appsettings.js`.
- **SOLO se specificato dall'utente**, dopo modifiche a `css/` o `js/ui/` lancia `npm run perf`.
- **👁 Da vedere prima**: la richiesta è aperta o è questione di gusto. Prepara una o più versioni, falle vedere all'utente e **non pubblicare senza il suo sì**.

## Da confermare sul telefono

Già fatti, manca solo la prova.

- [ ] **La sfida tra due telefoni** su due telefoni veri, anche in lingue diverse, con e senza catalizzatori (insieme a S4).
- [ ] **I testi del tutorial** (`tut.*`): l'utente li deve ancora rileggere.
- [ ] Le altre animazioni segnate "da provare" o "controllare" in [animazioni.md](animazioni.md).

## Da tenere d'occhio

- **La difficoltà delle battaglie**: chi ha solo Comuni e Non comuni sale ripido ([modalita-sfida.md](modalita-sfida.md#difficoltà)).
- **Residuo**: è in quasi tutte le terne di catalizzatori più forti; il correttivo è pronto ([catalizzatori.md](catalizzatori.md#combinazioni)).
- **Le schermate più lente**: [prestazioni.md](prestazioni.md#dove-intervenire).

## Con la seconda collezione

### R10. Un riquadro per collezione
Polvere e catalizzatori sono già divisi per collezione. Resta:
- un riquadro per collezione, con il suo conto e la sua polvere; premendolo la collezione si chiude o si riapre. Il tocco sulla polvere deve continuare ad aprire la spiegazione;
- le sue carte devono avere il campo `set` (oggi non c'è: senza, una carta è della prima collezione);
- il riepilogo delle bustine oggi somma tutta la polvere: se una bustina può avere carte di collezioni diverse, va divisa.

## Da provare o studiare

### S4. Rivedere il pvp schermata per schermata
Passare tutte le schermate della sfida tra due telefoni e fare un elenco di cosa non va, con le immagini.

### S6. Psicologia dello smettere di fumare
Ricerca su cosa aiuta davvero, con fonti affidabili, per proporre meccaniche nuove e controllare quelle attuali. Guardare anche i rischi: premi che spingono a non registrare le sigarette, senso di colpa dopo una ricaduta.

### S7. Cosa serve per pubblicare l'app
Ricerca, da confermare con un professionista per la parte legale:
- **GDPR:** cosa cambia se l'app registra un dato sulla salute. Oggi i dati restano solo sul telefono, senza server, e l'app non contatta altri siti.
- **Salute:** se può essere classificata come app di salute o dispositivo medico, e quali frasi evitare.
- **Store:** come pubblicare una PWA, costi, età consigliata, regole sulle probabilità (anche per la prima Leggendaria anticipata, che oggi non si dice).

### S9. Descrizioni delle sostanze
Farle rileggere (`data/sostanze.tsv`).

### S10. Studio dell'estetica (2/1/2027) 👁
Lo stile va bene e si tiene: colori dosati, ognuno con un significato. Leggibilità e linguette dei mazzi sono fatte; resta, in ordine (è un giudizio, non una misura):
1. **Mazzo e prossima battaglia competono** (stesso colore, peso simile; con il boss dorato no): schiarire il riquadro del mazzo. Insieme, il testo bianco sui riquadri grandi, che si legge poco (la riga piccola sotto il nome della battaglia).
2. **Troppi verdi vicini** (fascia, accento Acqua, Non comuni, risparmi): un mazzo di Non comuni si confonde con il suo riquadro.
3. **Il Tracker sembra di un'altra app**: verde fluo e rosso mattone più duri del resto, e chi fuma quanto la sua media vede un muro rosso. Tinte più morbide (vedi anche S6).
4. **Almeno 22 dimensioni di testo** nei CSS: ridurle a 7 o 8.

### Forse in futuro
Sincronizzazione tra dispositivi, APK.
