# Gruppo-9-EchoesWars
Laboratorio Integrato – Digital Strategist, Web e Software Developer.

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
