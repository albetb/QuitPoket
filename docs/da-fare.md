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
- [ ] **Le icone in basso** che si muovono.
- [ ] **L'apertura delle bustine**, singola e "Apri 10"; su un iPhone, che le ombre sopra le carte non abbiano un bordo dritto.
- [ ] **L'azzeramento della collezione** con un backup vero.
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

### S1. 👁 Trascinare le carte mentre si apre una bustina
Provare se è piacevole muoverle con il dito, come nella collezione. Attenzione: il tocco ovunque per andare avanti e il tener premuto usano lo stesso gesto.

### S2. 👁 Molecole a palline e bastoncini in 3D per le alternative
Un prototipo dello stile 3D come immagine delle carte alternative. Verificare che si legga anche sulle carte piccole e quanto pesa nell'album.
- **Servono dati nuovi:** `data/molecole.json` ha solo coordinate piatte e senza la maggior parte degli idrogeni. PubChem offre anche strutture 3D: in `tools/fetch-molecules.mjs` la richiesta usa `record_type=2d`. Bastano le 23 Epiche e Leggendarie, in un file a parte.
- **9 carte su 23 sono un solo atomo** (n. 17, 28, 31, 36, 70, 72, 79, 108, 109): niente bastoncini. Per loro serve un'altra idea, per esempio una sfera lucida o un piccolo reticolo di atomi.
- **Prove consigliate:** nicotina (n. 80), benzene (n. 21), benzo[a]pirene (n. 25, la più grande con 20 atomi), monossido di carbonio (n. 33, la più piccola con 2) e cadmio (n. 31, un atomo).
- Disegnarle in SVG con sfumature, ferme: niente librerie 3D. I colori degli atomi possono seguire quelli usati di solito in chimica (carbonio grigio, ossigeno rosso, azoto blu).

### S4. Rivedere il pvp schermata per schermata
Passare tutte le schermate della sfida tra due telefoni e fare un elenco di cosa non va, con le immagini.

### S5. Partita già decisa: regola dei vantaggi
Deciso di **non** chiudere la partita in anticipo. Va studiata una regola che tenga vivi gli ultimi turni, dando a chi è sotto una possibilità di recupero.
Dato utile: ogni turno sposta la differenza di carte al massimo di 2. Una partita è già decisa quando il vantaggio supera `2 × turni rimasti + carte nel piatto`. Per prima cosa misurare quanto spesso succede e a che turno.

### S6. Psicologia dello smettere di fumare
Ricerca su cosa aiuta davvero, con fonti affidabili, per proporre meccaniche nuove e controllare quelle attuali. Guardare anche i rischi: premi che spingono a non registrare le sigarette, senso di colpa dopo una ricaduta.

### S7. Cosa serve per pubblicare l'app
Ricerca, da confermare con un professionista per la parte legale:
- **GDPR:** cosa cambia se l'app registra un dato sulla salute. Oggi i dati restano solo sul telefono, senza server, e l'app non contatta altri siti.
- **Salute:** se può essere classificata come app di salute o dispositivo medico, e quali frasi evitare.
- **Store:** come pubblicare una PWA, costi, età consigliata, regole sulle probabilità (anche per la prima Leggendaria anticipata, che oggi non si dice).

### S9. Descrizioni delle sostanze
Farle rileggere (`data/sostanze.tsv`).

### Forse in futuro
Sincronizzazione tra dispositivi, APK.
