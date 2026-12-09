# Echoes' War

**English** · [Italiano](README.it.md)

**Group 9 · "Laboratorio Integrato" final project**
**Roles:** Digital Strategist, Web and Mobile Developer, Software Developer

## Abstract

Echoes' War is a digital collectible card game, built end-to-end from product strategy to code. The Digital Strategy work defined market research, positioning, lore, brand identity, the 48 cards, the economic model, and the communication and launch strategy. On this basis, the development team built a Spring Boot backend (account management, collections, decks, credits, packs, social interactions, missions) with a deterministic Java game engine that simulates matches between two players, and three frontend interfaces: a public static website, a React game platform for registered users, and a backoffice for managing the card catalog.

This document is the entry point to the repository: it explains how to run the whole project and points to the detailed documentation of each area, which remains the authoritative source for its own scope.

## Contents

| Area | Covers | Documentation |
|---|---|---|
| Digital Strategist | Market research, lore, cards, brand, communication, economic model, launch | [`strategy/README.md`](strategy/README.md) |
| Backend | Management-Service (Spring Boot) and Game Engine, REST API, database, security | [`backend/README.md`](backend/README.md) |
| Frontend | Static website, game-app, backoffice, shared resources | [`frontend/README.md`](frontend/README.md) |

## Full startup with Docker

From the repository's root folder, with Docker Desktop and Docker Compose 2.20 or later available:

```powershell
.\setup-docker.ps1
docker compose up --build
```

On Ubuntu Server, with Docker Engine and the Docker Compose plugin installed, from the same folder:

```bash
bash ./setup-docker.sh
docker compose up --build
```

The script prepares `backend/.env` and `backend/garage/garage.toml` and keeps any credentials already present. The main Compose file includes the backend stack and also starts the three interfaces:

| Service | Address |
| --- | --- |
| Website | http://localhost:3000 |
| Game | http://localhost:5173 |
| Backoffice | http://localhost:5500 |
| API | http://localhost:8080 |
| Mailpit | http://localhost:8025 |

To stop the containers: `docker compose down`. Data in the volumes stays available on the next startup. The Compose project uses the name `backend`, same as the previous startup from the `backend` folder, so it reuses the existing volumes. Ports 3000, 5173, 5500 and 8080 must be free.

The local startup already documented in the `backend` and `frontend` folders is still available. In particular, from `backend`, `.\setup-docker.ps1` and `docker compose up --build` still work to start only the backend.
