# How the game-app works

[Italiano](come-funziona.md) · **English**

This document explains what happens inside the app: what starts first, how the page is chosen, how the app talks to the server and what happens when something goes wrong. For the setup and the choices see the [README](../README.en.md).

---

## 1. The path in short

```
index.html
  └─ src/main.jsx               1. applies the language, starts React
       └─ App.jsx               2. LanguageProvider + router
            ├─ /login, /register, /verify-email,
            │  /forgot-password, /reset-password   → public pages
            └─ any other address → LoggedApp
                 ├─ no token? → /login
                 └─ UserProvider          3. downloads the user data (once)
                      └─ AppGuard         4. checks: network, server, first log in
                           └─ the page    5. e.g. Collection.jsx
                                └─ src/api/*.js → client.js → backend
```

## 2. Step by step

### 1. `index.html` and `src/main.jsx`
- The browser opens `index.html`: it only has an empty `<div id="root">` and the `main.jsx` script.
- `main.jsx` does three things:
  1. loads the main style (`styles/main.scss`, which includes the styles of `frontend/shared`);
  2. calls `applyLanguage()`: writes the language in `<html lang>` and updates the meta description;
  3. starts React inside `#root` with the `App` component.

### 2. `App.jsx`: which page to show
- `LanguageProvider` gives the `t()` text function to every page (section 5).
- `BrowserRouter` reads the address in the browser bar; `Routes` chooses the page.
- The **public pages** (log in, sign up, email confirmation, password) open at once.
- **All the other addresses** go through `LoggedApp`: if there is no token in the browser, it goes to the log in page.
- The pages are loaded only when they are opened (`React.lazy`). While their code arrives, `Suspense` shows nothing (it takes a moment).

### 3. `UserProvider` (`context/UserContext.jsx`): the user data
- It downloads the user data **once** (`api/user.js`):
  - `GET /auth/me` → name and email;
  - `GET /private/credits/balance` → credits;
  - `GET /private/decks` → no decks means **first log in**.
- It also counts the notifications (requests and trade proposals waiting) for the purple dot in the menu.
- It opens the **notification WebSocket** (`api/notifications.js`): as soon as a new friend request, challenge or trade proposal arrives, it checks the notifications again straight away and tells the open pages (`useNewRequests`).
- It still repeats both checks **every 30 seconds**, but only while the browser tab is visible (`useAutoRefresh`).
- Any component reads this data with `useUser()`, without passing it by hand from component to component.

### 4. `AppGuard`: the checks before every page
In this order:

| Check | If it fails |
|---|---|
| Is there internet? (`useOnline`) | "You are offline" screen with "Try again" |
| Does the server answer? (`network` or `server` error from the user data) | "Something went wrong" screen with "Try again" |
| Is it the first log in? | goes to `/welcome` (choice of the starter deck) |

If everything is fine, it shows the requested page.

### 5. The page
- Every page uses `AppLayout`: top bar (`TopBar`), side menu on desktop (`SidebarNav`), bottom menu on mobile (`BottomNav`) and the content in `<main>`.
- For the data it calls a function of `src/api/` (e.g. `getCollection()`), shows a grey skeleton while it waits, then the data or an error message.

## 3. How the app talks to the server

### The calls
The pages never call `fetch` directly. The path is always this one:

```
page  →  api/collection.js  →  api/client.js  →  backend
(getCollection)   (apiGet('/private/collections?...'))   (fetch)
```

- `src/api/<section>.js`: one function for each thing the pages need (`getDecks`, `openPacks`, `acceptTrade`...). The JSDoc comment says the endpoint and the shape of the answer.
- `src/api/backend.js`: translates the backend data into the format of the pages (e.g. `cardFromBackend` turns a backend card into the card of `GameCard`). It also has `allPages`, which downloads all the pages of a list.
- `src/api/client.js`: the **common base** of all the requests (`apiGet`, `apiPost`, `apiPut`, `apiDelete`).

### What `client.js` does for every request
1. Takes the backend address from `.env` (`VITE_API_URL`).
2. Adds the token: `Authorization: Bearer <token>`.
3. Sends the cookies (`credentials: 'include'`): they are needed to renew the token.
4. If the backend answers **401** (expired token), it renews the token **once** and repeats the request (see below).
5. If the answer is an error, it throws an `Error` with:
   - `kind`: `'network'` (server off or no network), `'server'` (500 and above), `'request'` (400, 404, 409...);
   - `status`: the HTTP code;
   - `backendMessage` and `fields`: the text and the per-field errors sent by the backend.
6. If everything is fine, it "opens the envelope": the backend answers `{ timestamp, httpStatus, message, data }` and the page gets only `data`.

### The token (`api/token.js`)
- **Log in** (`POST /auth/login`): the backend answers with a token that lasts **15 minutes**, and saves in the browser a hidden "refresh" cookie that lasts **7 days**.
- Where the token is saved:
  - "Remember me" ticked → `localStorage` (it stays even after closing the browser);
  - not ticked → `sessionStorage` (it disappears when the tab is closed).
- **Automatic renewal:** when a request gets 401, `client.js`:
  1. asks for a protection code: `GET /auth/csrf`;
  2. asks for a new token: `POST /auth/refresh` with that code;
  3. saves the new token and repeats the request.
  If several requests expire together, the renewal happens only once.
- If the renewal fails (e.g. 7 days have passed), it deletes the token and goes to `/login?reason=expired` ("session expired").
- **Log out:** `POST /auth/logout`, then it deletes the token and goes back to the log in page.

Details about log in, sign up and email confirmation: [`login.md`](login.md).

### Full example: I open the Collection

1. I click "Collection" in the menu → the address becomes `/collection`.
2. `LoggedApp`: the token is there ✅ · `AppGuard`: network ok, server ok, not the first log in ✅
3. `Collection.jsx` appears with the grey skeleton and calls `getCollection(filters)`.
4. `api/collection.js` → `allPages('/private/collections', ...)`:
   - `GET /private/collections?pageNumber=0&pageSize=10` → 10 cards and "there are 5 pages";
   - pages 1, 2, 3, 4 asked **all together**.
5. Every card goes through `cardFromBackend` (names, rarity, image addresses).
6. The page applies the filters, shows 12 per page, and every card is drawn by `GameCard`.
7. If after 15 minutes the token has expired, step 4 gets 401: `client.js` renews the token and repeats, and the user notices nothing.

### Data that changes by itself
**New requests: in real time (WebSocket).** When someone sends a friend request, a challenge or a trade proposal, the backend tells the app straight away on the WebSocket `/private/notifications/ws`.

| Message (`type`) | What updates straight away |
|---|---|
| `FRIENDSHIP_REQUEST` | menu dot, Requests, Friends, Home |
| `CHALLENGE_REQUEST` | menu dot, Requests, Home |
| `TRADE_REQUEST` | menu dot, Trades, Home |

How it works:
- the token travels in the list of protocols (`echoeswars.notifications.v1` + `bearer.<token>`), because the browser cannot add the `Authorization` header to a WebSocket;
- the app never writes on the socket: the backend would close it;
- the backend closes the socket when the token expires (15 minutes): the app renews the token and opens it again by itself, waiting longer and longer if it keeps failing (2, 5, 10, 30, 60 seconds);
- after opening it again the app checks the notifications, so it does not miss what arrived in the meantime.

**Everything else: the app asks for the data again by itself.** The WebSocket only says "new request", not "accepted" or "cancelled". This is why the timed checks stay, also as a safety net if the WebSocket cannot be reached:

| Where | How often | What |
|---|---|---|
| `UserContext` | 30 seconds | credits and notifications |
| Opponent search, challenge waiting, match | 2 seconds | "is the match ready?" |
| Requests, Friends | 20 seconds | received requests |
| Home, Trades | 30 seconds | Home data, trade proposals |

Always only while the tab is visible, and straight away when the user comes back to it.

## 4. Errors: who shows them

| Error | Who handles it | What the user sees |
|---|---|---|
| No internet | `AppGuard` | "You are offline" + Try again |
| Server off or error 500 on the user data | `AppGuard` | "Something went wrong" + Try again |
| Token expired and not renewable | `client.js` | log in page with "session expired" |
| Error of a page (e.g. a list that does not arrive) | the page | message in the page (`ErrorMessage`) |
| Wrong data in a form (400, 409) | the page | message under the field, read by the screen reader |

## 5. Language

- **At the start** (`utils/language.js`) the language is chosen once, in this order:
  1. `?lang=en` in the address (the static website passes it in its "Log in" links);
  2. the last language saved in the browser;
  3. Italian.
- The texts are in `i18n/it.js` and `i18n/en.js`. The pages ask for them with `t('key')`:
  `t('menu.play')` → "Gioca" or "Play".
- **Game values** (rarities, Echoes, schools): inside the app they stay in Italian, because filters and colours use them that way. They are translated only on screen, with `label('Rara')` → "Rara" or "Rare".
- **Language change** (Profile → Language): `changeLanguage('en')` saves the choice, updates `<html lang>` and the meta description, and React redraws every page with the new texts, without reloading.

Details: [`translations.md`](translations.md).

## 6. Where to look for...

| I want to understand... | File |
|---|---|
| which page opens for an address | `src/App.jsx` |
| the checks before every page | `src/components/AppGuard.jsx` |
| where name and credits come from | `src/context/UserContext.jsx`, `src/api/user.js` |
| how a request to the server starts | `src/api/client.js` |
| where the token is saved | `src/api/token.js` |
| how a backend card becomes a card on screen | `src/api/backend.js` (`cardFromBackend`), `src/components/card/GameCard.jsx` |
| how the translated texts work | `src/i18n/`, `src/utils/language.js` |
| what is connected to the backend and what is missing | [`api-status.md`](api-status.md) |
