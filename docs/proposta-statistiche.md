# Proposta: nuova regola per statistiche e rarità

**Stato:** confermata (31/12/2026), con le fonti mancanti trovate lo stesso giorno (parti 3 e 4). Niente è ancora nell'app o nei dati. Va fatta prima di rifare i mazzi degli avversari
(R6 in [da-fare.md](da-fare.md)) ed esce con loro, prima dell'azzeramento (R5).

Ordine delle statistiche in tutte le tabelle: Cancro · Polmoni · Cuore · Riproduzione · Dipendenza.

## 1. Statistiche: una scala uguale per tutti i set

5 vuol dire "tra le peggiori conosciute", in qualsiasi set. Più carte possono avere 5.

Oggi ogni 5 (tranne la Dipendenza della Nicotina) dipende dal +1 della "lista ridotta" FDA, che dice cosa i produttori devono
misurare nel fumo, non quanto una sostanza è dannosa. Al suo posto entra un **+1 di gravità** dalle tabelle ufficiali della California (OEHHA).

| Statistica | Regola nuova | Cosa cambia |
|---|---|---|
| Cancro | IARC 2B 1, 2A 2, 1 3; +1 CLP Carc 1A/1B; **+1 se la potenza è almeno 1**; minimo 1 | la potenza al posto della lista ridotta |
| Polmoni | FDA 2; + tossicità per inalazione CLP (0-2); **+1 se per OEHHA colpisce le vie respiratorie** | OEHHA al posto della lista ridotta |
| Cuore | FDA 2; **+1 se per OEHHA colpisce cuore e vasi** | idem |
| Riproduzione | FDA 2; + CLP Repr (1A +2, 1B +1); **+1 se per OEHHA colpisce riproduzione o sviluppo** | idem |
| Dipendenza | FDA 2; Nicotina fissa a 5 | senza lista ridotta |

- **Potenza** = quanto aumenta il rischio di tumore per dose (mg per kg al giorno)⁻¹. Dove la tabella OEHHA non ha la sostanza si ricava dal limite Prop 65: 0,7 diviso i µg al giorno.
- Le stime di oggi restano: cuore di Monossido di carbonio e Nicotina, polmoni di Diacetile e Berillio. L'Ammoniaca perde la Dipendenza (da 1 a 0): le fonti la smentiscono, vedi parte 3.

## 2. Rarità: quanto vale la carta nel suo set

1. La **forza di una statistica** è il valore × la quota di carte del set che quel valore batte. Così una statistica rara nel set vale di più.
2. Il punteggio della carta è la **radice della somma delle forze al quadrato**: le statistiche forti pesano di più, perché in battaglia una carta vince soprattutto con la migliore.

Senza il secondo passo (somma semplice delle forze) l'Ossido di etilene stava sopra l'Acroleina, che però vince di più.

Quote del set 1 con le statistiche nuove:

| Valore | Cancro | Polmoni | Cuore | Riproduzione | Dipendenza |
|---|---|---|---|---|---|
| 1 | 26% | 62% | 87% | 82% | 95% |
| 2 | 46% | 62% | 87% | 86% | 96% |
| 3 | 67% | 79% | 95% | 91% | 99% |
| 4 | 76% | 91% | 99% | 97% | 99% |
| 5 | 93% | 97% | 100% | 100% | 99% |

- Un 3 in Cancro vale 3 × 67% = 2,0; un 3 in Dipendenza 3 × 99% = 3,0. In un set di droghe dove un 3 in Dipendenza batte solo il 40% delle carte, varrebbe 1,2: la regola si adatta da sola.
- **Controllo:** oltre 300.000 partite per carta in tre situazioni: mazzi casuali, mazzi da 20 punti (con i costi della bozza precedente), avversario che gioca il valore più alto. Tra le 48 carte più forti questa classifica segue le vittorie meglio della somma dei punti in tutte e tre (0,89 / 0,78 / 0,70 contro 0,83 / 0,62 / 0,37). Su tutte le 111 il vantaggio è piccolo.
- Le Leggendarie sono le prime 8. Tra l'8ª (Acroleina, 5,25) e la 9ª (Berillio, 5,21) la differenza è minima: il numero 8 è una scelta di gioco. Gli altri confini non separano mai carte pari. Vanno scelti di nuovo per ogni set.

| | Punteggio | Oggi | Nuovo |
|---|---|---|---|
| Comune | meno di 1 | 29 | 32 |
| Non comune | da 1 | 29 | 31 |
| Rara | da 2,1 | 28 | 25 |
| Epica | da 3,8 | 20 | 15 |
| Leggendaria | le prime 8 | 5 | 8 |

### Leggendarie

| Carta | Oggi | Nuove | Punteggio | Vittorie | Rarità oggi |
|---|---|---|---|---|---|
| Cadmio | 4 · 4 · 0 · 2 · 0 | **5 · 5 · 0 · 2 · 0** | 6,94 | 67% | Leggendaria |
| Arsenico | 4 · 0 · 2 · 2 · 0 | **5 · 0 · 3 · 3 · 0** | 6,10 | 65% | Epica |
| Nicotina | 0 · 0 · 3 · 3 · 5 | **0 · 0 · 3 · 2 · 5** | 5,98 | 63% | Leggendaria |
| Acrilonitrile | 5 · 4 · 0 · 0 · 0 | **5 · 4 · 0 · 0 · 0** | 5,90 | 61% | Epica |
| Formaldeide | 5 · 5 · 0 · 0 · 0 | **4 · 5 · 0 · 0 · 0** | 5,73 | 63% | Epica |
| Monossido di carbonio | 0 · 0 · 4 · 5 · 0 | **0 · 0 · 4 · 4 · 0** | 5,56 | 68% | Epica |
| Cromo | 4 · 2 · 0 · 2 · 0 | **5 · 3 · 0 · 2 · 0** | 5,49 | 61% | Epica |
| Acroleina | 3 · 5 · 3 · 0 · 0 | **2 · 5 · 2 · 0 · 0** | 5,25 | 63% | Leggendaria |

### Epiche

| Carta | Oggi | Nuove | Punteggio | Vittorie | Rarità oggi |
|---|---|---|---|---|---|
| Berillio | 4 · 3 · 0 · 0 · 0 | **5 · 3 · 0 · 0 · 0** | 5,21 | 59% | Epica |
| Ossido di etilene | 4 · 3 · 0 · 3 · 0 | **4 · 3 · 0 · 3 · 0** | 4,72 | 58% | Epica |
| Benzo[a]pirene | 5 · 0 · 0 · 1 · 0 | **5 · 0 · 0 · 1 · 0** | 4,71 | 58% | Epica |
| 4-Amminobifenile | 5 · 0 · 0 · 0 · 0 | **5 · 0 · 0 · 0 · 0** | 4,64 | 57% | Rara |
| 2-Naftilammina | 5 · 0 · 0 · 0 · 0 | **5 · 0 · 0 · 0 · 0** | 4,64 | 57% | Rara |
| Acido cianidrico | 0 · 4 · 2 · 0 · 0 | **0 · 4 · 3 · 0 · 0** | 4,63 | 61% | Epica |
| Benzene | 5 · 0 · 3 · 3 · 0 | **4 · 0 · 2 · 3 · 0** | 4,43 | 57% | Leggendaria |
| Piombo | 2 · 0 · 2 · 4 · 0 | **2 · 0 · 2 · 4 · 0** | 4,36 | 62% | Epica |
| 1,3-Butadiene | 5 · 3 · 0 · 3 · 0 | **4 · 2 · 0 · 3 · 0** | 4,26 | 57% | Leggendaria |
| Uranio-235 | 3 · 4 · 0 · 0 · 0 | **3 · 4 · 0 · 0 · 0** | 4,15 | 55% | Epica |
| Uranio-238 | 3 · 4 · 0 · 0 · 0 | **3 · 4 · 0 · 0 · 0** | 4,15 | 55% | Epica |
| Diossine | 3 · 0 · 0 · 2 · 0 | **4 · 0 · 0 · 3 · 0** | 4,08 | 56% | Rara |
| Mercurio | 1 · 0 · 0 · 3 · 0 | **1 · 0 · 0 · 4 · 0** | 3,90 | 60% | Rara |
| Idrazina | 3 · 3 · 0 · 0 · 0 | **4 · 3 · 0 · 0 · 0** | 3,85 | 50% | Epica |
| Nichel | 4 · 2 · 0 · 0 · 0 | **4 · 3 · 0 · 0 · 0** | 3,85 | 50% | Epica |

### Le 36 carte che cambiano rarità

| Carta | Da | A |
|---|---|---|
| Arsenico | Epica | Leggendaria |
| Acrilonitrile | Epica | Leggendaria |
| Formaldeide | Epica | Leggendaria |
| Monossido di carbonio | Epica | Leggendaria |
| Cromo | Epica | Leggendaria |
| 4-Amminobifenile | Rara | Epica |
| 2-Naftilammina | Rara | Epica |
| Diossine | Rara | Epica |
| Mercurio | Rara | Epica |
| Dibenz[a,h]antracene | Non comune | Rara |
| Dibenzo[a,l]pirene | Non comune | Rara |
| NDMA | Non comune | Rara |
| NDELA | Comune | Non comune |
| NDEA | Comune | Non comune |
| NMOR | Comune | Non comune |
| Benzene | Leggendaria | Epica |
| 1,3-Butadiene | Leggendaria | Epica |
| Ossido di propilene | Epica | Rara |
| Fenolo | Epica | Rara |
| Nitrobenzene | Epica | Rara |
| Cobalto | Epica | Rara |
| Acetaldeide | Epica | Rara |
| Toluene | Epica | Rara |
| Benz[a]antracene | Rara | Non comune |
| Benzo[b]fluorantene | Rara | Non comune |
| Benzo[k]fluorantene | Rara | Non comune |
| Crisene | Rara | Non comune |
| Butirraldeide | Rara | Non comune |
| Cresoli | Rara | Non comune |
| Stirene | Rara | Non comune |
| Catecolo | Non comune | Comune |
| Ciclopenta[cd]pirene | Non comune | Comune |
| Furano | Non comune | Comune |
| Isoprene | Rara | Comune |
| 2-Nitropropano | Non comune | Comune |
| Crotonaldeide | Non comune | Comune |

### Le 46 carte che cambiano statistiche

| Carta | Oggi | Nuove | Potenza |
|---|---|---|---|
| Cadmio | 4 · 4 · 0 · 2 · 0 | 5 · 5 · 0 · 2 · 0 | 15 |
| Arsenico | 4 · 0 · 2 · 2 · 0 | 5 · 0 · 3 · 3 · 0 | 12 |
| Nicotina | 0 · 0 · 3 · 3 · 5 | 0 · 0 · 3 · 2 · 5 |  |
| Formaldeide | 5 · 5 · 0 · 0 · 0 | 4 · 5 · 0 · 0 · 0 | 0,021 |
| Monossido di carbonio | 0 · 0 · 4 · 5 · 0 | 0 · 0 · 4 · 4 · 0 |  |
| Cromo | 4 · 2 · 0 · 2 · 0 | 5 · 3 · 0 · 2 · 0 | 510 |
| Acroleina | 3 · 5 · 3 · 0 · 0 | 2 · 5 · 2 · 0 · 0 |  |
| Berillio | 4 · 3 · 0 · 0 · 0 | 5 · 3 · 0 · 0 · 0 | 8,4 |
| Acido cianidrico | 0 · 4 · 2 · 0 · 0 | 0 · 4 · 3 · 0 · 0 |  |
| Benzene | 5 · 0 · 3 · 3 · 0 | 4 · 0 · 2 · 3 · 0 | 0,1 |
| 1,3-Butadiene | 5 · 3 · 0 · 3 · 0 | 4 · 2 · 0 · 3 · 0 | 0,6 |
| Diossine | 3 · 0 · 0 · 2 · 0 | 4 · 0 · 0 · 3 · 0 | 130000 |
| Mercurio | 1 · 0 · 0 · 3 · 0 | 1 · 0 · 0 · 4 · 0 |  |
| Idrazina | 3 · 3 · 0 · 0 · 0 | 4 · 3 · 0 · 0 · 0 | 17 |
| Nichel | 4 · 2 · 0 · 0 · 0 | 4 · 3 · 0 · 0 · 0 | 0,91 |
| Ossido di propilene | 2 · 3 · 0 · 0 · 0 | 2 · 4 · 0 · 0 · 0 | 0,013 |
| Fenolo | 0 · 3 · 2 · 0 · 0 | 0 · 3 · 3 · 0 · 0 |  |
| Glicole etilenico | 0 · 2 · 0 · 2 · 0 | 0 · 3 · 0 · 3 · 0 |  |
| Cobalto | 3 · 0 · 2 · 1 · 0 | 4 · 0 · 2 · 1 · 0 | 27 |
| Uretano | 3 · 0 · 0 · 2 · 0 | 4 · 0 · 0 · 2 · 0 | 1 |
| Acetaldeide | 3 · 3 · 0 · 0 · 3 | 2 · 3 · 0 · 0 · 2 | 0,01 |
| Acrilammide | 3 · 0 · 0 · 1 · 0 | 4 · 0 · 0 · 1 · 0 | 4,5 |
| Glicidolo | 3 · 0 · 0 · 1 · 0 | 4 · 0 · 0 · 1 · 0 | 1,3 |
| Aflatossina B1 | 3 · 0 · 0 · 0 · 0 | 4 · 0 · 0 · 0 · 0 | circa 12 |
| Dibenz[a,h]antracene | 3 · 0 · 0 · 0 · 0 | 4 · 0 · 0 · 0 · 0 | 4,1 |
| Dibenzo[a,l]pirene | 3 · 0 · 0 · 0 · 0 | 4 · 0 · 0 · 0 · 0 | 39 |
| NDMA | 3 · 0 · 0 · 0 · 0 | 4 · 0 · 0 · 0 · 0 | 16 |
| Naftalene | 1 · 2 · 0 · 0 · 0 | 1 · 3 · 0 · 0 · 0 | 0,12 |
| Acetato di vinile | 1 · 2 · 0 · 0 · 0 | 1 · 3 · 0 · 0 · 0 |  |
| Toluene | 0 · 3 · 0 · 3 · 0 | 0 · 2 · 0 · 2 · 0 |  |
| Dibenzo[a,h]pirene | 2 · 0 · 0 · 0 · 0 | 3 · 0 · 0 · 0 · 0 | 39 |
| Dibenzo[a,i]pirene | 2 · 0 · 0 · 0 · 0 | 3 · 0 · 0 · 0 · 0 | 39 |
| IQ | 2 · 0 · 0 · 0 · 0 | 3 · 0 · 0 · 0 · 0 | 1,4 |
| NDELA | 2 · 0 · 0 · 0 · 0 | 3 · 0 · 0 · 0 · 0 | 2,3 |
| NDEA | 2 · 0 · 0 · 0 · 0 | 3 · 0 · 0 · 0 · 0 | 36 |
| NMOR | 2 · 0 · 0 · 0 · 0 | 3 · 0 · 0 · 0 · 0 | 6,7 |
| Glu-P-1 | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 7 |
| Glu-P-2 | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 1,4 |
| Isoprene | 3 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 0,019 |
| 5-Metilcrisene | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 3,9 |
| NMEA | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 22 |
| NPIP | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 9,4 |
| NPYR | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 2,1 |
| Trp-P-1 | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 23 |
| Trp-P-2 | 1 · 0 · 0 · 0 · 0 | 2 · 0 · 0 · 0 · 0 | 3,5 |
| Crotonaldeide | 2 · 0 · 0 · 0 · 0 | 1 · 0 · 0 · 0 · 0 |  |

## 3. Valori messi a mano: la scienza si vede sempre (deciso il 31/12)

Oggi la scheda "i" della Nicotina dice solo "Valore fissato, a mano, oltre le regole": sparisce anche il fatto che la FDA la classifica.
Per ogni valore che non viene dalle regole la scheda deve mostrare:

1. **cosa dicono le fonti ufficiali**, sempre, anche "la FDA non lo classifica";
2. **che valore darebbe la regola**;
3. **perché il nostro è diverso**, con una fonte che si può aprire. Se il motivo è il gioco, va detto.

| Carta | Statistica | Regola | Nostro | Fonti ufficiali | Perché |
|---|---|---|---|---|---|
| Nicotina | Dipendenza | 2 | 5 | FDA: crea dipendenza | Il Surgeon General (1988): è la sostanza del tabacco che crea dipendenza, con processi simili a quelli di altre droghe. Diventa dipendente circa un terzo di chi fuma |
| Nicotina | Cuore | 0 | 3, stima | la FDA non la classifica per il cuore | il NIDA (istituto USA sulle dipendenze): fa rilasciare adrenalina, che aumenta pressione e battito. Per il NIOSH il cuore è uno dei suoi organi bersaglio |
| Monossido di carbonio | Cuore | 0 | 4, stima | FDA: no; OEHHA: colpisce cuore e vasi | toglie ossigeno al sangue |
| Berillio | Polmoni | 0 | 3, stima | FDA: no; OEHHA: colpisce le vie respiratorie | causa la berilliosi |
| Diacetile | Polmoni | 2 | 4, stima | FDA: tossico per le vie respiratorie | NIOSH: bronchiolite obliterante, grave e irreversibile |
| Ammoniaca | Dipendenza | 0 | **0** (oggi 1, stima) | la FDA non la classifica per la dipendenza | si segue la regola. Per la Commissione europea (SCENIHR, 2010) gli esperimenti non mostrano più nicotina nel sangue con il tabacco trattato con ammoniaca |

- Nel foglio servono due colonne nuove, motivo e fonte, tradotte in inglese e spagnolo. `tools/build-cards.mjs` oggi sostituisce le ragioni ufficiali con "stima" o "valore fissato": deve tenerle, e fermarsi se un valore a mano non ha motivo e fonte.
- Il testo si mostra in `js/ui/cardinfo.js`.

## 4. Da decidere o verificare

- **Aflatossina B1:** ✅ fonte trovata, il 4 è confermato. Non è nelle tabelle OEHHA, ma l'OMS/FAO (JECFA, 2016) stima 0,017 tumori l'anno ogni 100.000 persone per 1 ng/kg al giorno, in chi non ha l'epatite B. Su 70 anni sono circa 12 (mg/kg al giorno)⁻¹, ben sopra 1; con l'epatite B è circa 16 volte di più. La conversione su 70 anni è un conto nostro, va detto nella scheda.
- **Ammoniaca:** con la Dipendenza a 0 cambiano di poco le quote del set: ricalcolare punteggi e rarità, e controllare che i confini restino quelli.
- **Valori da ricontrollare uno per uno** sulle fonti prima di scriverli nel foglio: sono letti da PDF con uno script.
- **Set futuri:** FDA e OEHHA non coprono droghe e molte tossine. Servono fonti equivalenti per categoria e gravità, e una sola scala della Dipendenza per tutte le sostanze.
- **Mazzi con set diversi:** la rarità vale nel set, ma in battaglia i set si mischiano. Una droga Comune con Dipendenza alta costerebbe 1 punto (R6) e batterebbe quasi tutto il set 1. Quando arriva il set 2, il **costo** nel mazzo va calcolato su tutte le carte in gioco, non dalla rarità.
- **Album:** con queste quote e la Leggendaria all'1,5% di R1 (deciso il 31/12: resta così) servono circa 305 bustine, 345 con i catalizzatori, invece di 270 e 300 con le quote attuali.

## Fonti

- [OMS/FAO, JECFA, rapporto 1002 (2016)](https://inchem.org/documents/jecfa/jecmono/v1002je01.pdf): potenza dell'aflatossina.
- [NIDA, Tobacco, Nicotine, and E-Cigarettes](https://nida.nih.gov/sites/default/files/1344-tobacco-nicotine-and-e-cigarettes_1.pdf) e [NIOSH, scheda della nicotina](https://www.cdc.gov/niosh/npg/npgd0446.html): effetti della nicotina sul cuore.
- [Commissione europea, additivi del tabacco](https://ec.europa.eu/health/scientific_committees/opinions_layman/tobacco/en/l-2/5.htm): ammoniaca e nicotina.
- [Surgeon General USA, 1988, Nicotine Addiction](https://profiles.nlm.nih.gov/101584932X423).
- [Anthony e altri, 1994](https://hcp.hms.harvard.edu/publication/comparative-epidemiology-dependence-tobacco-alcohol-controlled-substances-and-inhalants): quanti diventano dipendenti.
- [NIOSH 2016-111](https://cdc.gov/niosh/publications/numbered/2016-111.html): diacetile.
- [OEHHA/ARB, valori di rischio, 25/9/2025](https://ww2.arb.ca.gov/sites/default/files/classic/toxics/healthval/contable09252025.pdf): potenza dei cancerogeni.
- [OEHHA/ARB, livelli di esposizione e organi bersaglio, 18/7/2025](https://ww2.arb.ca.gov/sites/default/files/classic/toxics/healthval/totables07182025.pdf).
- [California, 27 CCR 25705](https://www.law.cornell.edu/regulations/california/27-CCR-25705): limiti Prop 65.
