# **EchoesWarrior**

## *REGOLAMENTO COMPLETO DI GIOCO*

Versione integrata 1.3  \|  Regolamento base v1.2 \+ specifiche degli effetti e interazioni concordate

23 ottobre 2026  •  Documento di riferimento per progettazione, catalogo e simulatore

Stato: regole base e comportamenti degli effetti consolidati; valori di costo e alcune casistiche tecniche restano sperimentali o da chiarire.

# **Indice dei contenuti**

1\. Obiettivo e modalità

2\. Statistiche, Scuole ed Echi

3\. Costruzione del mazzo

4\. Preparazione, round e combattimento

5\. Danni, protezione e distruzione

6\. Fine della partita e precedenze

7\. Modalità con effetti: fasi di risoluzione

8\. Catalogo dei 20 effetti

9\. Interazioni e casi di test

10\. Bilanciamento provvisorio

11\. Questioni tecniche ancora aperte

# **1\. Obiettivo e modalità**

EchoesWarrior è un gioco di carte collezionabili digitale per due giocatori, chiamati Risonanti. Ognuno inizia con 10 punti vita (PV). L’obiettivo è ridurre l’avversario a 0 PV, oppure costringerlo a pescare una carta necessaria da un mazzo esaurito. È previsto un limite di 100 round.

Il combattimento è automatico: non vi sono scelte tattiche o attivazioni manuali durante lo scontro. L’ordine iniziale dei mazzi è mescolato casualmente dal server. Le regole fondamentali costituiscono la modalità base; il catalogo delle abilità è la specifica della modalità con effetti, da implementare separatamente laddove richiesto dal progetto didattico.

# **2\. Statistiche, Scuole ed Echi**

| Campo | Valori / significato |
| :---- | :---- |
| **ATK** | Intero da 1 a 10 come statistica stampata: danno dell’attacco. |
| **DEF** | Intero da 1 a 8 come statistica stampata: resistenza agli attacchi. |
| **Costo** | Intero da 1 a 10: vincolo di costruzione, non risorsa spesa in partita. |
| **Scuola** | Guerrieri, Maghi oppure Furfanti. |
| **Eco** | Dominio, Sapienza, Oblio oppure Inganno. |

**Vantaggi e debolezze degli Echi:** Il sistema dei vantaggi segue il ciclo Dominio \> Sapienza \> Oblio \> Inganno \> Dominio. Quando una carta attacca una carta dell’Eco contro cui è forte, il suo ATK effettivo aumenta di \+1 per quello scontro.

Sono inoltre presenti due relazioni di debolezza reciproca: **Dominio ↔ Oblio** e **Sapienza ↔ Inganno**. In questi confronti, entrambe le carte ottengono \+1 ATK, indipendentemente da quale delle due attacchi.

Gli scontri tra carte appartenenti allo stesso Eco non applicano modificatori. I bonus vengono calcolati separatamente per ciascun attacco e si applicano anche quando gli attacchi avvengono simultaneamente.

# **3\. Costruzione del mazzo**

* Ogni mazzo contiene esattamente 30 carte.  
* Somma dei costi ≤ 98; ogni costo individuale è compreso tra 1 e 10\.  
* Il giocatore sceglie esattamente due Echi differenti; ogni carta del mazzo appartiene a uno dei due Echi scelti.  
* Devono essere scelti per forza una carte per Eco selezionati: non si possono usare esclusivamente carte di uno solo dei due Echi selezionati.   
* Sono ammesse carte di qualsiasi Scuola fra Guerrieri, Maghi e Furfanti, rispettando gli Echi scelti.  
* Massimo 3 copie per identificativo univoco di carta, oppure meno se la carta impone un limite inferiore; mai più di 3\.

# **4\. Preparazione, round e combattimento**

# **4.1 Avvio**

Il sistema valida entrambi i mazzi; il server li mescola indipendentemente; ogni giocatore pesca la prima carta e la colloca in campo. Le due carte entrano contemporaneamente. Ogni giocatore ha un solo combattente attivo.

# **4.2 Regole fondamentali del round**

1. Si determinano gli ATK effettivi delle due carte, inclusi gli eventuali bonus di Eco e gli effetti applicabili.  
2. Le carte attaccano contemporaneamente: la distruzione di una carta non annulla l’attacco dell’altra.  
3. Si calcolano danni, DEF residua, eventuale distruzione e danno eccedente ai giocatori, con la regola speciale della doppia distruzione.  
4. Si verificano prima le condizioni di sconfitta per PV a zero.  
5. Se la partita prosegue, le carte distrutte vanno negli scarti e vengono sostituite tramite pesca; l’impossibilità di pescare una sostituta determina l’esaurimento.  
6. Si applicano le verifiche del limite di round, rispettando le precedenze della sezione 6; altrimenti comincia il round seguente.

spareggio?

Non si pesca automaticamente a ogni round: la pesca ordinaria avviene esclusivamente all’inizio e quando occorre sostituire una carta distrutta. Una carta superstite continua a combattere conservando la DEF residua.

# **5\. Danni, Protezione e distruzione**

# **5.1 Danni di attacco e overflow**

L’attacco riduce la DEF residua del difensore. Se il danno netto è inferiore alla DEF, la carta sopravvive e conserva la nuova DEF; se è uguale, viene distrutta senza overflow; se è maggiore, viene distrutta e la differenza può colpire i PV del proprietario.

REGOLA PRIORITARIA: se entrambe le carte vengono distrutte nello stesso round, nessuno dei due giocatori riceve danni eccedenti, anche se entrambi gli attacchi superano la DEF avversaria. L’esito simultaneo considera anche il danno di Riflesso, ove presente.

Esempio: A ha ATK 5 e DEF residua 2; B ha ATK 3 e DEF residua 6\. A viene distrutta, B resta a DEF 1: il giocatore A subisce 1 PV perché B sopravvive.

# **5.2 Valori difensivi separati**

| Valore | Definizione |
| :---- | :---- |
| **DEF stampata** | Statistica originale riportata sulla carta. |
| **DEF massima effettiva** | DEF stampata più bonus permanenti, ad esempio Disciplina. |
| **DEF residua** | DEF effettivamente ancora disponibile dopo danni e variazioni. Non si ripristina automaticamente. |
| **Protezione** | Riserva distinta dalla DEF; assorbe danni applicabili prima che essi incidano sulla DEF e prima dell’overflow. |

Gli attacchi passano attraverso Protezione e poi DEF. Protezione non aumenta la DEF massima effettiva. Esempio: attacco 7 contro Protezione 2 e DEF residua 3 \-\> 2 danni eccedenti al giocatore se la carta attaccante sopravvive.

Maledizione riduce direttamente la DEF residua ignorando Protezione; non può scendere sotto 1\. Il danno speciale di Riflesso è assorbito da Protezione prima che dalla DEF, ma non infligge overflow al giocatore.

# **5.3 Scarti**

Ogni giocatore ha una pila degli scarti separata dal mazzo di pesca. Le carte distrutte sono aggiunte agli scarti; non possono essere ripescate o riportate in campo. Alcune abilità spostano direttamente carte dalla cima del mazzo agli scarti: tali carte non sono considerate carte sconfitte in campo per gli effetti di Scuola.

# **6\. Fine della partita e precedenze**

| Priorità | Controllo e risultato |
| :---- | :---- |
| **1** | Dopo i danni di combattimento: se un giocatore ha 0 PV, perde; se entrambi raggiungono 0 PV simultaneamente, pareggio. Questo controllo precede Sacrificio e la sostituzione. |
| **2** | Se la partita prosegue: si gestiscono distruzione, eventuali effetti conseguenti e sostituzioni obbligatorie. |
| **3** | Se uno deve pescare una sostituta e il mazzo è vuoto, perde; se entrambi non possono pescare la sostituta, pareggio. |
| **4** | Al completamento del 100° round, solo se la partita non è già terminata: prevalgono PV residui, poi numero di carte nel mazzo di pesca, poi pareggio. |

Scartare la prima carta di un mazzo vuoto per Sabotaggio, Drenaggio o Condanna non fa perdere: semplicemente non si scarta nulla. Si perde per mazzo vuoto soltanto quando si deve pescare una carta necessaria (iniziale o sostituta). Un giocatore vivo vince contro chi ha raggiunto 0 PV anche se a sua volta non potrebbe effettuare una successiva pesca.

# **7\. Modalità con effetti: risoluzione per fasi**

Le carte e gli effetti sono automatici; ai fini del catalogo, la configurazione iniziale ipotizza un solo effetto speciale per carta, salvo diversa specifica futura. Le fasi seguenti sistematizzano le decisioni sulle interazioni e servono come riferimento implementativo.

7. Ingresso contemporaneo: quando devono essere schierate nuove carte, sono rese presenti insieme. Gli effetti di ingresso si valutano su una fotografia comune dello stato anteriore alla loro applicazione; nessun giocatore ha priorità per convenzione.  
8. Effetti di ingresso: Sabotaggio, Maledizione, Memoria, Disciplina e Preparazione Arcana; si computano con condizioni riferite allo stato pertinente. Memoria legge il numero di scarti precedenti alle abilità di ingresso simultanee.  
9. All’inizio del round: applicare progressioni dal secondo round in campo (Assalto, Berserker), quindi valutare i bonus condizionati come Duellante e Opportunista dopo gli effetti di ingresso. Analisi si riferisce alla carta avversaria incontrata.  
10. Combattimento simultaneo: calcolare ATK, vantaggi di Eco, Perforante, Resistenza, Protezione, danni ordinari e reazioni di Riflesso; determinare la distruzione finale delle due carte prima di attribuire overflow.  
11. Controllo PV: la sconfitta a 0 PV ha precedenza su guarigioni dovute alla distruzione (Sacrificio).  
12. Effetti di fine combattimento / morte: Furia ottiene il bonus soltanto se ha subito danni ed è sopravvissuta, spendibile dal round successivo. Sacrificio e Condanna si attivano per qualsiasi causa di distruzione, se la partita continua e secondo le precedenze.  
13. Effetti di fine round: Guarigione recupera 1 PV se la carta resta in campo; le Protezioni temporanee di Guardiano non utilizzate decadono al termine del suo primo round.  
14. Sostituzione e fine: si scartano definitivamente le carte distrutte, si pescano eventuali sostitute, si verificano esaurimento e limite massimo di round come da ordine concordato.

Nota implementativa: alcune transizioni fra fine round e ingresso delle sostitute richiedono una sequenza esplicita unica nel simulatore. Le precedenze esplicitamente concordate (PV prima di Sacrificio, nessun overflow in doppia distruzione, fotografie simultanee) non devono essere alterate.

# **8\. Catalogo completo dei 20 effetti**

## **Offensivi**

**Assalto**  Dal secondo round in campo, all’inizio di ogni round ottiene \+1 ATK, cumulabile fino a \+3 ATK. Bonus persistente finché resta in campo.  *\[Indice provvisorio: \+2,0\]*

**Furia**  Dopo uno scontro in cui riceve danni da attacco alla DEF e sopravvive, ottiene \+1 ATK; massimo \+2. Il bonus è utilizzabile dal round successivo.  *\[Indice provvisorio: \+1,5\]*

**Perforante**  I suoi attacchi ignorano riduzioni dirette ai danni degli attacchi, come Resistenza, ma non ignorano DEF o Protezione.  *\[Indice provvisorio: \+1,0\]*

**Berserker**  Dal secondo round in campo, all’inizio del round perde realmente 1 DEF residua per ottenere \+2 ATK. Massimo \+4 ATK; non riduce la DEF sotto 1\. Se non può pagare la DEF non ottiene il bonus.  *\[Indice provvisorio: \+1,5\]*

## **Difensivi**

**Resistenza**  Per i primi due round in campo, riduce di 1 ogni danno da attacco avversario, minimo 1\. Non mitiga danno Riflesso o riduzioni dirette di DEF da Maledizione.  *\[Indice provvisorio: \+1,5\]*

**Riflesso**  Una volta per round, quando subisce danni da un attacco, infligge 1 danno speciale alla carta avversaria anche se muore. Il danno è assorbito da Protezione e poi DEF, non causa overflow e non attiva altri Riflessi.  *\[Indice provvisorio: \+2,0\]*

**Sacrificio**  Quando la carta è distrutta per qualsiasi causa, il proprietario recupera 2 PV, massimo 20; non può evitare sconfitta se il giocatore è già arrivato a 0 PV nella verifica prioritaria.  *\[Indice provvisorio: \+1,0\]*

**Guardiano**  Durante il primo round in campo riceve 2 Protezione separati dalla DEF. Assorbono danni applicabili prima della DEF; ogni punto inutilizzato scade a fine del primo round.  *\[Indice provvisorio: \+2,0\]*

**Guarigione**  Alla fine di ogni round in cui rimane in campo, il proprietario recupera 1 PV; massimo 3 PV totali grazie a quella carta, senza superare 20 PV.  *\[Indice provvisorio: \+1,5\]*

## **Mazzo e scarti**

**Drenaggio**  Quando sconfigge una carta avversaria e sopravvive alla risoluzione completa, l’avversario scarta la carta in cima al mazzo. Non si attiva se la carta è distrutta da Riflesso.  *\[Indice provvisorio: \+1,5\]*

**Sabotaggio**  Quando entra in campo, l’avversario scarta la carta in cima al proprio mazzo.  *\[Indice provvisorio: \+2,0\]*

**Maledizione**  Quando entra in campo, riduce di 2 la DEF residua della carta avversaria già in campo, fino a un minimo di 1\. Non distrugge direttamente né danneggia i PV; ignora Protezione e non modifica i suoi punti.  *\[Indice provvisorio: \+2,5\]*

**Memoria**  All’ingresso ottiene \+1 ATK per ogni 5 carte nei propri scarti, fino a \+3. Si calcola una sola volta usando lo stato antecedente agli effetti di ingresso simultanei.  *\[Indice provvisorio: \+1,0\]*

**Condanna**  Quando la carta è distrutta per qualsiasi causa, l’avversario scarta la prima carta del proprio mazzo, se disponibile. Si attiva anche nelle distruzioni simultanee, se la partita continua.  *\[Indice provvisorio: \+1,5\]*

## **Guerrieri**

**Disciplina**  All’ingresso ottiene \+1 DEF permanente se l’ultima carta alleata effettivamente distrutta in campo apparteneva alla Scuola Guerrieri. Scarti diretti dal mazzo non contano.  *\[Indice provvisorio: \+0,5\]*

**Duellante**  Ottiene \+1 ATK quando fronteggia una carta della Scuola Maghi. Il bonus non è cumulabile e viene rivalutato a inizio round dopo gli effetti di ingresso.  *\[Indice provvisorio: \+0,5\]*

## **Maghi**

**Preparazione Arcana**  All’ingresso ottiene \+1 ATK permanente se l’ultima carta alleata effettivamente distrutta in campo apparteneva alla Scuola Maghi. Scarti diretti dal mazzo non contano.  *\[Indice provvisorio: \+0,5\]*

**Analisi**  Contro un avversario con ATK base stampato maggiore, ottiene 1 punto Protezione una sola volta per quell’avversario; non rigenera nello stesso confronto e la protezione dura fino al consumo o alla fine dell’incontro.  *\[Indice provvisorio: \+1,0\]*

## **Furfanti**

**Imboscata**  Ottiene \+2 ATK soltanto nel primo round trascorso in campo; dal round seguente il bonus scompare.  *\[Indice provvisorio: \+1,5\]*

**Opportunista**  Ottiene \+1 ATK fisso, non cumulabile, se la DEF residua avversaria è inferiore alla sua DEF massima effettiva. Verifica all’inizio del round dopo gli effetti d’ingresso; sola perdita di Protezione non basta.  *\[Indice provvisorio: \+1,0\]*

# **9\. Interazioni specificate e casi di test**

| Interazione | Esito concordato |
| :---- | :---- |
| **Riflesso \+ doppia distruzione** | Se il danno riflesso distrugge anche l’attaccante, non si applica overflow ai PV di nessuno. |
| **Riflesso \+ Protezione** | Il danno riflesso colpisce prima Protezione e poi DEF; non colpisce mai i PV. |
| **Riflesso \+ Riflesso** | La risposta Riflesso non ne innesca un’altra; un attacco è comunque risolto simultaneamente. |
| **Riflesso \+ Drenaggio** | Drenaggio necessita che l’attaccante sopravviva alla risoluzione finale: se muore per Riflesso non attiva lo scarto. |
| **Perforante \+ Resistenza** | Perforante neutralizza la riduzione da Resistenza. |
| **Perforante \+ Guardiano / Analisi** | Perforante non ignora Protezione e non salta la DEF. |
| **Resistenza \+ Riflesso / Maledizione** | Resistenza mitiga danno ordinario da attacco; non il danno speciale riflesso o la DEF ridotta direttamente. |
| **Maledizione \+ Protezione** | Ignora e non consuma Protezione; riduce direttamente DEF residua, con minimo 1\. |
| **Maledizione \+ Opportunista** | La DEF abbassata permanentemente soddisfa Opportunista al controllo successivo dopo l’ingresso. |
| **Protezione consumata \+ Opportunista** | Non basta perdere Protezione; conta solo DEF residua \< DEF massima effettiva. |
| **Disciplina \+ DEF massima** | \+1 DEF permanente incrementa la DEF massima effettiva usata da Opportunista. |
| **Memoria \+ Sabotaggio simultanei** | Memoria usa gli scarti precedenti alle attivazioni di ingresso simultanee; non guadagna bonus retroattivo. |
| **Ultima carta distrutta \+ Scuole** | Disciplina/Preparazione Arcana usano soltanto l’ultima carta alleata distrutta sul campo, non una carta scartata direttamente dal mazzo. |
| **Sacrificio \+ PV zero** | La sconfitta a 0 PV è verificata prima della guarigione di Sacrificio. |
| **Sacrificio / Condanna \+ altra causa** | La distruzione per qualunque causa può attivare l’effetto, non esclusivamente l’attacco diretto. |
| **Sabotaggio / Condanna / Drenaggio \+ mazzo vuoto** | Lo scarto richiesto non ha effetto e non provoca sconfitta per esaurimento. |
| **Berserker \+ DEF 1** | Non sacrifica DEF e non guadagna ATK; non si autodistrugge. |
| **Furia \+ sopravvivenza** | Incremento di ATK assegnato dopo lo scontro ed efficace dal round successivo. |
| **Duellante / Opportunista \+ nuovo avversario** | Condizione ricalcolata a inizio round dopo gli effetti d’ingresso; il vecchio bonus si perde se non più valida. |
| **PV zero \+ mazzo vuoto** | I PV zero hanno priorità: il giocatore ancora vivo vince, anche se non avrebbe potuto sostituire la carta. |
| **Doppia sostituzione fallita** | Se entrambi necessitano di una carta sostituta e non possono pescarla, pareggio. |

## **9.1 Esempi numerici di riferimento**

* Doppia distruzione: A ATK 7 / DEF 3, B ATK 5 / DEF 4; entrambe distrutte; nessun PV sottratto ai giocatori.  
* Guardiano: 7 danni ordinari su Protezione 2 e DEF residua 3 \-\> carta distrutta e 2 PV di overflow, purché l’attaccante sopravviva.  
* Maledizione: avversario con DEF residua 2 e Protezione 2 \-\> DEF residua diventa 1; Protezione resta 2; nessun danno ai PV.  
* Berserker: ATK 4 / DEF 3 \-\> round 1 4/3; round 2 6/2; round 3 8/1; round 4+ 8/1, assumendo nessun danno ricevuto.  
* Opportunista: carta bersaglio con DEF stampata 5 e Disciplina \+1 ha massimo effettivo 6\. Se rimane a DEF residua 5, Opportunista riceve \+1 ATK.  
* Sabotaggio su mazzo vuoto: nessuna carta disponibile da scartare, ma nessuna sconfitta; se in seguito è richiesta sostituzione con mazzo vuoto, sconfitta.

# **10\. Bilanciamento economico provvisorio (non parte delle regole definitive)**

Concordato per progettare il primo catalogo, ma ancora da validare con simulazioni. ATK pesa inizialmente il 20% più della DEF; il valore degli effetti è individuale. La carta riceve un costo intero unico tra 1 e 10, comprensivo di statistiche e abilità.

Indice \= (1,2 × ATK stampato) \+ DEF stampata \+ valore dell’effetto.

| Costo | Fascia indice di potenza (inclusivo del limite superiore) |
| :---- | :---- |
| **1** | ≤ 4,5 |
| **2** | \> 4,5 e ≤ 8 |
| **3** | \> 8 e ≤ 11,5 |
| **4** | \> 11,5 e ≤ 13 |
| **5** | \> 13 e ≤ 14,5 |
| **6** | \> 14,5 e ≤ 16 |
| **7** | \> 16 e ≤ 17 |
| **8** | \> 17 e ≤ 18 |
| **9** | \> 18 e ≤ 19 |
| **10** | \> 19 e ≤ 20 |

Le combinazioni con indice superiore a 20 non sono state ancora bilanciate: non si deve presumere che siano automaticamente valide a costo 10\. La tabella e tutti i valori dei 20 effetti sono una prima baseline teorica, non un risultato verificato statisticamente.

Esempio: 5 ATK \+ 5 DEF senza effetto \-\> indice 11 e costo 3; con Riflesso (+2) \-\> indice 13 e costo 4; con Maledizione (+2,5) \-\> indice 13,5 e costo 5\.

# **11\. Punti tecnici da validare prima di bloccare la specifica**

* Riflesso quando l’attacco è assorbito interamente da Protezione: la condizione “subisce danni da un attacco” non ha ancora una scelta esplicita tra perdita di Protezione e perdita effettiva di DEF. Non presumere una delle due interpretazioni nel codice senza decisione.  
* Ordine esatto degli effetti di fine round e delle sostituzioni quando nello stesso round si verificano Guarigione, effetti alla distruzione e verifiche del limite 100: mantenere le precedenze certe e fissare una pipeline tecnica univoca.  
* Specifica della modalità: il regolamento caricato descrive la modalità base priva di abilità; gli effetti devono essere attivati in modalità dedicata del simulatore secondo il vincolo didattico.  
* Assegnazione pratica degli effetti alle carte: catalogo e distribuzione delle abilità tra le Scuole ancora da definire.  
* Compatibilità tra costo massimo 10 e indici superiori a 20: necessarie simulazioni e una politica esplicita prima del catalogo definitivo.  
* Una sola abilità per carta è l’ipotesi di progettazione adottata negli esempi, non una regola formalmente bloccata nel regolamento base allegato.

Origine: sezioni 1–7 del regolamento base EchoesWarrior v1.2 fornito dall’utente; sezioni 7–11 integrano le scelte progettuali maturate nella discussione, con distinzione dei punti ancora aperti.