# Tracker: collezione di carte

Dec 20, 2026 · @Galaxy Annihilator

## Obiettivo

Il Tracker diventa anche una collezione di carte: ogni carta è una sostanza presente nel tabacco o nel suo fumo, e si ottiene aprendo pacchetti che arrivano più spesso quando si fuma meno.

- **Motivare:** ogni sigaretta allunga l’attesa del prossimo pacchetto; ogni sigaretta evitata la accorcia.
- **Informare:** ogni carta spiega cos’è la sostanza e quali parti del corpo colpisce, con dati presi da fonti ufficiali.
- **Restare personale:** le carte non si scambiano né si vendono. Se qualcuno falsa le registrazioni inganna solo se stesso, quindi il gioco si fida dell’utente e non prevede controlli.

## Pacchetti e timer

Chi fuma esattamente la sua media riceve 2 pacchetti al giorno; ogni sigaretta in meno ne avvicina un altro, ogni sigaretta in più lo allontana.

*Chart: Alla media si ricevono 2 pacchetti al giorno, senza fumare 4 (Calcolato dalla formula sotto, con media di 6 sigarette al giorno)*

```latex
\text{pacchetti al giorno} = \max\left(0,\ 4 - 2 \times \frac{\text{sigarette}}{\text{media}}\right)
```

**Come funziona il timer**

- **Ritmo base:** senza fumare, un pacchetto arriva ogni 6 ore.
- **Penalità:** ogni sigaretta registrata aggiunge al timer 12 ore divise per la media (con media 6: +2 ore).
- **Visibile:** il timer del prossimo pacchetto è sempre in vista, e al tocco del pulsante grande mostra subito quanto si è allungato.

**Casi particolari**

- **Giorni non registrati:** a fine giornata, un giorno passato senza registrazioni riceve la penalità della media, come già avviene nei calcoli del Tracker. Se poi lo segni come giornata senza fumo, la penalità viene tolta.
- **Sigarette aggiunte dopo:** una sigaretta inserita a posteriori dal calendario allunga il timer come una registrata al momento; una cancellata lo accorcia.
- **Più del doppio della media:** il timer smette di avanzare per quel giorno, ma non si torna mai indietro: i pacchetti già ottenuti restano.

## La carta

Ogni carta è una delle 111 sostanze della lista FDA dei componenti dannosi del tabacco e del fumo: davanti si riconosce, dietro si impara.

| Campo | Lato | Esempio (formaldeide) | Da dove viene |
| --- | --- | --- | --- |
| Numero | Fronte | 041 / 111 | Ordine della collezione |
| Nome | Fronte | Formaldeide | Lista FDA, in italiano |
| Formula | Fronte | CH₂O | Dati chimici pubblici |
| Disegno | Fronte | Struttura della molecola, stilizzata | Disegnata dall’app, nessuna immagine esterna |
| Rarità | Fronte | Cornice e simbolo del livello | Regola della sezione Rarità |
| Statistiche | Fronte | Icone accese: polmoni, cancro | Sezione Statistiche |
| Descrizione | Retro | 2-3 righe: cos’è e cosa fa al corpo | Scritta da fonti ufficiali |
| Dove si trova | Retro | Un esempio fuori dalla sigaretta | Scritta da fonti ufficiali |
| Fonte | Retro | Link alla scheda usata | FDA, IARC |

Lo stile delle carte segue quello dell’app: superfici bianche in rilievo, angoli arrotondati, una cornice colorata solo per la rarità. Nessun elemento ripreso da giochi di carte esistenti.

## Statistiche

Le statistiche vengono solo da classificazioni ufficiali, mai da punteggi inventati: per gli organi non esiste un “voto” scientifico da 1 a 10, quindi la carta mostra cosa è accertato e quanto è certo.

| Statistica | Cosa significa | Come si mostra | Fonte |
| --- | --- | --- | --- |
| Cancro | La sostanza può causare tumori | Da 1 a 3 tacche: 3 = sicuramente cancerogena (IARC gruppo 1), 2 = probabilmente (2A), 1 = possibilmente (2B o solo FDA) | FDA + IARC |
| Polmoni | Danneggia l’apparato respiratorio | Icona accesa o spenta | FDA |
| Cuore | Danneggia cuore e vasi sanguigni | Icona accesa o spenta | FDA |
| Riproduzione | Danneggia fertilità o sviluppo del feto | Icona accesa o spenta | FDA |
| Dipendenza | Crea o rinforza la dipendenza | Icona accesa o spenta | FDA |

Una sostanza può avere più statistiche accese: l’arsenico, per esempio, è classificato come cancerogeno, tossico per il cuore e per la riproduzione. Il numero di statistiche accese è anche il “punteggio” della carta usato per la rarità.

## Rarità

Più una sostanza è pericolosa, più è rara: la rarità si calcola con una regola fissa dalle statistiche, uguale per tutte le carte.

```latex
\text{punteggio} = \text{tacche cancro (0-3)} + \text{icone accese (0-4)}
```

| Livello | Punteggio | Probabilità per carta | Cornice |
| --- | --- | --- | --- |
| Comune | 0-1 | 60% | Grigio chiaro |
| Non comune | 2 | 25% | Verde |
| Rara | 3 | 10% | Turchese |
| Molto rara | 4 | 4% | Viola |
| Leggendaria | 5 o più | 1% | Oro |

Le probabilità sono una prima proposta: vanno riviste quando il foglio con tutte le 111 sostanze dirà quante carte cadono in ogni livello, così che nessun livello resti vuoto o troppo affollato.

## Collezione

L’obiettivo è completare l’album di 111 carte; l’apertura dei pacchetti è il momento di festa, l’album è il posto dove imparare.

1. **Pacchetti in attesa:** i pacchetti ottenuti si accumulano fino a 4 in un contatore nella schermata principale, accanto al timer del prossimo.
2. **Apertura:** un tocco apre il pacchetto; le carte si girano una alla volta, la più rara per ultima.
3. **Album:** griglia numerata da 001 a 111; le carte mancanti sono sagome grigie con il solo numero, quelle ottenute mostrano il fronte e al tocco il retro.
4. **Filtri:** per rarità e per statistica (per esempio tutte le carte che colpiscono il cuore).
5. **Doppioni:** il numero di copie di una carta si legge solo aprendola ("Ne hai 3"), niente contatore sulla griglia. Ogni doppia diventa polvere; 10 doppie di una rarità comprano una carta mancante di quella rarità.

Pacchetti, carte e album si salvano nell’account come le sigarette, quindi si ritrovano su ogni dispositivo.

## Decisioni

Le sei scelte aperte sono decise; queste regole valgono per la costruzione.

| Decisione | Scelta |
| --- | --- |
| Carte per pacchetto | 5 |
| Doppioni | Si trasformano in polvere: 10 doppie di una rarità danno la polvere per comprare una carta a scelta di quella rarità |
| Pacchetti in attesa | Massimo 4: con 4 in attesa il timer si ferma finché non se ne apre uno |
| Pacchetto di benvenuto | Uno al primo avvio |
| Ritmo base | 4 pacchetti al giorno senza fumare, uno ogni 6 ore |
| Milligrammi per sigaretta | Non per ora |

## Prossimi passi

- [ ] Definire quanta polvere vale una doppia per ogni rarità
- [ ] Compilare il foglio delle 111 sostanze: nome, formula, categorie FDA, gruppo IARC, rarità, descrizione, dove si trova, fonte
- [ ] Rivedere le probabilità di rarità sui conteggi reali del foglio
- [ ] Disegnare la carta e l’album nello stile del Tracker
- [ ] Costruire timer, pacchetti, apertura e album nel Tracker

## Fonti

- [FDA, Harmful and Potentially Harmful Constituents (HPHCs)](https://www.fda.gov/tobacco-products/tobacco-products-ingredients-components/harmful-and-potentially-harmful-constituents-hphcs): 93 sostanze dal 2012, più 18 aggiunte ad aprile 2026; cinque categorie di danno (cancro, cuore e vasi, apparato respiratorio, riproduzione, dipendenza).
- [IARC, Agents classified by the IARC Monographs](https://monographs.iarc.who.int/agents-classified-by-the-iarc/): gruppi 1 (cancerogeno per l’uomo), 2A (probabilmente), 2B (possibilmente), 3 (non classificabile).
