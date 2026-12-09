# Echoes' War

**Italiano** · [English](README.md)

**Gruppo 9 · progetto finale "Laboratorio Integrato"**
**Ruoli:** Digital Strategist, Web e Mobile Developer, Software Developer

## Abstract

Echoes' War è un gioco di carte collezionabili digitale, costruito end-to-end dalla strategia di prodotto al codice. Il lavoro di Digital Strategy ha definito ricerca di mercato, posizionamento, lore, identità di brand, le 48 carte, il modello economico e la strategia di comunicazione e lancio. Su queste basi, il team di sviluppo ha costruito un backend in Spring Boot (gestione di account, collezioni, mazzi, crediti, pacchetti, interazioni sociali, missioni) con un motore di gioco Java deterministico che simula le partite tra due giocatori, e tre interfacce frontend: un sito statico pubblico, una piattaforma di gioco in React per gli utenti registrati, e un backoffice per la gestione del catalogo carte.

Questo documento è il punto d'ingresso del repository: spiega come avviare l'intero progetto e rimanda alla documentazione di dettaglio di ciascun ambito, che resta la fonte autorevole per il proprio perimetro.

## Indice

| Ambito | Cosa contiene | Documentazione |
|---|---|---|
| Digital Strategist | Ricerca di mercato, lore, carte, brand, comunicazione, modello economico, lancio | [`strategy/README.md`](strategy/README.md) |
| Backend | Management-Service (Spring Boot) e Game Engine, API REST, database, sicurezza | [`backend/README.md`](backend/README.md) |
| Frontend | Sito statico, game-app, backoffice, risorse condivise | [`frontend/README.md`](frontend/README.md) |

## Avvio completo con Docker

Dalla cartella principale del repository, con Docker Desktop e Docker Compose 2.20 o successivo disponibili:

```powershell
.\setup-docker.ps1
docker compose up --build
```

Su Ubuntu Server, con Docker Engine e il plugin Docker Compose installati, dalla stessa cartella:

```bash
bash ./setup-docker.sh
docker compose up --build
```

Lo script prepara `backend/.env` e `backend/garage/garage.toml` e conserva le credenziali già presenti. Il Compose principale include lo stack del backend e avvia anche le tre interfacce:

| Servizio | Indirizzo |
| --- | --- |
| Sito | http://localhost:3000 |
| Gioco | http://localhost:5173 |
| Backoffice | http://localhost:5500 |
| API | http://localhost:8080 |
| Mailpit | http://localhost:8025 |

Per fermare i container: `docker compose down`. I dati nei volumi restano disponibili al successivo avvio. Il progetto Compose usa il nome `backend`, come l'avvio precedente dalla cartella `backend`, così riutilizza i volumi esistenti. Le porte 3000, 5173, 5500 e 8080 devono essere libere.

L'avvio locale già documentato nelle cartelle `backend` e `frontend` resta disponibile. In particolare, da `backend` funzionano ancora `.\setup-docker.ps1` e `docker compose up --build` per avviare solo il backend.
