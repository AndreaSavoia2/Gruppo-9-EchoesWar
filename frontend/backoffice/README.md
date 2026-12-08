# Backoffice – Echoes' War

Interfaccia di amministrazione per il gioco di carte **Echoes' War**. Permette a un utente con ruolo `ROLE_ADMIN` di creare carte, creare pacchetti e aggiornare le regole dei pacchetti esistenti, parlando con il **Management-Service** (backend, porta 8080).

È un'applicazione web statica (HTML + JavaScript a moduli + SCSS), senza framework, costruita con **Vite**. Codice e commenti sono in inglese; i testi mostrati all'utente sono in italiano.

## 1. Requisiti

- **Node.js 20.19 o superiore** (richiesto da Vite 8).
- **Backend avviato** su `http://localhost:8080` (vedi il README del backend: `docker compose up --build`).
- Un **utente amministratore** per accedere (vedi la sezione 8).

## 2. Avvio rapido

Dalla cartella `frontend/backoffice/` (serve anche `frontend/shared/`, che è nel repository):

```bash
npm install
npm run dev
```

Si apre `http://localhost:5500` con la pagina di accesso.

| Comando | Cosa fa |
| --- | --- |
| `npm run dev` | Server di sviluppo con proxy verso il backend (porta 5500) |
| `npm run build` | Genera la versione di produzione in `dist/` |
| `npm run preview` | Mostra in locale la versione generata da `build` |

## 3. Struttura delle cartelle

```
frontend/
├── shared/                     Stili e font comuni a tutto il frontend (vedi shared/styles/README.md)
└── backoffice/
    ├── index.html                  Pagina di accesso
    ├── card.html                   Crea carta
    ├── package.html                Crea pacchetto
    ├── update-package.html         Aggiorna pacchetto
    ├── vite.config.js              Configurazione Vite (pagine + proxy)
    ├── styles/
    │   ├── main.scss               Entry point: importa shared/styles/main e i partial qui sotto
    │   ├── _layout.scss            Shell, menu, intestazione
    │   ├── _forms.scss             Card, campi, bottoni, avvisi
    │   └── _login.scss             Pagina di accesso
    ├── assets/echoes-war.jpg       Immagine di sfondo del login
    └── js/
        ├── config.js               Tutto ciò che dipende dal backend (URL, endpoint, campi, regole)
        ├── api.js                  Client HTTP, login, sessione, rinnovo del token
        ├── validators.js           Regole di validazione dei form
        ├── form-utils.js           Lettura form, errori sotto i campi, avvisi, select
        ├── layout.js               Intestazione e menu delle pagine protette
        └── pages/
            ├── login.js
            ├── card.js
            └── package.js          Serve sia "Crea" che "Aggiorna" pacchetto
```

Il backoffice **non ha una copia** di `shared/`: usa `frontend/shared/` tramite `@use "../../shared/styles/main"` in `styles/main.scss`. `vite.config.js` autorizza il dev server a servire i font da quella cartella (`server.fs.allow`).

## 4. Configurazione

Tutto ciò che dipende dal backend è in **`js/config.js`**. Quando il backend cambia (nuovi endpoint, nomi dei campi) si aggiorna solo questo file.

### URL del backend e proxy

In sviluppo `API_BASE_URL` è una **stringa vuota** (`''`): le chiamate vanno a `/api/...` sulla stessa origine del backoffice (`localhost:5500`) e il **proxy di Vite** (`vite.config.js`) le inoltra a `http://localhost:8080`.

```js
// js/config.js
export const API_BASE_URL = '';
```

Vantaggi: niente problemi di CORS e il cookie di sessione funziona perché tutto passa dalla stessa origine. Il proxy rimuove anche l'header `origin` prima di inoltrare la richiesta.

> Se in futuro il backoffice viene servito da un altro dominio, il proxy di Vite non esiste più: servirà un reverse proxy sulla stessa origine oppure impostare `API_BASE_URL` all'URL del backend e aggiungere l'origine a `CORS_ALLOWED_ORIGINS` nel backend.

### Mappe dei campi

`FIELDS` collega il nome del campo nel form al nome nel JSON del backend (es. `cost` → `playCost`, `echoId` → `echoesId`). Una chiave tolta da lì non viene inviata al server.

## 5. Autenticazione e sessione

1. **Login** (`POST /api/v1/auth/login`) con email e password. Il server restituisce un *access token* JWT e imposta un cookie di *refresh* (`ECHOESWAR_REFRESH_TOKEN`).
2. Subito dopo si chiama `GET /api/v1/auth/me` e si controlla che `role === 'ROLE_ADMIN'`. Se no, l'accesso viene rifiutato.
3. L'access token si salva in `sessionStorage` (chiave `backoffice_token`) e si invia come `Authorization: Bearer <token>`. **Dura 15 minuti.**
4. Se una chiamata risponde **401**, il backoffice rinnova da solo il token: chiede il token CSRF (`GET /auth/csrf`) e chiama `POST /auth/refresh` con il cookie di refresh (valido 7 giorni). Poi ripete la chiamata originale. Se il rinnovo fallisce, torna al login con l'avviso "Sessione scaduta".
5. **Esci** chiama `POST /auth/logout` (revoca il refresh sul server) e cancella la sessione.

La **password non viene mai conservata** nel browser.

Messaggi di errore del login:

| Risposta | Messaggio mostrato |
| --- | --- |
| 401 | Email o password non corrette |
| 403 | L'utente non ha i permessi di amministratore |
| Rete (status 0) | Server non raggiungibile |

## 6. Pagine

Tutte le pagine tranne il login richiedono sessione attiva (`requireAccess()` rimanda al login se manca il token). Il menu si definisce in `js/layout.js`: per aggiungere una sezione basta una riga in `MENU_ITEMS` e una pagina HTML da inserire anche in `vite.config.js`.

### Crea carta (`card.html`)

Campi e regole (devono coincidere con quelle del server):

| Campo | Regola |
| --- | --- |
| Nome IT / EN | Obbligatori, max 150 caratteri |
| Descrizione IT / EN | Facoltative, max 5000 caratteri (se vuote si inviano come `null`) |
| Attacco, Difesa | Interi da 0 a 127 |
| Costo | Intero da **1 a 10** (vincolo del database `chk_cards_play_cost`) |
| Copie massime nel mazzo | Intero da 1 a 3 |
| Illustrazione | Facoltativa, solo **WebP**, max 5 MB |
| Eco, Scuola, Tier | Obbligatori, scelti da liste caricate dal backend |
| Effetto | Facoltativo (`effectId` non è `@NotNull` nel backend): la prima opzione è "Nessun effetto" e si invia `null`. Con `RULES.optionalEffect = false` in `config.js` torna obbligatorio |

Il **codice della carta** (es. `DOM01`) lo genera il server.

L'illustrazione è un **secondo passaggio**: prima si crea la carta (`POST /cards`), poi si carica il file (`PUT /cards/{id}/image`). Se il caricamento dell'immagine fallisce, la carta esiste già: il pulsante diventa "Riprova caricamento immagine" e si può riprovare scegliendo di nuovo il file, senza creare duplicati.

### Crea pacchetto (`package.html`)

| Campo | Regola |
| --- | --- |
| Nome IT / EN | Obbligatori, max 150 caratteri |
| Descrizione IT / EN | Facoltative |
| Numero di carte | Intero ≥ 1 |
| Comuni garantite, Rare garantite | Interi ≥ 0; la loro somma deve essere **inferiore** al numero di carte |
| Ciclo per la leggendaria | Intero ≥ 1 |
| Costo in crediti | Intero da 1 a 10000 |
| Percentuale comune, Percentuale rara | Soglie cumulative 0–100, con **comune ≤ rara ≤ 100** |

Le percentuali sono soglie cumulative: la leggendaria la calcola il server (`100 − rara`). Sotto il form compare un riepilogo con le probabilità effettive. Il codice (es. `PACK_01`) lo genera il server.

### Aggiorna pacchetto (`update-package.html`)

Crea una **nuova versione delle regole** di un pacchetto esistente (`PUT /packages/pull-rules`, con `packageId` nel body). Nome e descrizione non si possono modificare e i valori attuali **non vengono caricati**: vanno compilati tutti i campi di composizione e le percentuali.

## 7. Endpoint del backend usati

Tutti sotto `/api/v1` (definiti in `ENDPOINTS` di `js/config.js`):

| Uso | Metodo e percorso |
| --- | --- |
| Login | `POST /auth/login` |
| Token CSRF | `GET /auth/csrf` |
| Rinnovo sessione | `POST /auth/refresh` |
| Logout | `POST /auth/logout` |
| Utente corrente | `GET /auth/me` |
| Liste Eco, Scuole, Tier, Effetti | `GET /private/factions`, `/private/schools`, `/private/tiers`, `/private/effects` |
| Lista pacchetti | `GET /private/packs` |
| Crea carta | `POST /private/cards` |
| Immagine carta | `PUT /private/cards/{id}/image` (multipart, campo `file`) |
| Crea pacchetto | `POST /private/packages` |
| Aggiorna pacchetto | `PUT /private/packages/pull-rules` |

Le risposte del server hanno la forma `{ message, data, errors }`. Gli errori per campo (`errors`) si traducono nei nomi del form e compaiono sotto il campo giusto.

## 8. Creare un utente amministratore di prova

La registrazione normale crea sempre un utente `ROLE_USER` in attesa di conferma email. Per ottenere un admin in locale:

1. **Registrare l'utente** da Swagger del backend, `POST /api/v1/auth/register`:
   ```json
   { "username": "admin.test", "email": "admin@example.com", "password": "CorrectHorseBattery1!" }
   ```
2. **Attivarlo e promuoverlo** dalla cartella `backend` del backend (cambia l'email con la tua):
   ```bash
   docker compose exec postgres psql -U echoeswar -d echoeswar -c "UPDATE users SET role_id = 2, account_status = 'ACTIVE', email_verified_at = now() WHERE LOWER(email) = LOWER('admin@example.com');"
   ```
   Deve rispondere `UPDATE 1`. (`role_id = 2` è `ROLE_ADMIN`.)

In alternativa si può confermare l'account dal link nell'email, che in locale arriva su **Mailpit** (`http://localhost:8025`). Il link punta a una pagina `/verify-email` che il backoffice non ha: copiare il token e aprire `http://localhost:5500/api/v1/auth/verify-email?token=TOKEN`. Poi resta comunque da impostare `role_id = 2`.

## 9. Problemi frequenti

| Sintomo | Causa probabile |
| --- | --- |
| "Server non raggiungibile" | Backend spento, o `npm run dev` non in esecuzione (serve il proxy) |
| "Email o password non corrette" (401) | Credenziali errate o account non ancora attivo |
| "L'utente non ha i permessi di amministratore" (403) | L'utente ha `ROLE_USER`: impostare `role_id = 2` |
| Le liste Eco/Scuola/Tier/Effetto sono vuote | Il backend non risponde o l'utente non è admin; controllare la console del browser. L'avviso elenca tutte le liste non caricate |
| Errore sul costo della carta | Il costo deve essere tra 1 e 10 |
| "Sessione scaduta" dopo un po' | Il refresh non è riuscito (cookie scaduto, 7 giorni) o il backend è stato riavviato |

## 10. Note per chi sviluppa

- Lavorare solo in `frontend/backoffice/`. Per `frontend/shared/` avvisare prima gli altri.
- Branch: `fe-backoffice/nome-lavoro`. Le Pull Request vanno **verso `frontend`**, mai verso `main` (vedi `frontend/GIT_RULES.md`).
- Gli stili comuni (font, reset, tipografia, colori, spaziature, breakpoint) vengono da `frontend/shared/styles/`; quelli propri del backoffice sono in `styles/`. Si scrive mobile first, con i breakpoint `bp.$bp-tablet` / `bp.$bp-desktop` (in em) e senza colori o font definiti localmente.
- Codice e commenti in inglese, come in website e game-app.
- Le validazioni in `js/validators.js` e i limiti in `REGOLE` (`js/config.js`) devono restare allineati ai controlli del backend.
