# Come funziona la game-app

**Italiano** · [English](how-it-works.md)

Questo documento spiega cosa succede dentro la app: cosa parte per primo, come si sceglie la pagina, come si parla con il server e cosa succede quando qualcosa va storto. Per l'avvio e le scelte vedi il [README](../README.md).

---

## 1. Il percorso in breve

```
index.html
  └─ src/main.jsx               1. applica la lingua, avvia React
       └─ App.jsx               2. LanguageProvider + router
            ├─ /login, /register, /verify-email,
            │  /forgot-password, /reset-password   → pagine pubbliche
            └─ qualsiasi altro indirizzo → LoggedApp
                 ├─ nessun token? → /login
                 └─ UserProvider          3. scarica i dati dell'utente (una volta)
                      └─ AppGuard         4. controlli: rete, server, primo accesso
                           └─ la pagina   5. es. Collection.jsx
                                └─ src/api/*.js → client.js → backend
```

## 2. Passo per passo

### 1. `index.html` e `src/main.jsx`
- Il browser apre `index.html`: c'è solo un `<div id="root">` vuoto e lo script `main.jsx`.
- `main.jsx` fa tre cose:
  1. carica lo stile principale (`styles/main.scss`, che include gli stili di `frontend/shared`);
  2. chiama `applyLanguage()`: scrive la lingua in `<html lang>` e aggiorna la meta description;
  3. avvia React dentro `#root` con il componente `App`.

### 2. `App.jsx`: quale pagina mostrare
- `LanguageProvider` rende disponibile a tutte le pagine la funzione `t()` dei testi (sezione 5).
- `BrowserRouter` legge l'indirizzo nella barra del browser; `Routes` sceglie la pagina.
- Le **pagine pubbliche** (accesso, registrazione, conferma email, password) si aprono subito.
- **Tutti gli altri indirizzi** passano da `LoggedApp`: se nel browser non c'è il token, si va al login.
- Le pagine sono caricate solo quando si aprono (`React.lazy`). Mentre il loro codice arriva, `Suspense` non mostra niente (è questione di un attimo).

### 3. `UserProvider` (`context/UserContext.jsx`): i dati dell'utente
- Scarica **una volta** i dati dell'utente (`api/user.js`):
  - `GET /auth/me` → nome ed email;
  - `GET /private/credits/balance` → crediti;
  - `GET /private/decks` → se non ci sono mazzi, è il **primo accesso**.
- Conta anche le notifiche (richieste e proposte di scambio in attesa) per il pallino viola nel menu.
- Apre il **WebSocket delle notifiche** (`api/notifications.js`): appena arriva una nuova richiesta di amicizia, sfida o proposta di scambio, ricontrolla subito le notifiche e avvisa le pagine aperte (`useNewRequests`).
- Ripete comunque i due controlli **ogni 30 secondi**, ma solo se la scheda del browser è visibile (`useAutoRefresh`).
- Qualsiasi componente legge questi dati con `useUser()`, senza passarli a mano da un componente all'altro.

### 4. `AppGuard`: i controlli prima di ogni pagina
In questo ordine:

| Controllo | Se fallisce |
|---|---|
| C'è internet? (`useOnline`) | schermata "Sei offline" con "Riprova" |
| Il server risponde? (errore `network` o `server` dai dati utente) | schermata "Qualcosa non ha funzionato" con "Riprova" |
| È il primo accesso? | si va a `/welcome` (scelta del mazzo iniziale) |

Se tutto va bene, mostra la pagina richiesta.

### 5. La pagina
- Ogni pagina usa `AppLayout`: barra in alto (`TopBar`), menu laterale su desktop (`SidebarNav`), menu in basso su mobile (`BottomNav`) e il contenuto in `<main>`.
- Per i dati chiama una funzione di `src/api/` (es. `getCollection()`), mostra uno scheletro grigio mentre aspetta, poi i dati oppure un messaggio di errore.

## 3. Come si parla con il server

### Le chiamate
Le pagine non chiamano mai `fetch` direttamente. Il giro è sempre questo:

```
pagina  →  api/collection.js  →  api/client.js  →  backend
(getCollection)   (apiGet('/private/collections?...'))   (fetch)
```

- `src/api/<sezione>.js`: una funzione per ogni cosa che serve alle pagine (`getDecks`, `openPacks`, `acceptTrade`...). Il commento JSDoc dice l'endpoint e la forma della risposta.
- `src/api/backend.js`: traduce i dati del backend nel formato delle pagine (es. `cardFromBackend` trasforma una carta del backend nella carta di `GameCard`). Contiene anche `allPages`, che scarica tutte le pagine di una lista.
- `src/api/client.js`: la **base comune** di tutte le richieste (`apiGet`, `apiPost`, `apiPut`, `apiDelete`).

### Cosa fa `client.js` per ogni richiesta
1. Prende l'indirizzo del backend da `.env` (`VITE_API_URL`).
2. Aggiunge il token: `Authorization: Bearer <token>`.
3. Manda i cookie (`credentials: 'include'`): servono per rinnovare il token.
4. Se il backend risponde **401** (token scaduto), rinnova il token **una volta** e ripete la richiesta (vedi sotto).
5. Se la risposta è un errore, lancia un `Error` con:
   - `kind`: `'network'` (server spento o niente rete), `'server'` (500 e oltre), `'request'` (400, 404, 409...);
   - `status`: il codice HTTP;
   - `backendMessage` e `fields`: il testo e gli errori per campo mandati dal backend.
6. Se va tutto bene, "apre la busta": il backend risponde `{ timestamp, httpStatus, message, data }` e la pagina riceve solo `data`.

### Il token (`api/token.js`)
- **Login** (`POST /auth/login`): il backend risponde con un token che dura **15 minuti**, e salva nel browser un cookie nascosto di "refresh" che dura **7 giorni**.
- Dove si salva il token:
  - "Ricordami" spuntato → `localStorage` (resta anche chiudendo il browser);
  - non spuntato → `sessionStorage` (sparisce chiudendo la scheda).
- **Rinnovo automatico:** quando una richiesta riceve 401, `client.js`:
  1. chiede un codice di protezione: `GET /auth/csrf`;
  2. chiede un token nuovo: `POST /auth/refresh` con quel codice;
  3. salva il token nuovo e ripete la richiesta.
  Se più richieste scadono insieme, il rinnovo si fa una volta sola.
- Se il rinnovo non riesce (es. sono passati 7 giorni), cancella il token e porta a `/login?reason=expired` ("sessione scaduta").
- **Logout:** `POST /auth/logout`, poi cancella il token e torna al login.

Dettagli su accesso, registrazione e conferma email: [`login.md`](login.md).

### Esempio completo: apro la Collezione

1. Clicco "Collezione" nel menu → l'indirizzo diventa `/collection`.
2. `LoggedApp`: il token c'è ✅ · `AppGuard`: rete ok, server ok, non è il primo accesso ✅
3. `Collection.jsx` appare con lo scheletro grigio e chiama `getCollection(filtri)`.
4. `api/collection.js` → `allPages('/private/collections', ...)`:
   - `GET /private/collections?pageNumber=0&pageSize=10` → 10 carte e "ci sono 5 pagine";
   - pagine 1, 2, 3, 4 chieste **tutte insieme**.
5. Ogni carta passa da `cardFromBackend` (nomi, rarità, indirizzi delle immagini).
6. La pagina applica i filtri, ne mostra 12 per pagina, e ogni carta è disegnata da `GameCard`.
7. Se dopo 15 minuti il token è scaduto, il punto 4 riceve 401: `client.js` rinnova il token e ripete, e l'utente non si accorge di niente.

### Dati che cambiano da soli
**Nuove richieste: in tempo reale (WebSocket).** Quando qualcuno manda una richiesta di amicizia, una sfida o una proposta di scambio, il backend lo dice subito alla app sul WebSocket `/private/notifications/ws`.

| Messaggio (`type`) | Cosa si aggiorna subito |
|---|---|
| `FRIENDSHIP_REQUEST` | pallino del menu, Richieste, Amici, Home |
| `CHALLENGE_REQUEST` | pallino del menu, Richieste, Home |
| `TRADE_REQUEST` | pallino del menu, Scambi, Home |

Come funziona:
- il token viaggia nell'elenco dei protocolli (`echoeswars.notifications.v1` + `bearer.<token>`), perché il browser non può aggiungere l'intestazione `Authorization` a un WebSocket;
- la app non scrive mai sul socket: il backend lo chiuderebbe;
- il backend chiude il socket quando il token scade (15 minuti): la app rinnova il token e lo riapre da sola, aspettando sempre di più se continua a fallire (2, 5, 10, 30, 60 secondi);
- dopo una riapertura la app ricontrolla le notifiche, per non perdere quello che è arrivato nel frattempo.

**Tutto il resto: la app richiede i dati da sola.** Il WebSocket dice solo "nuova richiesta", non "accettata" o "annullata". Per questo i controlli a tempo restano, anche come rete di sicurezza se il WebSocket non è raggiungibile:

| Dove | Ogni quanto | Cosa |
|---|---|---|
| `UserContext` | 30 secondi | crediti e notifiche |
| Ricerca avversario, attesa sfida, partita | 2 secondi | "la partita è pronta?" |
| Richieste, Amici | 20 secondi | richieste ricevute |
| Home, Scambi | 30 secondi | dati della Home, proposte di scambio |

Sempre solo con la scheda visibile, e subito quando l'utente ci torna.

## 4. Errori: chi li mostra

| Errore | Chi lo gestisce | Cosa vede l'utente |
|---|---|---|
| Niente internet | `AppGuard` | "Sei offline" + Riprova |
| Server spento o errore 500 sui dati utente | `AppGuard` | "Qualcosa non ha funzionato" + Riprova |
| Token scaduto e non rinnovabile | `client.js` | login con "sessione scaduta" |
| Errore di una pagina (es. lista che non arriva) | la pagina | messaggio nella pagina (`ErrorMessage`) |
| Dati sbagliati in un modulo (400, 409) | la pagina | messaggio sotto il campo, letto dallo screen reader |

## 5. Lingua

- **All'avvio** (`utils/language.js`) la lingua si sceglie una volta, in quest'ordine:
  1. `?lang=en` nell'indirizzo (il sito statico lo passa nei link "Accedi");
  2. l'ultima lingua salvata nel browser;
  3. italiano.
- I testi sono in `i18n/it.js` e `i18n/en.js`. Le pagine li chiedono con `t('chiave')`:
  `t('menu.play')` → "Gioca" oppure "Play".
- **Valori del gioco** (rarità, Echi, scuole): dentro la app restano in italiano, perché filtri e colori li usano così. Si traducono solo sullo schermo, con `label('Rara')` → "Rara" oppure "Rare".
- **Cambio lingua** (Profilo → Lingua): `changeLanguage('en')` salva la scelta, aggiorna `<html lang>` e la meta description, e React ridisegna tutte le pagine con i testi nuovi, senza ricaricare.

Dettagli: [`translations.md`](translations.md).

## 6. Dove guardare per...

| Voglio capire... | File |
|---|---|
| quale pagina si apre per un indirizzo | `src/App.jsx` |
| i controlli prima di ogni pagina | `src/components/AppGuard.jsx` |
| da dove arrivano nome e crediti | `src/context/UserContext.jsx`, `src/api/user.js` |
| come parte una richiesta al server | `src/api/client.js` |
| dove si salva il token | `src/api/token.js` |
| come una carta del backend diventa una carta a schermo | `src/api/backend.js` (`cardFromBackend`), `src/components/card/GameCard.jsx` |
| come funzionano i testi tradotti | `src/i18n/`, `src/utils/language.js` |
| cosa è collegato al backend e cosa manca | [`api-status.md`](api-status.md) |
