# **Processo di creazione delle carte e degli asset grafici**

## **1\. Premessa e allineamento con il brief**

Secondo le indicazioni iniziali del brief di progetto, la progettazione e la realizzazione completa delle carte di gioco erano assegnate al team **Digital**. Tuttavia, durante lo sviluppo operativo, il flusso di lavoro si è evoluto in un processo collaborativo che ha valorizzato le competenze specifiche dei vari gruppi, ridefinendo la suddivisione dei compiti tra **Software Development**, **Web & Mobile Development** e **Digital**.

## **2\. Specifiche tecniche e visive della carta**

### **Formato e dimensioni**

> * **Orientamento:** Verticale  
> * **Rapporto larghezza/altezza:** 5:7 (0,714)  
> * **Bordi:** Angoli leggermente arrotondati

### **Tipografia**

> * **Titolo / Nome della carta:** Font *Serif Fantasy* (per richiamare l'ambientazione magica e narrativa)  
> * **Testi descrittivi ed effetti:** Font *Serif* (per garantire chiarezza e leggibilità anche su formati ridotti)

### **Sistema di rarità e cornici**

Le cornici strutturali delle carte cambiano colore in base al livello di rarità della carta:

> * **Carta Comune:** Cornice color **bronzo**  
> * **Carta Rara:** Cornice color **argento / metallo**  
> * **Carta Leggendaria:** Cornice color **oro**

### **Retro della carta (Card Back)**

Il design del dorso della carta è stato ideato interamente dal team **Digital** attraverso diverse prove cromatiche. Poiché il logo del gioco presenta già una palette molto ricca (racchiude i colori dei 4 Echi, dettagli in oro e una gemma centrale azzurra), si è scelto di bilanciare l'impatto visivo optando per uno **sfondo bianco** pulito, arricchito da una **cornice ornamentale dorata** e dal **logo centrale**.

## **3\. Fasi del processo di realizzazione**

### **Fase 1: Ideazione del regolamento e bozza iniziale (Team Software & Web/Mobile Dev)**

> * **Game Design e prime bozze:** Il regolamento di gioco e la prima struttura delle carte sono stati ideati e creati inizialmente da un membro del team **Software Development** e da un membro del team **Web & Mobile Development**, grazie alla loro maggiore esperienza nel genere dei giochi di carte collezionabili online (TCG).  
> * **Revisione collegiale:** Tutta la documentazione prodotta è stata poi condivisa con il team **Digital**, che l'ha analizzata e discussa apportando alcune rifiniture puntuali, mantenendo intatta l'impostazione strutturale e le meccaniche originali.

### **Fase 2: Sviluppo strutturale e accessibilità (Team Web & Mobile Dev)**

Per garantire reattività sui diversi dispositivi ed elevati standard di accessibilità, si è scelto di non esportare le carte come immagini statiche complete, ma di costruirle direttamente a codice rispettando le specifiche di formato e tipografia:

> * **Cornici e layout:** Realizzati tramite **CSS** dal team Web & Mobile (inclusi il rapporto 5:7, l'arrotondatura degli angoli e le varianti cromatiche per rarità).  
> * **Testi e font:** Inseriti direttamente nel codice (testo nativo) con le famiglie tipografiche definite (*Serif Fantasy* e *Serif*), anziché fusi nell'immagine, così da assicurare la compatibilità con gli screen reader e una perfetta nitidezza su qualsiasi risoluzione.

### **Fase 3: Definizione dello stile e produzione degli asset visivi (Team Digital)**

Alla luce dell'architettura tecnica adottata, il lavoro del team **Digital** si è concentrato sulla direzione artistica e sulla produzione di tutti gli elementi visivi del gioco:

> 1. **Analisi e descrizione delle carte:** Partendo dalla tabella completa con l'elenco di tutte le carte, è stata redatta una descrizione testuale per ciascuna carta al fine di definire con chiarezza il soggetto, il carattere e il contesto di ogni personaggio o elemento.  
> 2. **Direzione artistica (Style Prompt):** Per garantire coerenza visiva su tutto il mazzo, le illustrazioni sono state generate tramite **ChatGPT** seguendo questa linea guida stilistica:*"Fantasy pittorico stilizzato (Stylized Painterly Fantasy), caratterizzato da illustrazioni digitali semi-realistiche, influenze anime e fiabesche, colori vibranti, illuminazione cinematografica morbida, personaggi espressivi e ambientazioni fantastiche ricche di atmosfera. Le immagini devono evocare magia, avventura e meraviglia, mantenendo un'identità visiva coerente e una buona leggibilità anche nel formato di una carta collezionabile."*  
> 3. **Generazione delle illustrazioni:** Solo dopo aver definito tutte le descrizioni, sono state prodotte le illustrazioni finali, declinando la palette cromatica in base ai colori caratteristici di ciascun **Eco** del gioco.  
> 4. **Iconografia e immagini di gioco:** Oltre alle illustrazioni principali delle carte, al retro e alle altre immagini rappresentative del gioco, il team Digital ha progettato e prodotto tutte le **icone** presenti sul layout delle carte per identificare visivamente i diversi **Echi** e le **Scuole**.

## **4\. Specifiche di esportazione e consegna (Handoff)**

Su richiesta del team **Web & Mobile Development**, tutti gli asset grafici sono stati ottimizzati ed esportati nel formato leggero **WebP** seguendo precisi vincoli dimensionali per garantire prestazioni ottimali e assenza di distorsioni:

> * **Illustrazioni delle carte:** Formato .webp con dimensioni massime inferiori a **800×1120 px**, mantenendo rigorosamente le proporzioni originali dell'illustrazione per evitare deformazioni in fase di rendering.  
> * **Loghi e icone (Echi e Scuole):** Formato .webp esportato in due risoluzioni dedicate:  
  * **Desktop:** **400×400 px**  
  * **Mobile:** **100×100 px**

## **5\. Riepilogo della suddivisione dei ruoli**

| Elemento / Fase | Team responsabile | Dettagli e note operative   |
| :---- | :---- | :---- |
| **Regolamento e bozza carte** | Software & Web/Mobile Dev | Ideazione iniziale basata su esperienza nei TCG online |
| **Revisione documentazione** | Digital | Analisi condivisa e rifiniture puntuali |
| **Cornici, rarità e tipografia** | Web & Mobile Dev | Implementati tramite CSS (5:7, angoli arrotondati, cornici bronzo/argento/oro, font *Serif Fantasy* e *Serif*) |
| **Testi e descrizioni card** | Web & Mobile Dev | Integrati a codice per accessibilità e nitidezza |
| **Illustrazioni delle carte** | Digital | Generate con ChatGPT da tabella descrittiva, stile *Stylized Painterly Fantasy* e palette per Eco |
| **Retro della carta (Card Back)** | Digital | Sfondo bianco, cornice ornamentale dorata e logo centrale |
| **Icone, loghi e export asset** | Digital | Icone Echi/Scuole e immagini di gioco esportate in .webp (\<800×1120 px; 400×400 px desktop; 100×100 px mobile) |

