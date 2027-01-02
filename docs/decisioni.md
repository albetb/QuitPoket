# Decisioni di QuitPoket

Le scelte in vigore, con il motivo quando non è ovvio. Quando una scelta cambia si riscrive la sua riga: la storia sta in git.
Le regole del foglio delle sostanze (colonne, calcolo dei livelli, fonti) sono nel [README](../README.md).

## Prodotto

- **Nome**: QuitPoket (manifest, titolo, nome sulla Home).
- **"Bustine", non "pacchetti"**: nei testi visibili i pacchetti di carte sono **bustine** in italiano,
  **booster** in inglese e **sobres** in spagnolo, per non far pensare al pacchetto di sigarette. "Pacchetto" (in
  inglese "pack") resta solo quando si parla di sigarette: prezzo, sigarette per pacchetto, benvenuto. Nel codice
  i nomi restano "pack" (variabili, chiavi dei testi, classi CSS, file, l'indirizzo `#pacchetti`).
- **Distribuzione**: PWA statica su GitHub Pages, si aggiorna da sola a ogni push su `main`.
  Il service worker chiede prima la rete e usa la copia salvata solo offline: così la nuova versione arriva alla
  prima apertura. Partire dalla copia salvata sarebbe più veloce, ma ogni aggiornamento richiederebbe due aperture.
  Il carattere (Nunito) è nell'app, in `fonts/`: nessun telefono contatta altri siti e c'è anche offline.
  Un'APK forse in futuro (la struttura senza build si può impacchettare con Capacitor).
- **Dati**: solo nel `localStorage` del telefono, nessun backend. Protezione: export/import JSON nelle impostazioni
  (con dentro anche tema, colore e lingua; importando un backup in un'altra lingua l'app si ricarica in quella), e dopo il
  primo salvataggio l'app chiede al browser di non cancellare i dati quando manca spazio (`navigator.storage.persist`).
- **Tono**: l'app non deve far sentire in colpa. Il debito del timer non si mostra mai (né testo né rosso).
  Il "+x min" rosso quando si registra una sigaretta resta: è una penalità e va vista.
- **Lingua**: italiano, inglese e spagnolo; i testi stanno in `locales/`, non nel codice (vedi README, "Testi e
  traduzioni"). Si usa la lingua del telefono se c'è, altrimenti l'inglese; si cambia con tre pulsanti in una card sua, la prima di "Aspetto"
  nelle impostazioni: vale con "Salva", che ricarica l'app (al primo avvio subito, perché chi non capisce la lingua non può riempire i campi). L'italiano è la lingua di riferimento: si scrive prima lì, e un testo non
  tradotto si vede in italiano.
- **Valuta**: accanto al prezzo, nelle impostazioni, un pulsante tondo bianco col simbolo in uso apre un riquadro con
  **€, $, £ e CHF** (`CURRENCIES` in `util.js`); casella e pulsante insieme sono larghi come le altre caselle. Si sceglie un
  simbolo, non una valuta: $ vale per tutti i dollari e i pesos. Cambia **solo il simbolo**, anche per i giorni passati:
  nessun importo viene convertito. Vale dopo "Salva" e va nel backup (`cfg.currency`). Al primo avvio si propone quella
  della regione del telefono, altrimenti l'euro; chi usava già l'app resta all'euro. Il posto dell'euro dipende dalla
  lingua (`fmt.money`), gli altri simboli vanno sempre davanti. Altre valute solo insieme alla loro lingua.
- **Tema**: chiaro o scuro, due pulsanti nelle impostazioni; niente "come il telefono". Al primo avvio si prende il
  tema del telefono e si salva: da lì in poi vale sempre quello salvato, anche se il telefono cambia (un vecchio backup
  che dice "Telefono" prende il tema del telefono di quel momento).
- **Impostazioni** (2/1/2027): un pannello dal basso con "Annulla" e "Salva" in fondo e, sopra, **tre tab** con il loro simbolo e il nome: **Tracker** (prezzo, sigarette per
  pacchetto, "Conta a partire dal"), **Aspetto** (lingua, stile, colore), **Dati** (backup, elimina). Simboli di un colore solo: il pallino del Tracker, una tavolozza, un archivio. Le tab sono come
  i selettori Chiaro/Scuro, più grandi: il riquadro del colore dell'app scivola da una all'altra, mentre il contenuto appare subito (si cambia tab anche strisciando di lato). Scartato: il contenuto che scorre di lato, brutto perché le tab hanno altezze diverse. Il pannello è alto quanto la tab aperta:
  si muove il bordo di sopra, tab e pulsanti restano fermi; su uno schermo basso scorre solo il contenuto. **Si riapre sull'ultima tab vista** (`qp-set-tab`, solo su questo telefono).
  Stile e colore si vedono subito ma restano solo con "Salva": chiuso in un altro modo torna tutto com'era. Esporta, Importa ed Elimina (con il loro simbolo) agiscono subito.
  Al primo avvio le tab ci sono già (lingua e backup servono lì), senza "Elimina"; un campo vuoto riporta al Tracker. Scartati: le tab come piastrelle dei popup, e un colore per ogni tab (il rosso ricordava "Elimina").
- **Colore dell'app** (l'accento): in "Aspetto", sotto lo stile, 10 colori sempre in vista in due file da cinque (prima 9, in un riquadro aperto da un pulsante "Tema"). I colori:
  Foglia, Bosco, Verde acqua, Turchese (predefinito), Laguna; Cielo, Oceano, Glicine, Orchidea, Ciliegio, in quest'ordine, per
tonalità (dal verde all'azzurro al viola al rosa) e, nella stessa tonalità, dal chiaro allo scuro: acqua, cielo, piante e
  fiori, che richiamano vita e benessere. **Niente rosso, arancione o rosa caldo**: l'accento
  sta sui pulsanti con cui si accetta e non deve confondersi col rosso di "cancella" (scartati Pesca, Corallo e
  Rosa; il Ciliegio è un rosa chiaro e freddo, lontano da quel rosso). **Niente colori simili a una rarità** (scartati Iris e Lavanda, vicini a Rara ed Epica, e Salvia, vicina al verde
  della Non comune), e niente menta piena (il verde delle bustine). Un colore che non c'è più torna al Turchese. Si salva
  sul telefono e va nel backup.
- **Anche la fascia in alto e la barra di stato del telefono** sono del colore scelto (2/1/2027; prima sempre verdi). La fascia sfuma verso una tinta vicina (dal verde al lime, dal blu all'acqua, dal viola al rosa; `--band1/2/3`), mai verso il bianco;
  la barra di stato prende il colore del suo bordo sinistro. Il verde resta delle bustine, della
  loro barra, del completamento della collezione, dell'icona e della schermata di avvio: è il colore della **prima espansione**, e ogni espansione avrà il suo.
- **Testo bianco sui pulsanti e sui badge del colore dell'app**, anche se sui colori chiari il contrasto è basso (circa 2): provato scuro il
  2/1/2027 e scartato, non piaceva. Scartato anche il pulsante più scuro con il testo bianco: spegneva i colori. I testi grigi invece
  sono più scuri di prima, nel tema chiaro.

## La giornata

- **La giornata finisce a mezzanotte** (`DAY_START_HOUR` = 0), come nel calendario. Vale per tutto: contatore, calendario e grafici, addebiti del timer, media e risparmi, segno
  "nuova" delle carte, boss del giorno, domenica, feste, eventi, "Conta a partire dal".
- **Scartata** (31/12/2026 - 2/1/2027): la giornata che finiva alle 4 di notte. Non era intuitiva: dopo mezzanotte il giorno nuovo del
  calendario era ancora bloccato e non si capiva perché.
- Aggiungendo un orario a un giorno è un'ora di quella data. Non si aggiunge niente nel futuro.
- Con l'ora legale una giornata dura 23 o 25 ore: si passa da un giorno all'altro con le date, mai contando 24 ore.
- **I salvataggi con la giornata che finiva alle 4** passano a questa regola una volta sola, alla prima apertura o
  importando un backup di quei giorni (`moveDays`, segno `game.dayHour`): le sigarette tra mezzanotte e le 4 tornano alla loro data
  portandosi dietro quello che avevano aggiunto al timer. Timer, bustine e premi non cambiano.

## Timer e bustine

- Senza fumare una bustina ogni 6 ore (4 al giorno); alla media esatta 2 al giorno.
- Ogni sigaretta allunga il timer, e **ogni sigaretta del giorno costa un po' più della precedente**: la i-esima
  costa 12 h / media × (½ + (i − ½) / media), ma **mai più di 12 h** (`MAX_CIG_H`). Con media 10 la 1ª costa
  40 min, la 10ª 1 h 44, la 15ª 2 h 20; metà media costa 4 h 30 invece di 6. Una giornata alla media costa 12 h
  con qualunque media: il tetto tocca solo sigarette ben oltre la media (con media 1 ogni sigaretta costa 12 h, con
  media 6 dalla 34ª).
  Così fumare meno rende di più e fumare di più pesa di più. Il costo dipende solo da quante sigarette ha il giorno,
  quindi vale anche per quelle aggiunte dal calendario: registrarle dopo, o tutte insieme, non fa risparmiare niente.
- **Tetto di 12 h per bustina**: il timer di una bustina (6 h + la sua penalità) non supera mai 12 h; il tempo
  già passato conta sempre (6 h, passa 1 h, +30 min → timer di 6 h 30, ne mancano 5 h 30). La penalità che non ci
  sta passa alle bustine successive, ognuna sempre entro le 12 h; oltre **4 bustine** di penalità (24 h) il resto
  non conta. Così registrare 10 sigarette insieme non dà mai un timer lunghissimo. Conseguenza voluta: arrivano
  sempre almeno **2 bustine al giorno**; sopra la media un giorno pesante pesa sulle bustine successive, ma
  fumare di più tutti i giorni non scende sotto 2 (il gioco premia lo scendere sotto la media).
- La penalità in attesa per le bustine successive non si mostra mai. Per riempirla in un giorno serve circa il 55% in più della
  propria media; per smaltirla, circa 3 giorni a metà della media.
- I giorni **prima di "Conta a partire dal"** non contano per le bustine: le sigarette aggiunte lì dal calendario
  non danno penalità, e spostare la data in avanti non restituisce penalità già date.
- Massimo **4 bustine in attesa**: il timer si ferma, ma le sigarette fumate intanto contano comunque
  (così non conviene tenere bustine chiuse per fumare "gratis"). Le **bustine extra** (benvenuto, domenica, feste, eventi e
  battaglie) si contano a parte, fino a 999, e non fermano il timer; si aprono prima quelle del timer.
- Le penalità si applicano **quando la sigaretta viene registrata**, mai riscrivendo il passato:
  le bustine già ottenute non si perdono mai.
- Un giorno senza registrazioni **vale zero sigarette**.
  Un rimborso (una sigaretta cancellata) annulla prima le ultime sigarette del giorno e ognuna restituisce
  **esattamente quello che aveva aggiunto** quando è stata registrata, anche se nel frattempo è cambiata la media
  o la regola (per questo `game.charged` tiene il costo di ogni sigaretta). Una sigaretta scartata dal tetto, se annullata,
  non restituisce niente (altrimenti superare il tetto e
  poi annullare cancellerebbe penalità vere). Torna prima la penalità ancora in attesa, poi come avanzamento del
  timer, così correggere tardi non costa niente.
- Il gioco parte al **primo salvataggio delle impostazioni**; le sigarette di quel giorno già registrate non contano.

## Media e premio della domenica

Se la media si potesse cambiare nelle impostazioni, abbassarla non converrebbe (penalità più alte per le stesse sigarette)
e alzarla ammorbidirebbe le penalità. Per questo:

- La media si sceglie **una volta sola**, al primo avvio (da 0 a 99, `MAX_BASE`), nella stessa card di prezzo, sigarette per
  pacchetto (al massimo 999, `MAX_PER_PACK`) e "Conta a partire dal". Dopo il primo avvio non compare più nelle impostazioni: si vede nel Tracker,
  in una pill nella casella "Media", sulla riga della scritta, a destra (solo il numero, es. "12"; la scritta "Media" si rimpicciolisce per farle spazio), tinta col colore della rarità della sua fascia:
  0 Leggendaria, 1–3 Epica, 4–10 Rara, 11–20 Non comune, 21+ Comune. È un dischetto piatto e tenue come il resto della pagina: fondo chiarissimo della rarità (scuro nel tema scuro) e numero del suo colore; solo la Leggendaria è piena e brillante, perché tenue il suo oro diventava beige. Scartati: il dischetto lucido in rilievo un terzo trasparente (usato fino al 2/1/2027: unico oggetto lucido della pagina, colori slavati), il quadratino come i giorni del calendario (sembrava un giorno), l'anello, il rombo, il vetro chiaro con il numero scuro (usato prima), l'esagono trasparente sopra il colore d'accento, il vetro colorato, la lastra con il bordo netto, la goccia, la biglia, la cupola e lo spessore sotto (sembrava un pulsante). Toccandola si apre la tabella delle bustine
  della domenica per ogni media: ogni riga ha sul lato sinistro un bordo spesso e arcuato del colore della sua fascia, e la riga della media attuale è tutta colorata.
- **Dischetti in rilievo** (come le carte piccole del riquadro del mazzo: colore sfumato, luce in alto, ombra, segno bianco) sono solo nella Sfida: la spunta delle battaglie vinte e il badge della
  potenza dei mazzi, che è esagonale (forma solo sua). Lì i colori delle rarità sono più scuri, per far leggere il numero, che è bianco su tutte le fasce (scartato il numero scuro solo sull'oro); l'oro no, perché scurito sembrava bronzo.
- **Ogni domenica** (da mezzanotte a mezzanotte) si apre una finestra che resta finché non si sceglie:
  - **Resta**: la media non cambia, premio piccolo. Sempre offerta. Il premio è il più piccolo fra quello della
    media e quello della media reale della settimana arrotondata per difetto (0,9 vale 0): chi dichiara 0 e ne
    fuma 3 al giorno prende il premio di 3. Vale anche per la domenica passata senza scelta.
  - **Abbassa di 1**: premio grande, cioè 3 × il premio piccolo della media **attuale**, non di quella nuova. Es. da 10 a 9: 12; da 1 a 0: 15. Offerta solo se la media della settimana è **strettamente minore di
    media + 1** e la media non è già 0.
  - **Abbassa di 2**: 3 × il premio piccolo della media attuale più 2 × quello della media attuale meno 1. Le bustine
    della settimana contano una volta sola: è una domenica sola, non due. Es. da 10 a 8: 12 + 8 = 20; da 3 a 1:
    15 + 10 = 25. Se uno dei due passi porta a una media già raggiunta, il suo 2 × non c'è. Offerta solo se la media della settimana è **strettamente minore di media − 2**
    (`DOWN2_GAP`): con media 10 serve meno di 8, quindi solo da media 3 in su. Sta sopra "Abbassa di 1", che
    resta, e con due frecce giù. Quando c'è, "Alza di 1" non c'è: con una settimana così non avrebbe senso.
  - **Alza di 1**: nessun premio. Offerta se la media non è già 99, il massimo (`MAX_BASE`), e se non c'è
    "Abbassa di 2". Con media 0 serve anche una settimana con almeno una sigaretta: a chi non ha fumato non si
    propone di iniziare (o ricominciare) a fumare.
- La settimana sono gli **ultimi 7 giorni, contati all'indietro dal momento in cui il popup appare** (alle 9 di
  domenica: dalle 9 della domenica prima), o dalla data "Conta a partire dal", se è dopo. Le sigarette di oggi contano
  solo se registrate prima che il popup appaia; mentre è aperto i numeri non cambiano. Se il popup non è mai apparso, i 7 giorni finiscono a mezzanotte
  tra domenica e lunedì. I giorni senza registrazioni valgono zero. Serve aver iniziato almeno il giorno prima della domenica.
- Premio piccolo per media: 0 → 6, 1–3 → 5, 4–10 → 4, 11–20 → 3, 21 e oltre → 2 (ogni colore della tabella ha un solo premio). Più la media è bassa, più bustine.
- Il premio grande vale solo per una media **mai raggiunta prima**: chi alza e poi riabbassa prende il premio
  piccolo della media attuale (altrimenti su e giù darebbe il premio grande ogni due settimane).
- **Ogni scelta chiede conferma** ("Sei sicuro?" con una frase sulle conseguenze), anche "Resta".
  Alzando la media la conferma ha l'etichetta "Sconsigliato" (anche da 1 in su). Nelle scelte la media è testo normale (scartata la pill colorata del Tracker: lì non stava bene). Il pulsante per
  abbassare è tinto di verde con una freccia giù, quello per alzare tinto di rosso con una freccia su.
- Passare da 1 a 0 e da 0 a 1 ha parole proprie. Da 1 a 0 il pulsante è "Smetti di fumare" e la conferma
  "Vuoi smettere di fumare?" con i benefici dello smettere: non una festa, ma la scelta più sensata sotto ogni
  aspetto. Da 0 a 1 il pulsante è "Inizia a fumare" e la conferma "Vuoi iniziare a fumare?" se la media non è mai
  stata sopra 0 (`game.maxBase`, la più alta mai avuta, partendo da quella dichiarata), altrimenti "Ricomincia a
  fumare" / "Vuoi ricominciare a fumare?"; sopra c'è l'etichetta "Sconsigliato" e il testo dice in modo oggettivo
  che non porta nessun beneficio. Mai rimprovero né senso di colpa.
- Se il popup è **ancora aperto a mezzanotte** tra domenica e lunedì, si chiude da solo e vale come "Resta": il premio
  piccolo mostrato arriva subito (al massimo dopo 30 secondi, o quando si riapre l'app) e l'app porta alla tab Bustine.
- Se la domenica passa senza scelta e senza il popup aperto, il lunedì arriva da solo il premio piccolo. Più domeniche **di fila** senza
  scelta danno **un solo premio, il più grande** fra i loro (cambia con la settimana fumata), anche se l'app è stata
  aperta in mezzo: per ognuna si aggiunge solo quanto supera quello già dato (`game.skip`). Una scelta chiude la serie.
- **Avviso della scelta automatica**: quando le bustine arrivano senza scegliere (domenica passata, o
  popup lasciato aperto fino alla fine della domenica), alla prima occasione un popup dice che la media resta quella e quante
  bustine sono arrivate davvero (il totale, se le domeniche sono più di una; con il tetto `MAX_EXTRA`). Si conta in
  `game.autoPacks` e sparisce quando si preme il pulsante, che porta alla tab Bustine: ricaricando o importando un
  backup non torna. Se non è arrivato niente non appare. Ordine: festa, avviso, scelta della domenica, eventi.
- **I popup con un pulsante obbligatorio** (azzeramento, feste, avviso, domenica, eventi, primo avvio) si chiudono solo con quello: Esc,
  "indietro" del telefono e un tocco fuori non fanno niente (`data-locked`, gestito in `sheet.js`). Le spiegazioni invece si chiudono anche così.
- I premi vanno nelle **bustine extra**, al massimo 999 in attesa (`MAX_EXTRA`, vale per domenica, feste e
  battaglie: oltre si perdono). La polvere di ogni collezione arriva al massimo a 99999 (`MAX_DUST`). Nessun avviso: al massimo il
  numero rosso (riquadro degli extra nella tab Bustine) o quello della polvere (Collezione). Scegliendo un premio (Resta o Abbassa) il popup si chiude, l'app porta alla
  tab Bustine, senza messaggi: le bustine appena ricevute sono subito lì da aprire. Lo stesso per
  il "Grazie!" delle feste (`gotPacks` in `main.js`). Alzare la media non dà bustine e non sposta.
- I soldi risparmiati si calcolano sulla **media dichiarata all'inizio**, non su quella attuale.
- Se la media dichiarata all'inizio è 0 non c'è una spesa da confrontare: il risparmio è una **simulazione** di chi
  fuma 10 sigarette al giorno (`SIM_CIGS`), meno quelle registrate. L'etichetta diventa "Risparmio su 10 al giorno" e
  in alto a destra della casella c'è un "?" che apre un popup con la spiegazione e un campo per cambiare il numero
  (numeri interi da 0 a 99, `SIM_MIN`/`SIM_MAX`, `cfg.sim`; con 0 il risparmio resta a 0 €). 10 è arbitrario, ma rende facile fare il conto per 20.
- **Colore di un giorno** (calendario, barre degli ultimi 7 giorni, cerchio): da verde (0 sigarette) ad arancione (la media), con i
  numeri sempre bianchi e un'ombra che li stacca dal giallo e dal lime (provati scuri il 2/1/2027: non ci stavano bene). **Sopra la media** è sempre lo stesso rosso, quello di "cancella", di quanto la si superi. Fino al 2/1/2027 la media
  era rossa: chi fumava come al solito vedeva un muro rosso, e la media è il punto di partenza, non un fallimento (scartati anche il
  corallo alla media e le tinte tenui, che nel tema scuro si somigliavano tutte). I colori sono `--day0` … `--day4` e `--day-over` in `base.css`.
- **I giorni passati non si ricolorano** quando la media cambia: ognuno ha il colore della media di quel giorno, anche se
  corretto dopo (`cfg.bases`, come `cfg.prices`; la domenica della scelta usa già la media nuova).
- **Sopra la media il cerchio** attorno al pulsante ha un secondo giro rosso, sopra il primo (che resta arancione),
  dalla media al doppio; oltre resta pieno. Con media 0 è pieno dalla prima sigaretta. Ha un bordo sottile del colore
  del fondo, perché i due giri si distinguano.
- **Oggi** nel calendario è sotto un vetro, lo stesso delle statistiche in battaglia, che come lì sporge intorno al giorno: 1px intero (0,8 in battaglia), perché con una frazione un lato viene più spesso dell'altro (senza sottolineatura).
- Il **calendario** mostra settimane intere: la prima e l'ultima riga sono completate con i giorni del mese prima e di
  quello dopo, semitrasparenti ma con il loro colore, e si toccano come gli altri (i giorni futuri restano non toccabili).
- Nel **dettaglio di un giorno** si passa al giorno prima o dopo trascinando in orizzontale (verso destra: il giorno
  prima; verso sinistra: il giorno dopo), con le due freccine ai lati della data o con le frecce della tastiera.
  **Non si va oltre oggi** (il foglio resiste, la freccina è spenta). Nel passato **non c'è limite**, come nel
  calendario, che lascia aprire qualunque giorno passato, anche prima di "Conta a partire dal". Cambiando mese il
  calendario dietro va a quel mese.
- Il riquadro "Media" del Tracker è la media degli **ultimi 7 giorni** (gli stessi del grafico), non del mese.
- Se cambiano il prezzo o le sigarette per pacchetto, il nuovo prezzo vale **da quel giorno in poi**: i giorni
  prima restano al prezzo di allora (`cfg.prices`), sia nei risparmi sia nel dettaglio del giorno. Più cambi nello
  stesso giorno contano come uno. Un salvataggio senza storico usa il prezzo attuale.

## Feste

- A **Natale, Pasqua, Ferragosto e Halloween**, chi apre l'app quel giorno o nei **2 giorni dopo** riceve un popup
  di auguri (testo diverso per ogni festa) con **10 bustine extra**, una volta per festa (l'anno dopo di nuovo).
  Se passano anche i 2 giorni dopo senza aprire l'app, il regalo non arriva più.
- Il popup resta finché non si preme "Grazie!", che dà le bustine. Se è anche domenica, prima la festa, poi la
  scelta della domenica (Pasqua lo è sempre).

## Eventi speciali

- Un evento regala **bustine extra e/o polvere** a chi apre l'app tra il giorno `from` e il giorno `to` (compresi,
  fino alla fine di `to`, cioè a mezzanotte), **una volta per evento**. Gli eventi sono una lista in `appsettings.js` (`EVENTS`):
  per crearne uno si aggiunge una riga con un `id` nuovo (mai riusarlo: segna l'evento come preso, `game.events`) e
  i due testi `event.<id>.title` e `event.<id>.text` nelle tre lingue.
- Un evento può chiedere di aver fatto qualcosa nell'app (`need`, una condizione in `NEEDS` di `events.js`): il
  popup appare appena la condizione è vera, entro i giorni dell'evento. Senza `need` vale per tutti.
- Il popup ha il titolo e il testo dell'evento e, sopra, un disegno per ogni premio (bustine, polvere) con la
  quantità. Resta finché non si preme "Grazie!", che dà i premi. Con delle bustine porta alla tab Bustine e
  non mostra messaggi, come le feste; con solo polvere resta dov'è.
- Ordine: gli eventi non appaiono prima della fine del primo avvio (spiegazione della tab Bustine vista) e
  aspettano la festa e la scelta della domenica. Più eventi nello stesso giorno: uno alla volta, nell'ordine della lista.
- Un evento può avere `until` (`'HH:MM'`, ora locale): nell'ultimo giorno finisce a quell'ora (senza `until`, a mezzanotte).
  Il popup già aperto resta e il regalo si può prendere; dopo quell'ora non ne compaiono di nuovi.
- Nella lista: **"Ecco i catalizzatori!"** (`catalysts-out`), dal 1/1/2027 al 3/1/2027 compreso (fino a mezzanotte),
  200 polvere, per tutti: annuncia i catalizzatori e dà la polvere per comprare i primi.
- Un evento passato si toglie dalla lista, insieme ai suoi testi, e il suo `id` va in `PAST_EVENTS` (`appsettings.js`):
  non si riusa mai, e un test lo controlla.
- Eventi passati (tolti dall'app): `test-thanks` (22/12/2026), `update-sorry` (23/12/2026), `friend-duel` (24–31/12/2026).

## Benvenuto e primo avvio

1. Al primo avvio si aprono le impostazioni (prezzo e media vuoti e obbligatori) con sopra un pop-up di benvenuto.
   Non si chiudono finché non si salva (o non si importa un backup).
2. Il primo salvataggio crea il gioco con **5 bustine di benvenuto**, come bustine extra (il timer parte
   subito), e porta alla tab Bustine.
3. Alla prima visita della tab Bustine un pop-up spiega carte e bustine.
4. Se all'apertura della **quinta bustina** l'utente non ha ancora nessuna Epica (neanche neon) e la bustina non contiene
   un'Epica o di meglio, la sua **quinta carta è un'Epica** normale. È nascosto all'utente.
5. La serie senza Leggendarie **parte da 90** (`WELCOME_DRY`), quindi la prima Leggendaria arriva al massimo alla **decima
   bustina**. Non lo si dice: resta una sorpresa.

## Azzeramento della collezione

Una volta sola, per chi aveva iniziato con le statistiche, le rarità e i mazzi di prima (`js/reset.js`, `js/ui/reset.js`).

- **Un popup lo spiega e aspetta il suo pulsante**: finché non lo si preme non cambia niente. Viene prima di ogni altro popup.
- **"Scarica prima un backup"**, un interruttore già acceso: premendo "Ricomincia" il file si scarica **prima** di azzerare. Se il
  download non parte, non si azzera e lo si dice.
- **Ripartono da zero** carte (anche neon e segreta), polvere, catalizzatori, conti delle bustine aperte, mazzi e battaglie.
  **Restano** sigarette, impostazioni, media, timer con le sue bustine in attesa, premi della domenica, feste ed eventi già presi.
- **Tornano tutte le bustine già aperte, meno una per ogni battaglia diversa vinta** (rivincendola si riprende), come bustine extra, al massimo 999.
- Da lì valgono le garanzie dei nuovi giocatori. Le spiegazioni già lette non tornano, tranne quella del mazzo.
- `game.reset` dice l'azzeramento già fatto; `GAME_VERSION` non cambia. **Un backup di prima, importato dopo, riparte allo stesso modo.**
  Chi non ha ancora aperto bustine non vede il popup. La partita tra due telefoni lasciata a metà si perde.

## Carte e rarità

- 111 carte = le 111 sostanze della lista FDA HPHC (93 del 2012 + 18 di aprile 2026).
- 5 carte per bustina. Pull rate per posizione:
  - carte 1–3: sempre Comune;
  - carta 4: Rara 10% · Epica 2,5% · Epica neon 1% · Leggendaria 0,4% · Leggendaria neon 0,25% · segreta 0,05% · resto Non comune (85,8%);
  - carta 5: Rara 40% · Epica 10% · Epica neon 4% · Leggendaria 1,6% · Leggendaria neon 1% · segreta 0,2% · resto Non comune (43,2%).
  La 4ª ha un quarto delle probabilità della 5ª, per ogni rarità dalla Rara in su. Un'Epica o di meglio esce nel 20%
  delle bustine, una Leggendaria di qualsiasi tipo circa ogni 29, senza contare le garanzie.
  Le carte si rivelano dalla meno rara alla più rara.
- **Garanzie: prima si tira normalmente.** Se nella bustina è già uscita una carta della rarità garantita o migliore, in
  qualunque versione, resta quella; solo se non c'è, la 5ª carta diventa una carta di quella rarità, sempre normale.
- **Leggendaria garantita dopo 100 bustine**: la 100ª bustina di fila senza Leggendaria ne ha una come 5ª carta.
  Il conteggio riparte da ogni Leggendaria trovata in una bustina (anche neon o segreta), non da quelle create con la polvere.
  La regola è scritta sotto la tabella delle probabilità; che per un nuovo giocatore si parta da 90 no.
- Rarità: Comune, Non comune, Rara, **Epica**, Leggendaria. Quote fisse **32 / 31 / 25 / 15 / 8**,
  assegnate per classifica di **punteggio**: la forza di una statistica è il suo valore
  per la quota di carte del set che quel valore batte, e il punteggio è la radice della somma dei quadrati delle
  cinque forze. Così una statistica rara nel set vale di più e la carta vale soprattutto per la sua statistica
  migliore, che è quella con cui vince in battaglia. A pari punteggio decide il numero della carta, così due carte
  identiche restano vicine; i confini non spezzano mai carte pari. Le 8 Leggendarie sono una scelta di gioco:
  tra l'8ª (Acroleina) e la 9ª (Berillio) il punteggio è quasi uguale.
  Se una carta cambia rarità, chi ce l'ha la tiene con quella nuova e la polvere già ricevuta non cambia. Correzioni a mano
  possibili dalla colonna `rarita` del foglio: oggi nessuna.
- **Simbolo della rarità**: Comune, Non comune e Rara hanno 1, 2 e 3 rombi; l'**Epica** una sola **stella a 4 punte**
  e la Leggendaria una stella a 5 punte, ognuna nel colore della sua rarità
  (`rarMark`/`rarGem` in `card.js`). Una sola e non quattro: sulla carta piccola quattro stelline si impastavano.
- **Carte alternative**: ogni Epica e ogni Leggendaria esiste anche in un'altra versione, **neon**: stessa
  carta e stesse statistiche, un altro aspetto. "Epica neon", "Leggendaria neon" (in inglese "Neon Epic", in spagnolo "Épica neón").
  - **Probabilità**: Epica neon 4% e Leggendaria neon 1% alla 5ª carta, un quarto alla 4ª. Nella tabella delle probabilità hanno
    una riga a parte. Possono uscire dalla prima bustina.
  - **Simbolo**: due simboli della rarità vicini (due stelle a 4 punte, due stelle), ovunque appaia la rarità. Tra i rombi
    dei mazzi (Sfida) no: un simbolo solo, quello della rarità, perché in battaglia valgono come le normali.
  - **Escono dalle bustine**; con la polvere si creano solo a collezione finita (vedi "Polvere"). I doppioni si contano a parte e valgono il doppio (128 e 512).
  - **Non sbloccano** la carta normale (che si può ancora trovare o creare), ma si giocano anche senza averla.
  - **Non contano per l'album**: conto, barra e "N/111" sono solo delle normali. Nel riquadro in alto, solo se ne hai almeno
    una, due carte piccolissime (chiare o scure come il tema) e quante ne hai di diverse, senza totale.
  - **Nessun posto vuoto**: quando ne trovi una compare nella griglia subito dopo la normale (anche se la normale manca) e
    risponde ai filtri come lei. Nel dettaglio, al posto di "N/111", ha la sua sigla: **75B**.
  - **In un mazzo una sola delle due versioni**: nell'editor toccare l'altra le scambia, anche a mazzo pieno. Per
    sbloccare la Sfida servono 8 carte diverse: le due versioni di una carta valgono una.
  - Gli avversari del computer non le usano; nella sfida tra due telefoni l'altro vede la versione che usi.
  - Un salvataggio senza `game.alt` è valido: non ne ha nessuna.
- **Carta segreta**: una sola per set, un'altra versione della carta più importante. È la più rara e nasconde una
  curiosità scientifica vera. Nel set 1 è la **(R)-nicotina**, sigla **80R**: la nicotina allo specchio. "Leggendaria segreta"
  (in inglese "Secret Legendary", in spagnolo "Legendaria secreta").
  - **Probabilità**: 0,2% alla 5ª carta e 0,05% alla 4ª: 1 bustina su 400.
  - **Nessun indizio prima di trovarla**: né posto vuoto, né contatore, né voce, né testo. L'unica eccezione è la sua riga
    nella tabella delle probabilità, che non dice quale carta sia. La riga nella tabella della polvere compare solo dopo, o quando si può creare; lo stesso le righe delle neon, ognuna quando ne hai una di quella rarità.
  - **Simbolo**: una stella sola a sei punte, piena, quasi un esagono, arancione dorata (`--unique` in `base.css`), alta come gli altri simboli dappertutto (più grande, provata, stonava accanto a loro); anche tra le cartine dei mazzi, su fondo dello stesso arancione, per far vedere che la si ha. Scartati: tre stelle da Leggendaria, e le punte più marcate (era la stella di David).
  - Per il resto vale quello delle neon: stesse statistiche della normale, fuori dai conti dell'album, si crea solo quando hai tutte le neon (vedi "Polvere"), non
    sblocca la normale, in un mazzo una sola delle tre versioni, l'altro giocatore la vede. Un doppione vale 1024, il doppio di una
    Leggendaria neon (scelta nostra, `SECRET_DUST`).
  - **Contatore**: nel riquadro in alto, a destra delle neon e fatto allo stesso modo: una carta piccolissima e il numero.
  - È una Leggendaria: se esce quando scatta una garanzia resta lei, e fa ripartire il conto delle 100 bustine. In una bustina si
    mostra per ultima.
  - **Testi**: il retro dice che cos'è una forma speculare, quanta ce n'è nel tabacco (meno dell'1% della nicotina) e nel fumo (fino al 3%,
    di più per il calore e le reazioni della combustione); le note che si lega ai recettori circa dieci volte meno, **ma non che è innocua**. Fonti in
    `js/secret.js`.
- Simulazione: l'album si completa in circa 275 bustine con la polvere. Per chi resta a 10 al giorno sono circa 105 giorni, 74 vincendo ogni giorno il boss.

## Polvere

- **Ogni collezione (espansione) ha la sua polvere**: i doppioni danno polvere della loro collezione, che vale solo lì,
  per le carte mancanti e per i suoi catalizzatori. Nel gioco salvato `game.dust` è `{collezione: polvere}`
  (`dustIn`, `addDust` in `cards.js`); una carta dice di quale è nel campo `set` (senza: la prima).
- **Un riquadro per collezione nella tab Collezione** (2/1/2027): la card con il nome, il conto, le neon e la segreta e la polvere, poi i catalizzatori e le sue
  carte. **Il completamento è la card stessa**, che si riempie da sinistra dei tre colori della bustina, pieni come su di lei; la parte che manca è dello stesso colore ma scuro (`--pack-d`), e le scritte sono bianche
  nei due temi (scartato il colore trasparente sul fondo del tema, che sembrava slavato). Dietro, intarsiata, la molecola della
  carta che ha la versione segreta (nella prima la nicotina, disegnata come nell'album: non dice che la segreta esiste). La striscia dei catalizzatori
  è fatta allo stesso modo. Con più di una collezione, un tocco sulla card la chiude e la riapre
  (`qp-closed`, solo su questo telefono); con una sola non c'è la freccia. I filtri valgono per tutte; il dettaglio scorre solo quelle aperte.
  Scartati: il titolo con due strisce uguali sotto, e lo stesso dentro una card bianca.
- **La prima espansione si chiama "Ombre di Cenere"** (en "Ashen Shadows", es "Sombras de Ceniza"; `set.1` nei testi). Per una futura: "Ultima Brace".
- **Il nome di un'espansione è un logo** (2/1/2027), come nei giochi di carte veri, e ogni espansione avrà il suo, con un altro carattere e un altro effetto. Quello di "Ombre di Cenere" ha i colori della sua bustina, dal bianco in alto alla menta, al verde e all'azzurro in basso, con gli spigoli chiari o scuri come una pietra tagliata e un bordo scuro sottile che lo stacca dal verde. Su due righe sulla bustina grande (e sulle sue schegge), su una nella Collezione e nell'elenco dei catalizzatori, uno per lingua. Scartati: la cenere bianca che il vento porta via da destra (i frammenti non piacevano), la brace arancione, l'ombra lunga, il carbone con le crepe, i caratteri con le grazie e quello massiccio con il filo bianco.
- Il numero si vede solo nella Collezione, nella **card della sua collezione**, a destra del nome, così si capisce che vale per quella
  collezione. **La polvere è di una sola famiglia, simbolo pieno e numero, chiara o scura secondo lo sfondo** e senza contorno: viola pieno sul chiaro, lilla sul tema scuro (`--dust-ink`: pulsanti, costo, catalizzatori, regali), lilla molto chiaro con un'ombra viola sulla card della collezione, nei due temi (`--dust-hi`); al limite il numero è rosso chiaro. Un colore solo non si legge ovunque: quello chiaro, sul bianco, era solo la sua ombra. Sul banner dei catalizzatori sta in un incavo, come lo slot di una carta mancante, inclinato con il banner: l'incavo resta lì e scorrendo il numero ne esce e si ferma sulla riga del titolo, sullo stesso fondo, così il colore non cambia (scartata una pillola piatta). Se il colore di un'altra espansione lo chiede, la sua polvere può avere un altro colore, uguale in tutta l'espansione (scartati: l'ombra scura, che sul turchese non bastava, l'ombra bianca solo sotto, che si leggeva peggio, il lilla chiaro con il contorno viola e i pulsanti viola pieni, il contorno bianco, che sembrava un adesivo, e il lilla chiaro con l'ombra anche sul bianco). Le scritte della card e dei catalizzatori hanno un'ombra, che le stacca dal colore dell'espansione; la stessa ce l'hanno quelle di tutti i riquadri inclinati (mazzi, battaglie, catalizzatori, statistiche in battaglia, fine partita), tranne le battaglie bloccate. Così anche le scritte bianche su un colore pieno: pill in battaglia, potenza dei mazzi, "Nuova", spareggio e, più leggera, i pulsanti. Non il badge della media e la pill dell'editor del mazzo, che hanno il fondo tenue o bianco, né i bollini piccoli. Toccandolo si apre la spiegazione.
- Ogni doppione diventa polvere: 1 / 4 / 16 / 64 / 256 secondo la rarità (×4 per livello).
- Una carta mancante costa la polvere di 10 doppioni della sua rarità: 10 / 40 / 160 / 640. La Leggendaria costa
  la polvere di 5 doppioni (1280), la metà. Un doppione neon vale il doppio (128, 512), uno della segreta 1024.
  Scartati prezzi più alti (16 e 8 doppioni): con i catalizzatori da comprare allungavano troppo l'album.
- **Neon e segreta con la polvere, a collezione finita** (`js/sale.js`). Vale per ogni espansione da sola: le sue carte, i suoi
  catalizzatori, la sua polvere.
  - **Neon**: quando hai tutte le carte normali dell'espansione e hai comprato tutti i suoi catalizzatori. Il pulsante sta sopra la carta
    normale, se non hai la sua neon. **Segreta**: quando hai anche tutte le neon. Il pulsante sta sopra la neon della stessa carta (nel set 1 la nicotina).
  - **Costo**: la stessa regola delle normali, con i loro doppioni: Epica neon 1280, Leggendaria neon 2560, segreta 5120.
  - **Prima non si dice niente**, neanche un indizio. Allo sblocco delle neon un popup lo dice, una volta per espansione (`game.saleSeen`).
    Nella tabella della polvere le righe e i costi di neon e segreta compaiono solo quando si possono creare (prima, se ne hai una, un trattino).
  - La segreta resta una sorpresa: il pulsante e la schermata di creazione dicono "???", finché non si gira la carta.
  - Creata una neon o la segreta, il dettaglio si sposta su quella carta.
  - Simulazione: collezione e catalizzatori finiti in circa 300 bustine, tutte le neon in circa 590 (circa 1700 senza crearle).

## Statistiche

- 5 statistiche (cancro, polmoni, cuore, riproduzione, dipendenza), ognuna **0–5**, calcolate da classificazioni
  ufficiali (FDA, IARC, CLP, OEHHA della California) con le regole del README; mai punteggi inventati.
- **Il +1 di gravità**: nel cancro +1 se la **potenza** (quanto cresce il rischio di tumore per dose) è almeno 1; in
  polmoni, cuore e riproduzione +1 se per l'**OEHHA** quella sostanza colpisce quell'organo. La "lista ridotta" della FDA
  non conta: dice cosa i produttori devono misurare, non quanto una sostanza è dannosa.
- 0 = nessuna classificazione: è un dato, non una stima.
- Dove mancano dati ufficiali il valore è **stimato** e la parte piena è a strisce diagonali. Stime attuali:
  CO e nicotina sul cuore, diacetile e berillio sui polmoni. L'**Ammoniaca** ha 0 in dipendenza: per la Commissione
  europea gli esperimenti non mostrano più nicotina nel sangue con il tabacco trattato con ammoniaca.
- **Un valore a mano fa vedere lo stesso la scienza**: la scheda "i" mostra comunque le
  classificazioni ufficiali (se non ce n'è nessuna, "La FDA non classifica questa sostanza per…"), che
  il valore è «modificato da noi» (senza dire come si calcola:
  né il valore della regola né i nostri conti), il motivo e il link alla fonte, col solo nome del sito. La potenza stimata da noi (Aflatossina B1) è detta
  tale sotto il Cancro, con motivo e link. Nel foglio sono le colonne `motivo` e `fonte`; senza, il build si ferma.
- La tossicità acuta per inalazione (CLP) alza i polmoni solo per le sostanze che FDA classifica già come
  tossiche per le vie respiratorie (altrimenti la nicotina avrebbe un danno ai polmoni che nessuna fonte le dà).
- IARC verificato sull'elenco ufficiale (`fonti/iarc-classificazioni.csv`), CLP sull'Allegato VI ATP23
  (`fonti/clp-annex-vi-atp23.xlsx`). Quando una fonte classifica i composti e non l'elemento (arsenico, cromo,
  nichel, piombo) si usa la forma presente nel fumo; il motivo è nella colonna `note` del foglio.

## Sfida

Regole complete, nemici e simulazioni in [modalita-sfida.md](modalita-sfida.md). In breve:

- Battaglie a carte contro il computer, con le regole della **"Mano di 3"** (dettagli in
  [variante-mano.md](variante-mano.md)): mazzo di **8 carte** diverse della collezione, fino a 4 mazzi salvati, mazzi
  mescolati, 3 carte in mano, si sceglie la carta anche in difesa, massimo 20 turni (poi vince chi ha più carte, mazzo
  e mano; a pari carte lo spareggio: vince il turno dopo). A ogni pareggio le carte vanno nel piatto e attacca l'altro.
- **Punti del mazzo**: le **Comuni sono gratis**, le altre carte costano i punti della loro rarità (Non comune 1, Rara 2,
  Epica 3, Leggendaria 4; una versione alternativa o la segreta costano come la carta normale) e un mazzo di 8 carte
  non può superare **16 punti** (`RARITY_COST` e `DECK_POINTS` in `appsettings.js`: si cambiano o si tolgono lì). Così
  le Comuni servono: sono loro che permettono di portare le carte forti. Ci stanno al massimo quattro Leggendarie
  (16 punti, più 4 Comuni).
  - **Perché le Comuni sono gratis** (1/1/2027): prima ogni carta costava un punto in più e il limite era 24 (boss 30). Con 8 carte
    per mazzo è la stessa regola (provate tutte le 495 combinazioni di rarità), ma i conti sono più facili: una Comune ci sta sempre, e
    i punti che si leggono sono proprio quelli che restano da spendere (prima con 20/24 e quattro Leggendarie ci stavano solo Comuni).
  - **Una carta che non ci sta non si può mettere**: nell'editor è spenta e scolorita, e toccandola lampeggia la
    card del mazzo (come succede con il mazzo pieno). Niente stato "mazzo che sfora": nell'app non c'è nessun
    messaggio sui mazzi oltre il limite.
  - **La spunta dell'editor** mostra solo le carte del mazzo e quelle che ci stanno ancora: scegliendo o togliendo una carta le
    altre spariscono o tornano da sole, e la riga della carta toccata resta ferma finché c'è da scorrere. A mazzo pieno resta solo il mazzo.
    Senza la spunta (è così quando si apre l'editor) ci sono tutte, con quelle che non ci stanno spente. Scartato: nasconderle sempre.
  - **La card del mazzo nell'editor** (2/1/2027, in prova): una card inclinata alta come i catalizzatori, con
    il nome, le carte, i punti e a destra l'esagono della potenza. Ha la tinta dei catalizzatori sotto, un po' più decisa: chiara con i testi scuri nel tema chiaro, profonda in quello scuro (scartato il colore pieno con i testi bianchi: pesava troppo). Si riempie del colore d'accento con i punti spesi, e quando il colore arriva ai
    punti scopre la molecola della carta più rara, intarsiata dietro (la stessa della linguetta del mazzo). Prima nome, pillola e potenza erano sciolti nella prima riga.
  - **In alto solo i riquadri inclinati** (2/1/2027), il mazzo e i suoi catalizzatori, senza una fascia dietro: le carte ci passano sotto fino al bordo dello schermo e sbiadiscono salendo (scartati: la fascia piena e stondata, e le carte senza dissolvenza, che spuntavano tra un riquadro e l'altro). Il posto vuoto ("Aggiungi") resta trasparente, solo il bordo tratteggiato: le carte si intravedono. In basso una fascia piena e stondata con i pulsanti, come la barra di navigazione.
  - **I due numeri**: le carte, con il simbolo delle
    due carte della tab Collezione, e i punti, con **un rombo grigio preso da `rarGem()`**, la stessa forma
    che portano le carte (scartato verde: a mazzo pieno sembrava completo anche quello). Il limite ("/8", "/16") è scritto più piccolo
    accanto al numero, che resta largo come il limite perché nulla si muova mentre scegli. Scartate: due pillole separate (più
    larghe e con due limiti ripetuti per esteso), una sola carta come simbolo (si leggeva meno).
  - **I mazzi salvati prima dei punti** si sistemano una volta sola, all'avvio quando il catalogo è pronto (`fitDecks` in
    `duel.js`, segnata con `duel.v = 3`): si tolgono le carte più care (a parità l'ultima della lista) finché il mazzo
    rientra. Un mazzo di meno di 8 carte non entra in battaglia (`validDeck`) e si ricompone nell'editor.
  - Il limite vale anche **tra due telefoni**: un QR con un mazzo oltre i punti viene rifiutato con il suo messaggio.
  - **Avversari**: i 9 nemici stanno nei 16 punti come il giocatore, i boss arrivano a **22** (`BOSS_POINTS`), altrimenti
    il Conte non terrebbe insieme i veleni, le monete e la muffa. I mazzi sono in [modalita-sfida.md](modalita-sfida.md).
- **Catalizzatori**: fino a 3 per mazzo, comprati una volta con la polvere della loro collezione e usabili in più
  mazzi. Sono 15: 9 effetti solo per te e 6 regole che valgono per tutti e due. Nell'app non si dice quali sono regole e quali
  effetti: basta la descrizione di cosa fanno. Il prezzo va da 50 (Combustione e Inalazione, le più utili a chi inizia) a 200, 2.000 in tutto. Uno 0 resta 0 e niente supera 5. Anche gli
  avversari dalla 5ª battaglia ne hanno. Tra due telefoni, se uno dei due non ne ha si gioca senza. La lista ne ha uno
  per riga, con cosa fa e il suo pulsante; l'acquisto chiede conferma e non si annulla. Si apre anche da un pulsante nella Collezione, che dice quanti ne hai (in prova). `CATALYSTS_ON` in `appsettings.js` li spegne. **Per leggerli** (prima della battaglia, in battaglia, dopo il QR): un riquadro inclinato per catalizzatore, tutti della stessa altezza, con il nome, cosa fa e il suo simbolo grande intarsiato. Di chi sono lo dice il colore, senza scritte: i tuoi l'accento, i suoi il rosso; in battaglia i suoi sono anche specchiati e arrivano dal suo lato. Scartati il fumetto unico, l'etichetta "I suoi catalizzatori" e il simbolo piccolo su una fascia piena. Tutto in [catalizzatori.md](catalizzatori.md).
- **Statistiche cambiate dai catalizzatori, nella pila dell'attacco**: il quadrato mostra il valore che conta. Tutta
  la barra ha l'altezza e il colore del nuovo valore (scartate le sole stanghette in più di un altro colore: brutte da vedere). Nell'angolo un "+" verde o un "-" rosso per ogni punto. Sul campo lo stesso, su tutte e due le carte, ma solo
  per la statistica giocata; sotto c'è il valore e **una freccia per ogni punto** in più o in meno, coperta per metà
  da quella dopo (lo stesso sui valori in difesa e nella barra della statistica scelta, dove stanno a sinistra della
  barretta, così il numero non si sposta; se il nome non ci sta si accorcia la barretta, poi si rimpicciolisce il nome).
  La barretta è a cinque tacche, del colore del valore come sulla carta, su un fondo bianco che la stacca dal rosso.
- **Scelta del mazzo** (1/1/2027): come la scelta del personaggio in un gioco, nello stile degli striscioni. Un ritratto per mazzo (la molecola
  della carta più rara, la prima scelta se sono più d'una) e il banner di quello in uso, uniti in una forma sola. Nel ritratto cinque barrette dicono quanti punti ha il mazzo in ogni statistica (un gradino ogni 5), tutte di un colore, centrate in altezza come un'onda sonora, con la potenza sotto, nel suo esagono (prima era un numero semplice) e la molecola intarsiata dietro, tenue per non disturbare le barrette (toglierla è stato scartato). Scartati: la lunghezza come percentuale della potenza (un mazzo debole sembrava forte nel poco che ha), i colori dei valori (ripetevano la lunghezza e stonavano con l'accento), il trattino per le statistiche che mancano (si confondeva con la molecola), il solo numero grande, le barrette a segmenti o allineate in basso, un pentagono, le icone delle statistiche (troppo piccole). Il riquadro bianco
  intorno e la scritta "In uso" non ci sono più: il mazzo in uso è quello tinto, in una tinta chiara del colore d'accento (2/1/2027; prima era pieno, e risaltava quanto la battaglia da giocare: ora di pieno c'è solo quella; il suo testo è bianco, con un'ombra più forte che lo stacca dai colori chiari; il boss ha il testo scuro con un'ombra leggera nel tema chiaro, dove il bianco sull'oro si leggeva male, e crema con l'ombra forte nel tema scuro, con la corona dietro più tenue). Le carte del mazzo sono piccole carte
  colorate, senza bordo bianco e con l'ombra, come staccate dal banner. Scartate la griglia inclinata e gli striscioni uno sotto l'altro (con
  4 mazzi lunghi, e troppo simili alle battaglie). È dritta: alta com'è, l'inclinazione degli altri riquadri era troppa.
  La stessa scelta è in cima alla schermata del QR, senza matita né "Nuovo mazzo": lì si sceglie soltanto.
  I catalizzatori del mazzo sono intarsiati accanto al nome (e, nel riquadro piccolo prima della battaglia, accanto alla potenza), grandi e tenui come i simboli delle battaglie; i posti vuoti non si segnano. Scartati: i quadratini bianchi, anche più grandi, e i simboli più grandi dietro il nome, che con un nome lungo lo disturbavano.
  Nel foglio prima della battaglia il simbolo del nemico è intarsiato in alto a sinistra (2/1/2027), grande e tagliato dal bordo, dietro il nome: rosso come i suoi catalizzatori, oro per il boss. Scartati: il colore dell'app (è quello del tuo mazzo, nello stesso foglio) e il simbolo piccolo e intero (sembrava un'icona).
  **L'editor si apre solo dalla matita** (2/1/2027; prima da tutto il banner, e ci si finiva per sbaglio). **I catalizzatori toccati** mostrano cosa fanno, con gli stessi riquadri e la stessa entrata della battaglia; un tocco ovunque li chiude, e anche scorrere la pagina.
  Le carte nel banner si girano e si spostano con il dito (2/1/2027), solo per bellezza: l'ordine non conta e non si salva. Girata non mostra il dorso ma una carta semplificata: chiara, con bordo, molecola e cinque barre delle statistiche del colore della rarità; Epiche, Leggendarie, neon e segreta hanno la cornice e lo stile della loro carta, e nel tema scuro solo neon e segreta sono scure (prima c'era la carta vera in piccolo, ma così piccola non si leggeva).
  Anche le bustine in premio (lista delle battaglie, foglio prima della battaglia, vittoria) si trascinano come quella da aprire e tornano a posto: quelle già prese, grigie, no.
- **Potenza del mazzo**: la somma di tutte le statistiche delle sue carte, in un esagono nel riquadro del mazzo e nell'editor (nella scelta del mazzo è solo il numero),
  pieno e in rilievo come le cartine del mazzo, con il numero bianco, colorato come una rarità per fasce (`POWER_TIERS`): grigio fino a 15, verde da 16, blu da 26, viola da 36, oro
  da 46. Con 16 punti il mazzo più forte possibile vale 56, quindi le fasce salgono di 10 a partire dalla potenza di
  un mazzo di 8 buone Comuni (16).
  Prima della battaglia, in alto a destra, quella del nemico (calcolata dal suo mazzo).
- L'attaccante sceglie solo tra le statistiche sopra 0 della sua carta (le carte tutte a zero: solo Cancro).
- 10 battaglie in ordine di difficoltà vera (da una simulazione, non dalla potenza del mazzo), ognuna una famiglia vera di sostanze. **1 bustina extra** alla prima vittoria di ognuna;
  l'ultima (il boss del giorno, a turno tra quattro) dà 1 bustina al giorno al massimo. Sono le uniche bustine che non
  dipendono dal fumo: pochi (10 più 1 al giorno) rispetto al timer, per questo vanno bene.
- **La tab Sfida è disattivata (grigia) finché non si hanno 8 carte diverse**, così non ci si entra prima di aver
  aperto le bustine di benvenuto. Toccarla non fa niente e non mostra avvisi: si capisce da sé.
- **Lista delle battaglie** (1/1/2027): striscioni inclinati, ognuno con il numero grande e il simbolo dell'avversario dietro al
  nome. **Un solo colore per tutte**, l'accento (scartato un colore per avversario: troppi), e **l'oro solo per il boss**, spento
  finché è bloccato: chiaro con il testo scuro nel tema chiaro, più scuro con il testo crema in quello scuro. Piena la battaglia che deve ancora dare la bustina, più tenui le vinte, grigie le bloccate. Quella da giocare è
  la più grande, in cima, ed è l'unica che si muove; nel tema scuro è più scura, per far leggere il testo bianco (scartata quella chiara con il testo scuro: somigliava alle vinte). "Sfida un amico" è del colore delle schede, per non confonderla con una
  battaglia, ma ha anche lei il simbolo grande e tagliato dietro. Scartate le barre bianche sottili: vuote e tutte uguali.
- Spiegazioni una volta sola: prima apertura della tab, primo mazzo, tutorial nella prima battaglia (la Griglia: i
  fumetti compaiono finché non la si gioca fino alla fine una volta).
- **Chi aveva vinto la prima battaglia con le regole di prima** (una carta alla volta) trova nella tab Sfida, una volta
  sola, un messaggio che propone di rigiocarla, con il tutorial, per **una bustina in più** ("Gioca" apre la Griglia, "Più
  tardi" chiude e la bustina resta lì; `duel.redo`).
- **Sfida tra due giocatori**: stessa stanza, QR iniziale e mosse toccate su tutti e due i telefoni,
  nessun premio, sbloccata dalla prima vittoria contro il computer. Ha le regole della Mano di 3: ogni carta in mano ha
  una forma (cerchio, triangolo, quadrato) che si dice a voce. Chi difende vede la carta dell'altro solo dopo aver
  scelto forma e statistica, e da lì non può più cambiarle (così non sbircia la mano).
- Una battaglia lasciata a metà (chiusa o ricaricata) non si salva: conta come persa, senza conseguenze.
- **Fine battaglia**: tabellone (carte di tutti e due, barra, turni) e riquadro del premio; senza premio, "Già preso"
  (boss: con "torna domani"; le altre: senza spiegazione). Sconfitta: solo Battaglie e Riprova. I riquadri sono inclinati,
  interi nello schermo, ed entrano scivolando dai lati (1/1/2027; provato e scartato: lasciarne un lato fuori dal bordo).
  Dettagli in [modalita-sfida.md](modalita-sfida.md#fine-partita).
- **La statistica scelta** (1/1/2027): un pannello inclinato del colore delle carte, con il simbolo grande intarsiato e il colore di chi
  l'ha scelta che sfuma dal suo lato; niente strisce di colore che si interrompono. Quelli dell'altro pendono al contrario dei tuoi. Tra
  due telefoni le cinque statistiche da toccare sono pulsanti tutti rossi, senza valore (direbbe la carta).
- **Le carte in battaglia** (`js/ui/flight.js`): sul campo galleggiano sopra un'ombra staccata. Dopo
  il risultato volano nel mazzo di chi vince (o nel piatto) lungo un arco mai identico (si sposta in media del 6%, al massimo del 15%), con la testa della carta nella direzione
  del volo, rimpicciolendo; le carte del piatto ci volano dopo, piccole e
  coperte. Ogni carta che arriva fa pulsare il riquadro e aggiunge 1 al numero. Il numero sul riquadro sono le carte
  nel mazzo (con la Mano di 3: mazzo più mano; la carta nello slot conta finché il turno non è finito).
  **La carta che giochi si sbatte sul tavolo** (2/1/2027), in attacco, in difesa e trascinandola: viene verso di te con il lato in alto
  alzato, poi cade sempre più veloce e quel lato schiaffa per ultimo; sotto si aprono un'onda e un po' di fumo, la carta dell'altro sobbalza,
  il telefono vibra. Anche **l'altro sbatte la sua**, dall'alto, come seduto di fronte a te. **Quando difende la gioca scoperta** (prima entrava coperta e poi si girava: non aveva senso)
  **e il risultato si vede appena la seconda carta è ferma nello slot**, non al colpo. La carta già sul campo sobbalza secondo le due rarità: più è rara, meno si muove; pari rarità, sempre uguale. Il colpo è più forte con la rarità (+10% le neon, +15% la segreta su una Leggendaria; l'onda ha il colore della rarità della carta, chiunque la giochi, lilla per la segreta: rosso e verde sono solo del risultato) e ogni volta un po'
  diverso. Prima scivolava al suo posto rallentando, e non aveva peso. Scartati: l'onda con il bordo di un altro colore (sembrava una seconda carta),
  sfumata come una luce, e il fumo da solo.
  Le carte nuove entrano quando quelle in volo sono arrivate. Con "riduci animazioni" niente voli né galleggiamento.

### Spedizione (prototipo)

Una partita a parte in cui il mazzo si costruisce giocando, ancora **nascosta**: il suo pulsante c'è solo per chi ha un mazzo chiamato "admin" (2/1/2027,
`RUN.gate` in `appsettings.js`). Regole, numeri e cosa resta da decidere in [idea-roguelike.md](idea-roguelike.md).

## Interfaccia

- **Schermata di avvio**: un telo verde con l'icona al centro, il reticolo di esagoni e il nome
  nell'etichetta storta dei titoli; con il tema scuro il verde è notturno. Quando l'app è pronta il telo sale e il suo
  bordo storto diventa la fascia in alto, sfumando dal verde al colore scelto mentre sale. **Non allunga mai l'avvio**: nessuna attesa minima, i tocchi passano già
  mentre esce, e il Tracker si scopre appena è usabile, senza aspettare le carte. I popup (benvenuto, festa, domenica,
  eventi) si aprono dopo. Sparisce sempre, anche con un errore (o dopo 8 s se non parte niente). Scartate: la bustina
  che viene incontro, il reticolo di grafene che si attraversa: belle, ma staccate dalla schermata del telefono.
  - **Android** (`background_color` del manifest): il verde delle bustine, `#17c98a`. Il manifest ha un colore solo, senza
    tema scuro: il bianco lampeggerebbe a chi usa il tema scuro, il verde va bene con tutti e due ed è lo stesso
    della barra in alto. Il primo fotogramma del telo è identico (verde piatto, icona a 128 px), poi si anima.
  - **iPhone**: 11 immagini in `icons/start/` (una per misura di schermo, ogni telefono scarica solo la sua), con lo
    stesso fotogramma: senza, iOS mostra il bianco. Le fa `node tools/start-images.mjs`, da rilanciare se cambia la
    schermata o esce un iPhone di un'altra misura (fino ad allora lì resta il bianco). Una serie sola per chiaro e
    scuro: il tema si sceglie nell'app, e iOS conosce solo quello del telefono. Non vanno in `APP` di `sw.js`.
- **Pulsanti premuti**: un effetto solo, uguale per tutti. Premuto, il pulsante diventa appena più
  piccolo e la sua ombra si accorcia; lasciato, torna su con un rimbalzo leggero. Quelli senza ombra si
  rimpiccioliscono e basta. Niente per quelli disabilitati, bloccati o già scelti, né con "riduci movimento". Carte,
  bustina e tab in basso hanno i loro movimenti.
- **Quattro tab**: Tracker, Bustine (badge teal con le bustine da aprire: non rosso, tenere bustine da parte non è un allarme), Collezione (punto per le carte nuove), Sfida.
- **Pulsanti in basso solo con l'icona** (il nome resta per i lettori di schermo): quello selezionato
  è nel colore d'accento (`--accent2`) con l'interno dell'icona pieno dello stesso colore al 65% (le parti da riempire
  hanno la classe `tf` in `index.html`). Alla pressione ogni icona fa un movimento suo:
  nel Tracker si stringe solo l'anello esterno, nella Collezione le due carte si chiudono a mazzetto e si aprono a
  ventaglio, nella Sfida le spade si aprono e si colpiscono; la bustina si stringe tutta e rimbalza. La barra è alta 58px (`--navh`).
- **Tab disattivate finché sono vuote** (grigie; toccandole non succede niente, senza avvisi, e un link diretto riporta al Tracker):
  la **Collezione** fino alla prima carta, la **Sfida** fino a 8 carte diverse (vedi sopra).
- L'app salta da sola sulla tab Bustine all'apertura **solo se è arrivata una bustina nuova** dall'ultima volta
  che la tab è stata vista (non a ogni apertura: registrare una sigaretta deve restare immediato).
- Ingranaggio delle impostazioni **solo nella tab Tracker**.
- **I pannelli dal basso si chiudono trascinando la maniglia in giù**: il pannello segue il dito e lo sfondo
  sfocato si schiarisce man mano, fino a sparire; lasciato oltre il 30% della sua altezza (o con un gesto veloce)
  si chiude, altrimenti torna su. Solo dalla maniglia (il contenuto scorre), e non nelle impostazioni del primo avvio.
- **Un pannello dal basso o un popup troppo alto per lo schermo sfuma in alto e in basso**, solo se scorre e solo dal lato dove c'è
  altro da vedere: in cima non sfuma sopra, in fondo non sfuma sotto.
- Come in un'app nativa, **tenendo premuto non si seleziona il testo** (né si apre il menu di iOS); nei campi da
  compilare invece sì.
- **Tracker**: riga sottile con il timer; bustina piccola grigia se non ce ne sono, verde se ce ne sono,
  numero sopra solo da 2 in su (teal come il badge della tab). Al tocco del pulsante grande appare "+x min" rosso (senza pill, solo ombra).
  Sotto il pulsante, una riga centrata (si sposta a sinistra solo se non ci sta accanto al pulsante Annulla, che
  resta al suo posto): vuota finché non c'è nessuna sigaretta, poi "Ultima: 5 min fa" (minuti senza zero davanti).
  Per 2,6 s mostra solo i messaggi del tracker: "Registrata alle 14:32" e "Annullata". **Mai la parola
  "sigaretta" nei testi visibili sullo schermo principale**: chi sta smettendo non deve leggerla, e chi è
  vicino nemmeno (privacy). Nessun messaggio per impostazioni salvate, bustine o polvere ricevuti.
- **Bustine**: la pagina non scorre mai, su nessuno schermo. Contatore a destra del timer: 4 quadratini in
  orizzontale sopra "N da aprire" (N conta anche gli extra); se ci sono bustine extra, un piccolo riquadro
  del colore d'accento (rosso quando sono al massimo) con il loro numero a sinistra dei quadratini.
  Senza bustine da aprire, se lo schermo è troppo basso per la bustina grigia (a riposo), questa non viene
  tagliata: resta intera e fluttua davanti alla card del timer, sopra di lei.
  **Il simbolo del gioco è grande e inciso, scuro, su tutte le bustine** (2/1/2027): anche su quelle piccole senza nome (Tracker, battaglie, premi, popup), più marcato, e ancora di più su quelle
  grigie, dove si perdeva. Scartati: il simbolo piccolo e bianco di prima, e quello grande e bianco trasparente.
  **Sulla bustina grande c'è il logo dell'espansione** (2/1/2027), inclinato, sopra il simbolo grande inciso al centro, con la striscia "5 carte" in basso; anche su quella grigia, su "Apri 10" e sulle
  schegge. Le bustine piccole (premi, Tracker) hanno solo il simbolo: il nome non si leggerebbe. Scartati: il nome in alto, quello nella
  striscia al posto di "5 carte", il simbolo spostato in alto, il simbolo inciso chiaro.
  **La bustina esplode, non si strappa**: al tocco si gonfia, trema e si rompe **a partire dal punto toccato**: le crepe
  corrono da lì verso i bordi, con la luce nelle fessure (mai linee disegnate sopra; circa 0,6 s), poi vola in
  schegge lontano da quel punto. Dentro ci sono le carte, **impilate**: si guarda quella in cima, sopra la pila di quelle che
  restano in quella bustina, che cala a ogni carta (aprendone 10 la pila è solo della bustina corrente, e la prossima
  sale dal basso con la sua). Da tastiera o con un lettore di schermo si rompe vicino al centro.
  **Per andare avanti si tocca un punto qualsiasi dello schermo**, non solo la carta (anche tenendo premuto). Nel
  riepilogo contano solo i pulsanti e le carte, che per i primi 0,45 s non rispondono: arrivano dove il dito stava toccando.
  Con la tastiera il focus segue le carte e arriva al pulsante principale del riepilogo; un tasto tenuto giù vale una volta sola.
  Riepilogo dopo l'apertura: 3 carte sopra e 2 sotto centrate. Con una bustina sola le carte arrivano in volo da sinistra, e
  l'ultima vista va da dov'è direttamente al suo posto.
  **Nel riepilogo una carta toccata si ingrandisce** (2/1/2027; con una bustina e con dieci, dove sono troppo piccole per leggerle): si stacca dal suo posto, che resta vuoto, e vola al
  centro mentre il resto si scurisce. Un tocco in un punto qualsiasi la rimanda al suo posto. Da grande si trascina e torna al centro, come in Collezione; non si gira, perché il tocco la chiude.
  Spostare le carte tra i posti: non con dieci bustine (il dito scorre la lista, e ogni riga è una bustina); con una sola sarebbe un gioco in più, da decidere dopo aver provato l'ingrandimento.
  Con **almeno 10 bustine da aprire**, sotto la bustina c'è "Apri 10 bustine" (`OPEN_MANY`): la
  bustina diventa dieci, in file da 3, 4 e 3, che esplodono a catena, sempre più in fretta, e versano le carte in un mucchio al
  centro (circa 1,1 s), poi le 50 carte si girano di fila ("Bustina 2 di 10 · Carta
  3 di 5"). Ogni bustina conta da sola per le garanzie (benvenuto, Leggendaria dopo 100). Il riepilogo ha una riga
  da 5 carte per bustina, con le carte nuove di ciascuna, e scorre; i pulsanti restano sotto. Le righe entrano da sinistra una dopo l'altra, mentre l'ultima carta va via a destra.
  **Tenendo premuto** in un punto qualsiasi dello schermo le carte si girano e passano da sole alla massima velocità (una Leggendaria aspetta
  comunque la sua carica, e poi resta circa 2 s da guardare) fino al riepilogo, che resta lì: serve un altro tocco. Nessun testo lo spiega.
  Il pulsante info (probabilità) in alto **svanisce gradualmente** quando si apre una bustina e ricompare allo stesso
  modo quando si torna alla bustina da aprire (dopo il riepilogo).
  Una **Leggendaria** non si gira subito: al tocco lo schermo si fa buio, la carta si solleva e le scintille vengono
  risucchiate; a tre battiti il retro si rompe in schegge con la luce d'oro nelle fessure (in tutto circa 1,8 s, tocchi ignorati), poi lampo, il retro va in
  frantumi e la carta piomba al suo posto. Dietro restano dei raggi d'oro che girano finché non si passa avanti.
  Le **Epiche e Leggendarie** appena girate hanno un alone che pulsa e lievi scintilline nel colore della rarità
  intorno ai bordi (non sopra la molecola). Con "riduci animazioni" del telefono gli effetti non ci sono.
- **Molecola sulla carta**: struttura vera (coordinate 2D di PubChem) disegnata come **formula di struttura** dei
  libri: linee nel colore della rarità (grigio scurito per le comuni, per leggersi sul bianco), carboni sottintesi,
  altri atomi come lettere colorate (O rosso, N blu, Cl verde) con i loro idrogeni (OH, NH₂, NH: gli atomi veri),
  cariche formali. Gli idrogeni sui carboni sono sottintesi; nelle molecole con al massimo 2 atomi pesanti sono
  tutti disegnati (NH₃, CH₂O, HCN). La molecola è grande quanto il riquadro permette: può essere ruotata (a passi
  di 30°, che lasciano gli anelli diritti) se così diventa più grande di almeno il 10%, e non è mai più piccola di
  prima, salvo il minimo che serve perché le lettere non escano dal bordo. Metalli e isotopi: una casella della
  tavola periodica (piena, il reticolo del riquadro non si vede attraverso) con il simbolo e il numero atomico
  nell'angolo; gli isotopi con la notazione nucleare (²³⁵₉₂U): numero di massa in alto, pieno, numero atomico in
  basso, più tenue, in colonna a sinistra staccata dal simbolo, e niente numero nell'angolo.
  Miscele: cresoli → o-cresolo; diossine → TCDD (il CAS del foglio).
- **Carta, fronte**: niente numero di serie (la collezione si segue dal raccoglitore; il numero resta nella griglia,
  nella sagoma delle carte mancanti e nei testi della creazione). Il riquadro con la molecola parte dall'alto, con il
  simbolo della rarità nel suo angolo in alto a destra (fermo, anche con la parallasse; nella sagoma della carta
  mancante sta nello stesso punto; se si sposta, ricontrollare le molecole che arrivano più vicine all'angolo: Stirene,
  o-Toluidina, Acido cianidrico, Diacetile, Cresoli, Formaldeide) e la formula chimica piccola in quello in basso a destra; il nome (sempre su una riga: si rimpicciolisce
  quanto serve); sotto il nome la **famiglia chimica** (colonna `famiglia` del foglio: 16
  famiglie, es. Aldeidi, IPA, Metalli), nel colore della rarità; in fondo le statistiche.
- **Rarità come materiali**: ogni rarità aggiunge qualcosa alla precedente. Tutte: cornice sfumata (più chiara in
  alto a sinistra) con un filetto chiaro all'interno e gli angoli interni arrotondati quanto quelli esterni (così anche il
  retro verde, che ha la cornice chiara). Comune: grigio ardesia. Non comune: il riquadro della molecola
  prende una leggera tinta. Rara: in più un reticolo di esagoni nel riquadro. Epica: cornice olografica (viola e
  blu). Leggendaria: crema e oro nel tema chiaro, oro scuro nel tema scuro, la molecola su tutta la carta senza
  riquadro, cornice d'oro con rilievo, esagoni che sfumano verso il basso. Il colore della Leggendaria è l'oro arancio di sempre (#e0a92a).
- **Carte alternative, stile neon** (`.v-neon` in `card.css`, scelto in `LOOKS` di `card.js`): un'insegna accesa.
  **Nel tema scuro** carta nera, la molecola e una linea dentro la cornice come tubi quasi bianchi, nella
  luce del colore della rarità (viola o oro); la Leggendaria su un nero blu, non bruno, per staccare dalla sua versione
  normale nel tema scuro. Tutto sta nello stesso posto della carta normale, statistiche comprese.
  **Nel tema chiaro** la stessa insegna di giorno: carta e cornice bianche, molecola e linea come tubi
  nel colore pieno della rarità, con il loro alone. Scartata: tubi bianchi su fondo colorato (si leggeva peggio, soprattutto oro e metalli); confronto in `anteprime/N1-tema-chiaro.png`.
  Appena girata, la molecola **si accende come un tubo** (due lampi, poi fissa). Scartati: Negativo (carta del colore
  pieno, disegno bianco), Cristallo (sfaccettature), Iride (arcobaleno pastello: nel tema chiaro l'Epica si confondeva con la
  normale), Onice (nero e lamina: nel tema scuro la Leggendaria si confondeva con la normale). Immagini e stili pronti da
  rimettere in `anteprime/N1-stili-scartati/` (`anteprime/` non va in git).
- **Carta segreta, stile specchio** (`.v-mirror` in `card.css`): l'unica con questo effetto. Nel tema chiaro è di madreperla, con la molecola indaco; in quello scuro: nel riquadro c'è
  **solo la sua molecola**, bianca e al centro come in ogni carta: il disegno della nicotina, girato. Fondo blu notte, cornice
  iridescente, d'oro arancio solo la stella. Da dietro la molecola partono due onde di luce, una specchio dell'altra.
  Statistiche, nome e formula stanno dove sono su ogni carta.
  - **La scoperta** comincia come una Leggendaria qualsiasi, in oro; dal secondo battito la luce nelle crepe cambia colore
    (`--mirror`, `--mirror2`, `--mirror3`), poi raggi in tre colori che girano nei due versi. Atterrata, mostra il
    disegno della nicotina comune, che in un lampo si gira e diventa il suo.
  - Scartati: Opale (un mosaico di esagoni colorati: chiara, tra le Comuni si perdeva), Luce polarizzata (un nastro di righe
    che ruota: non si capiva), Due metà (metà Leggendaria e metà notte: bella ma pesante, piccola sembrava tagliata). Immagini
    e stili in `anteprime/N2-stili-scartati/`.
  - Niente forma comune accanto alla sua e niente legame a cuneo tra i due anelli: un disegno piatto non dice quale delle
    due forme sia, lo dicono il nome e i testi.
- **Retro delle carte** (`.cover`, `.fl-back`): uguale per tutte, la rarità non si deve capire prima del giro. Cornice chiara
  come quella del fronte, un reticolo di esagoni (il grafene) che sfuma verso il centro e, al centro, solo il simbolo dell'app;
  nella mano dell'avversario al posto del simbolo c'è il gettone con la forma. Scartato: un anello come una molecola
  attorno al simbolo.
- **Bustina**: angoli tondi, senza cornice; i due lembi sono una saldatura a righe chiare sul colore della bustina, solo due toni (15 righe intere, quella di
  mezzo al centro: uguali a sinistra e a destra). Scartati: il bordo tagliato a dentini, la linguetta chiara. È lo stesso disegno in tre posti: `card.css`, `paint.js`
  (l'esplosione) e `art-pk0` in `index.html` (i popup).
- **Parallasse della molecola** (Epica e Leggendaria): la molecola sta su un altro piano rispetto alla carta e,
  quando la carta si inclina o si muove, si sposta in modo diverso. Epica: il riquadro è una **finestra su un fondo**:
  la molecola sta dietro, gli esagoni ancora più dietro (si spostano al contrario, più della molecola, tagliati dal
  bordo della finestra, che fa ombra su tutti e due). Leggendaria: la molecola è **in rilievo** (si sposta nello stesso
  verso, sopra la carta, e può uscire dal suo riquadro) e fa **ombra sulla carta**: l'ombra resta sulla carta e la
  molecola se ne stacca quando la carta si inclina. Solo con il movimento dato col dito o dalle animazioni (carta presa
  e carte di lato nel carosello della collezione, carte che volano nella sfida): niente giroscopio. **Non quando la
  carta si gira** (la molecola scivolava fino al bordo e tornava indietro col rimbalzo: innaturale) **né quando
  fluttua** (2 px, non si vedevano, e la carta si ridisegnava di continuo). Con "riduci animazioni" è spenta (l'ombra
  della Leggendaria resta, ferma).
- **Colori delle rarità**: uno solo per rarità, uguale in tutta l'app (carte, filtri, probabilità, media, effetti).
- **Colore d'accento**: turchese di partenza (`--accent` in `base.css`), per pulsanti, selezioni, tab e badge; il turchese
  non deve somigliare a nessun colore di rarità (per questo la Rara è blu). Gli altri
  10 colori delle impostazioni seguono la stessa regola, e non richiamano il rosso di "cancella". Il verde delle bustine resta il suo.
- **Riquadri inclinati** (1/1/2027): solo per battaglie, mazzi e catalizzatori, in qualunque schermata si trovino. Nient'altro nell'app si
  inclina, così quella forma vuol dire sempre "battaglia". Fa eccezione la scelta del mazzo, dritta perché alta.
- **Pulsanti**: in rilievo, bianchi, con ombra morbida e una luce sottile sul bordo alto (`.btn`). I pulsanti tondi con
  sola icona (impostazioni, probabilità, annulla, frecce del calendario, esci dalla battaglia, "i"
  del dettaglio) sono tutti uguali: `.icon` in `base.css`, stessa ombra e luce di `.btn`, icona nel colore del testo;
  ogni posto sceglie solo la misura. I pulsanti turchesi usano la stessa sfumatura (`--accent-hi`,
  `--accent` al 45%, `--accent2`).
- **Pallini** (bustine da aprire nella tab e nel Tracker, carte nuove, "NUOVA", spunte del mazzo e dei nemici battuti):
  un semplice pallino in tinta unita, senza bordo bianco, sfumatura né ombra, col testo centrato in altezza.
- **Statistiche sulla carta**:
  cinque **quadrati**, sempre tutti e cinque e ognuno al suo posto, così dalla posizione si vede anche che cosa manca.
  Il quadrato si riempie dal basso, un gradino per punto, con il simbolo disegnato **davanti** (scuro
  sul tema chiaro, bianco su quello scuro). Tra un gradino e l'altro c'è un vuoto di circa un pixel da cui si vede il
  grigio del quadrato (lo stesso della parte vuota), non la carta: non una riga disegnata. La parte vuota è liscia, senza gradini, e attaccata
  all'ultimo gradino pieno: lì niente vuoto. A 5 il quadrato si illumina appena. A 0 è spento.
  **La barra è ritagliata attorno al simbolo**: lo stesso vuoto dei gradini gli gira intorno, e anche lì si
  vede il grigio del quadrato. Il bordo è spesso uguale
  in ogni direzione (per questo simbolo e ritaglio sono una sola immagine); gli occhielli troppo piccoli per averne uno dentro (nastro, polmoni, catena) sono ritagliati interi.
  I cinque **colori** (`--lv1`…`--lv5` in `base.css`, gli stessi nella barra della scheda "i") sono giallo, ambra, arancione,
  rosso e cremisi, ben distinti tra loro.
  Scartate: colonne alte, colonne con il numero, esagoni ad alveare (belli, ma in mano il valore si contava male), barrette
  sotto le icone (troppo basse nella mano).
- **Barra di una statistica** (scheda "i", battaglia): la parte piena finisce dritta (tonda solo quando arriva a 5), senza tacca in fondo.
  Sulla carta niente suggerimento al passaggio del mouse (l'app è per il telefono): i valori si leggono nella scheda
  "i" del dettaglio.
- **Carta**: retro con solo descrizione e "dove si trova". Il retro non scorre mai (un'area che scorre si prende il
  dito e la carta girata non si trascinava): il nome va a capo, di preferenza dopo trattini, virgole e parentesi, e
  se il testo non ci sta il carattere si restringe quando la carta si gira (`fitBack`, non sotto i 4,6cqw: circa
  10 px sul telefono più stretto).
  Statistiche e fonti non stanno sul retro: nel dettaglio della carta (collezione) c'è un pulsante tondo **"i"**
  accanto a "Chiudi" che apre dal basso un pannello, alto quanto il contenuto, con le sole statistiche maggiori di 0
  (valore, barra, classificazioni ufficiali spiegate a parole), le note del foglio e i link alle fonti (FDA, IARC, ECHA/CLP, PubChem).
- **Filtri della collezione**: una sola riga di tre pulsanti (`ui/filters.js`): la spunta **Ottenute**, tonda (solo le
  carte che hai; nell'editor del mazzo quelle del mazzo e quelle che ci stanno ancora), **Rarità** ed **Effetti** (le statistiche). Rarità ed Effetti
  aprono sotto di sé un menu, largo quanto il nome più lungo (a destra lo stesso margine che c'è a sinistra dei simboli), con
  simbolo e nome di ogni voce; una voce scelta ha tutta la riga in un riquadro della tinta d'accento con un bordo
  sottile, un rettangolo ad angoli arrotondati e non una pillola (niente cerchio, nome d'accento o spunta); niente voce "Tutte" (senza
  nulla scelto si vede tutto) e niente freccia sul pulsante. Il menu resta aperto mentre scegli più voci di fila, e
  la griglia si aggiorna subito; si chiude toccando di nuovo il pulsante, un altro
  pulsante della riga (che fa anche il suo lavoro: apre il suo menu, o mette e toglie la spunta) o fuori dalla riga
  (quel tocco chiude e basta: non apre una carta né cambia tab). Dentro un menu le voci si sommano (Comune o Rara; Cancro o Cuore), i tre filtri
  si combinano (Ottenute e Rare e con Cancro). Un pulsante attivo ha l'anello d'accento sulla sua tinta (come il mazzo
  scelto) e al posto del nome mostra i simboli scelti (rarità nel loro colore, icone delle statistiche), uno a fianco
  all'altro a 2 px; se non ci stanno si avvicinano, quello di destra sopra quello di sinistra, senza pillole. Gli
  stessi filtri sono nell'editor del mazzo. **Stanno fissi in basso** (2/1/2027), sopra la barra di navigazione (nell'editor sopra i pulsanti), senza niente dietro: le carte passano sotto i pulsanti, e il menu si apre verso l'alto. Così sono vicini al pollice e in alto c'è più posto. Prima erano la prima riga, fissi in alto, con le carte che sfumavano sotto.
  Accanto a ogni voce, a destra, c'è **quante carte** si vedrebbero scegliendola: conta gli altri filtri (la spunta e
  l'altro menu) e non le voci del proprio menu, così con più voci scelte i numeri dicono quanto porta ognuna. Il
  numero è piccolo e spento, senza pillole; una voce con 0 è attenuata ma si può scegliere. Nella collezione contano
  anche le carte mancanti (sono nella griglia), nell'editor del mazzo solo quelle che hai.
- **Dettaglio della carta (collezione)**: è un carosello. Ai lati si vedono i bordi delle carte vicine (più piccole
  e sbiadite); scorrendo a destra o sinistra si passa alla carta successiva o precedente, toccando un bordo la si
  porta al centro. Il carosello contiene **solo le carte dei filtri attivi**, nello stesso ordine della griglia;
  sotto la carta c'è la posizione (es. 3/29). Una carta diventa "vista" quando il carosello si ferma su di lei.
  Carta non trovata nel carosello: sagoma con il numero, bordo e simbolo della rarità nel suo colore ma trasparenti;
  sotto c'è solo "Non ancora trovata" e la posizione. Nella griglia resta lo spazio vuoto con il numero.
  Le copie di una carta non hanno un contatore sulla griglia: si leggono solo sotto la carta aperta ("Ne hai 3").
  Il pulsante "Crea con [polvere N]" sta **sopra** la carta e tiene sempre il suo spazio (invisibile sulle carte
  possedute), così scorrendo la carta non si sposta. La polvere nel pulsante è come altrove: il suo simbolo e il
  numero, viola, in linea con il resto del testo, senza pillola, su un pulsante chiaro sfumato di viola (`.btn.forge` in `base.css`, lo stesso del pulsante "Crea" della schermata di creazione) (niente parola, quindi niente singolare e plurale); senza polvere a sufficienza:
  "Hai [polvere 12], servono [polvere 40]" (per una neon "Neon: hai…", per la segreta "???: hai…", corti per stare su una riga). A parole solo nell'aria-label (`craft.*Label`).
  **Creazione**: premendo Crea la carta coperta della conferma resta e diventa la carta da girare, scendendo al suo
  nuovo posto con un piccolo salto (`deal(..., { from: 'here' })`, `settle()` in `flight.js`).
  **Una carta posseduta si trascina** (`rail.js`): il carosello segue il
  dito **senza ritardo** (per scorrere velocemente le carte), la carta ruota e si inclina in 3D come tenuta dal punto
  dove la si è presa e si solleva dalla sua ombra, con un piccolo ritardo (l'ombra la segue sotto); trascinata **può uscire dal pannello**, sopra il suo bordo e lo
  sfondo (non se il pannello scorre, perché salterebbe in cima); lasciata, passa alla carta dopo se spostata abbastanza o in fretta, altrimenti torna. Una
  carta alla volta. Ferma, la carta posseduta sta sollevata sopra la sua ombra, senza ondeggiare; quando
  si gira per mostrare il retro **l'ombra si gira con lei** (si stringe fino a una striscia a metà giro e torna); le
  carte non trovate scorrono senza effetti. Mentre una carta si gira, un altro tocco su di lei non fa nulla.
- **Bustina da aprire** (tab Bustine): ondeggia sopra la sua ombra; premuta e trascinata **non si apre**, segue
  il dito inclinandosi secondo dove la si è presa (`drag.js`) e lasciata torna al suo posto con un piccolo rimbalzo.
  Un tocco la apre.
- **Carta da girare** (bustine e creazione con la polvere): ondeggia sopra la sua ombra come le carte in battaglia
  e fa un piccolo salto mentre si gira. **Aprendo una bustina** si alza dalla pila delle carte che restano e,
  toccata dopo averla vista, viene presa e **va via a destra** (passa sopra la carta dopo, che si alza sotto di lei);
  l'ultima vola al suo posto nel riepilogo (aprendone 10 va via a destra anche lei). **Nella creazione** sale dal basso, come se uscisse dalla bustina. In tutti i giri di carta (collezione, bustine,
  creazione, la carta dell'altro in battaglia) **l'ombra si gira con la carta** (`turnShade` in `flight.js`).
- **Creare una carta con la polvere** apre una schermata intera, come l'apertura di una bustina: prima la carta
  coperta con quanta polvere hai, quanto costa e quanto ti resta, e i pulsanti Annulla / Crea; dopo "Crea" la carta
  si gira al tocco con gli stessi effetti delle bustine (carica della Leggendaria, alone e scintille di Epiche e
  Leggendarie), poi un tocco chiude. Nella griglia nessun segno sulle carte che si possono creare.
- **Impostazioni**: "Elimina tutti i dati" apre una conferma con un interruttore da attivare prima che il
  pulsante funzioni; cancella tutto e riporta al primo avvio. Nella riga del titolo "Dati", a destra, piccolo e grigio, il numero di versione
  (quello della cache del service worker, `CACHE` in `sw.js`; se la cache non c'è, come in locale su http, si legge da `sw.js`): serve per le segnalazioni di bug.
