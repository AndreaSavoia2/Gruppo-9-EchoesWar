# Echoes' War – Backoffice

| Field | Value |
| --- | --- |
| Part | backoffice |
| Author | Leonardo Ore Ojeda, [@leonardoEliel](https://github.com/AndreaSavoia2/Gruppo-9-EchoesWar/pulls?q=is%3Apr+state%3Aopen+author%3AleonardoEliel) |
| Repo / folder | `frontend/backoffice/` |
| Last updated | 2026-12-09 |
| Status | In progress — missing: Accessibility, Performance, Screenshots, JSDoc (see sections 9, 11, 12, 13) |

## 1. What it is

- Administration interface for the card game **Echoes' War**. It lets an administrator create cards, create packages and update the rules of existing packages, by talking to the **Management-Service** (backend, port 8080).
- Intended for **administrators only** (users with the `ROLE_ADMIN` role).
- Languages: the code and comments are in English; the texts shown to the user are in **Italian** only (no language switch).

## 2. Technologies

- **Vite 8**: dev server, proxy to the backend and production build (multi-page).
- **Sass (SCSS)**: styles, built on top of `frontend/shared/styles/`.
- **Vanilla JavaScript (ES modules)**: no framework, since the app has only four simple pages.
- **HTML**: one static page per section.
- **Fetch API**: HTTP client in `js/api.js`, with automatic token renewal.

## 3. Getting started

### Prerequisites

- **Node.js 20.19 or higher** (required by Vite 8).
- **Backend running** at `http://localhost:8080` (see the backend README: `docker compose up --build`).
- An **administrator user** to log in (see "Creating a test administrator user" below).

### Installation

From the `frontend/backoffice/` folder (it also needs `frontend/shared/`, which is part of the repository):

```bash
npm install
```

### Available commands

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on port 5500, with a proxy to the backend |
| `npm run build` | Generates the production build in `dist/` |
| `npm run preview` | Serves the output of `build` locally |

### Development port

The dev server runs on `http://localhost:5500` and `strictPort` is enabled: if the port is already in use, Vite stops with an error instead of switching to another port. The port is fixed because the backend configuration (CORS, cookies) refers to it.

### Environment variables

Not applicable: the backoffice does not use a `.env` file. Everything that depends on the backend is in `js/config.js`:

| Name | Where | Purpose | Example |
| --- | --- | --- | --- |
| `API_BASE_URL` | `js/config.js` | Base URL of the backend. Empty in development, so calls go to the same origin and the Vite proxy forwards them | `''` |

### Testing the connection with the backend

1. Start the backend (`docker compose up --build` in the backend folder).
2. Run `npm run dev` in `frontend/backoffice/`: it opens `http://localhost:5500` with the login page.
3. Log in with an administrator user. If the lists in the forms (Echo, School, Tier, Effect) are populated, the connection works.

### Creating a test administrator user

A normal registration always creates a `ROLE_USER` user waiting for email confirmation. To get an admin locally:

1. **Register the user** from the backend's Swagger, `POST /api/v1/auth/register`:
   ```json
   { "username": "admin.test", "email": "admin@example.com", "password": "CorrectHorseBattery1!" }
   ```
2. **Activate and promote it** from the backend's `backend` folder (change the email to yours):
   ```bash
   docker compose exec postgres psql -U echoeswar -d echoeswar -c "UPDATE users SET role_id = 2, account_status = 'ACTIVE', email_verified_at = now() WHERE LOWER(email) = LOWER('admin@example.com');"
   ```
   It must answer `UPDATE 1`. (`role_id = 2` is `ROLE_ADMIN`.)

Alternatively, you can confirm the account from the link in the email, which locally arrives in **Mailpit** (`http://localhost:8025`). The link points to a `/verify-email` page that the backoffice does not have: copy the token and open `http://localhost:5500/api/v1/auth/verify-email?token=TOKEN`. You still need to set `role_id = 2` afterwards.

## 4. Folder structure

```
frontend/
├── shared/                     Styles and fonts common to the whole frontend (see shared/styles/README.md)
└── backoffice/
    ├── index.html                  Login page
    ├── card.html                   Create card
    ├── package.html                Create package
    ├── update-package.html         Update package
    ├── vite.config.js              Vite configuration (pages + proxy)
    ├── styles/
    │   ├── main.scss               Entry point: imports shared/styles/main and the partials below
    │   ├── _layout.scss            Shell, menu, header
    │   ├── _forms.scss             Cards, fields, buttons, alerts
    │   └── _login.scss             Login page
    ├── assets/echoes-war.jpg       Login background image
    └── js/
        ├── config.js               Everything that depends on the backend (URL, endpoints, fields, rules)
        ├── api.js                  HTTP client, login, session, token renewal
        ├── validators.js           Form validation rules
        ├── form-utils.js           Form reading, errors under the fields, alerts, selects
        ├── layout.js               Header and menu of the protected pages
        └── pages/
            ├── login.js
            ├── card.js
            └── package.js          Handles both "Create" and "Update" package
```

## 5. Pages

All pages except the login require an active session (`requireAccess()` redirects to the login if the token is missing). The backoffice is available in Italian only and is not indexed by search engines.

| Page | Italian URL | English URL | Indexed |
| --- | --- | --- | --- |
| Login | `/index.html` | Not applicable | No |
| Create card | `/card.html` | Not applicable | No |
| Create package | `/package.html` | Not applicable | No |
| Update package | `/update-package.html` | Not applicable | No |

The menu is defined in `js/layout.js`: to add a section you only need one line in `MENU_ITEMS` and an HTML page, which must also be added to `vite.config.js`.

### Create card (`card.html`)

Fields and rules (they must match the server's rules):

| Field | Rule |
| --- | --- |
| Name IT / EN | Required, max 150 characters |
| Description IT / EN | Optional, max 5000 characters (sent as `null` if empty) |
| Attack, Defense | Integers from 0 to 127 |
| Cost | Integer from **1 to 10** (database constraint `chk_cards_play_cost`) |
| Maximum copies in the deck | Integer from 1 to 3 |
| Artwork | Optional, **WebP** only, max 5 MB |
| Echo, School, Tier | Required, chosen from lists loaded from the backend |
| Effect | Optional (`effectId` is not `@NotNull` in the backend): the first option is "Nessun effetto" (no effect) and `null` is sent. With `RULES.optionalEffect = false` in `config.js` it becomes required again |

The **card code** (e.g. `DOM01`) is generated by the server.

The artwork is a **second step**: the card is created first (`POST /cards`), then the file is uploaded (`PUT /cards/{id}/image`). If the image upload fails, the card already exists: the button becomes "Riprova caricamento immagine" (retry image upload) and you can retry by choosing the file again, without creating duplicates.

### Create package (`package.html`)

| Field | Rule |
| --- | --- |
| Name IT / EN | Required, max 150 characters |
| Description IT / EN | Optional |
| Number of cards | Integer ≥ 1 |
| Guaranteed commons, guaranteed rares | Integers ≥ 0; their sum must be **lower than** the number of cards |
| Legendary cycle | Integer ≥ 1 |
| Cost in credits | Integer from 1 to 10000 |
| Common percentage, rare percentage | Cumulative thresholds 0–100, with **common ≤ rare ≤ 100** |

The percentages are cumulative thresholds: the legendary one is calculated by the server (`100 − rare`). A summary with the effective probabilities appears below the form. The code (e.g. `PACK_01`) is generated by the server.

### Update package (`update-package.html`)

Creates a **new version of the rules** of an existing package (`PUT /packages/pull-rules`, with `packageId` in the body). Name and description cannot be changed and the current values are **not loaded**: all the composition fields and the percentages must be filled in.

## 6. Backend connection

### Endpoints used

All under `/api/v1` (defined in `ENDPOINTS` in `js/config.js`). See the backend's own Swagger UI for the full contract.

| Use | Method and path | Access |
| --- | --- | --- |
| Login | `POST /auth/login` | Public |
| CSRF token | `GET /auth/csrf` | Public |
| Session renewal | `POST /auth/refresh` | Refresh cookie + CSRF |
| Logout | `POST /auth/logout` | Token |
| Current user | `GET /auth/me` | Token |
| Echo, School, Tier, Effect lists | `GET /private/factions`, `/private/schools`, `/private/tiers`, `/private/effects` | Token (admin) |
| Package list | `GET /private/packs` | Token (admin) |
| Create card | `POST /private/cards` | Token (admin) |
| Card image | `PUT /private/cards/{id}/image` (multipart, field `file`) | Token (admin) |
| Create package | `POST /private/packages` | Token (admin) |
| Update package | `PUT /private/packages/pull-rules` | Token (admin) |

### Backend URL and proxy

In development `API_BASE_URL` is an **empty string** (`''`): calls go to `/api/...` on the same origin as the backoffice (`localhost:5500`) and the **Vite proxy** (`vite.config.js`) forwards them to `http://localhost:8080`.

```js
// js/config.js
export const API_BASE_URL = '';
```

Advantages: no CORS issues, and the session cookie works because everything goes through the same origin. The proxy also removes the `origin` header before forwarding the request.

> If the backoffice is ever served from a different domain, the Vite proxy will no longer exist: you will need a reverse proxy on the same origin, or set `API_BASE_URL` to the backend URL and add the origin to `CORS_ALLOWED_ORIGINS` in the backend.

### Field maps

`FIELDS` links the field name in the form to the name in the backend JSON (e.g. `cost` → `playCost`, `echoId` → `echoesId`). A key removed from there is not sent to the server.

### Authentication and session

1. **Login** (`POST /api/v1/auth/login`) with email and password. The server returns a JWT *access token* and sets a *refresh* cookie (`ECHOESWAR_REFRESH_TOKEN`).
2. Right after, `GET /api/v1/auth/me` is called and the code checks that `role === 'ROLE_ADMIN'`. If not, access is denied.
3. The access token is stored in `sessionStorage` (key `backoffice_token`) and sent as `Authorization: Bearer <token>`. **It lasts 15 minutes.**
4. If a call returns **401**, the backoffice renews the token on its own: it requests the CSRF token (`GET /auth/csrf`) and calls `POST /auth/refresh` with the refresh cookie (valid for 7 days). Then it repeats the original call. If the renewal fails, it goes back to the login with the message "Sessione scaduta" (session expired).
5. **Logout** calls `POST /auth/logout` (revokes the refresh token on the server) and clears the session.

The **password is never stored** in the browser.

### Error handling and loading

Server responses have the shape `{ message, data, errors }`. Per-field errors (`errors`) are translated to the form's field names and appear under the right field. General errors appear in an alert.

Login error messages:

| Response | Message shown |
| --- | --- |
| 401 | Email o password non corrette (wrong email or password) |
| 403 | L'utente non ha i permessi di amministratore (the user has no administrator permissions) |
| Network (status 0) | Server non raggiungibile (server unreachable) |

If one or more lists (Echo, School, Tier, Effect) fail to load, an alert lists all the lists that failed.

### Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| "Server non raggiungibile" (server unreachable) | Backend is down, or `npm run dev` is not running (the proxy is needed) |
| "Email o password non corrette" (401) | Wrong credentials or account not yet active |
| "L'utente non ha i permessi di amministratore" (403) | The user has `ROLE_USER`: set `role_id = 2` |
| The Echo/School/Tier/Effect lists are empty | The backend is not responding or the user is not an admin; check the browser console |
| Error on the card cost | The cost must be between 1 and 10 |
| "Sessione scaduta" (session expired) after a while | The refresh failed (cookie expired after 7 days) or the backend was restarted |
| `Port 5500 is already in use` when running `npm run dev` | Another program is using port 5500 (`strictPort` is on): close it and try again |

## 7. Use of shared/

- **`shared/styles`**: the backoffice does **not have its own copy** of `shared/`. `styles/main.scss` imports it with `@use "../../shared/styles/main"` and gets fonts, reset, typography, colors, spacing and breakpoints (`bp.$bp-tablet` / `bp.$bp-desktop`). `vite.config.js` allows the dev server to serve the fonts from that folder (`server.fs.allow`).
- **`shared/assets`**: Not applicable, nothing is imported from there.
- **Not shared**: the login background image (`assets/echoes-war.jpg`) lives in the backoffice because it is used only there. The styles for the shell, forms and login (`_layout.scss`, `_forms.scss`, `_login.scss`) are specific to the backoffice and use no locally defined colors or fonts.

## 8. Choices and reasons

| Choice | Reason |
| --- | --- |
| No framework (vanilla JS + Vite) | Four simple pages with forms: a framework would add complexity without a real benefit |
| Empty `API_BASE_URL` + Vite proxy | Same origin as the backend: no CORS issues, and the refresh cookie works |
| Token in `sessionStorage`, password never stored | The session ends when the tab is closed; the refresh cookie is `HttpOnly`, managed by the server |
| Automatic renewal on 401 | The access token lasts only 15 minutes: the administrator is not sent back to the login while working |
| Backend-dependent values only in `js/config.js` | A change in the backend (endpoints, field names, rules) needs an edit in one file only |
| Optional effect (`RULES.optionalEffect = true`) | `effectId` is not `@NotNull` in the backend; the flag makes it required again if the rules change |
| Cost from 1 to 10 | It follows the database constraint `chk_cards_play_cost` |
| Image upload as a second step with retry | The backend creates the card first and then accepts the file; a retry avoids duplicate cards |
| Update package without loading current values | The backend creates a new version of the rules: the administrator rewrites the full composition on purpose |
| `strictPort` on port 5500 | Avoids silently moving to another port, which would break cookies and the backend configuration |
| Mobile-first styles | Same approach as website and game-app, using the shared breakpoints (in em) |

## 9. Accessibility

Not done for this delivery.

## 10. SEO

The backoffice is a private tool and must not appear in search results: pages are not meant to be indexed. On-page SEO, `sitemap.xml` and structured data are **not applicable**, since this is an internal admin tool.

## 11. Performance

Not measured for this delivery.

| Page | Performance | Accessibility | Best Practices | SEO | Date |
| --- | --- | --- | --- | --- | --- |
| Login | – | – | – | – | – |
| Create card | – | – | – | – | – |
| Create package | – | – | – | – | – |
| Update package | – | – | – | – | – |

## 12. Screenshots

Not produced for this delivery.

## 13. JSDoc

The code has JSDoc-style comments throughout `js/` (purpose, `@param`, `@returns`). The generated HTML version has not been produced for this delivery.

## 14. Known limits and future work

- **Update package does not load the current values**: the backend has no endpoint to read the rules of a package, so every field must be filled in again.
- **Name and description of a package cannot be edited**: the backend only supports a new version of the pull rules.
- **No edit or delete of cards**: the backoffice only creates them.
- **Email verification page missing**: the link in the email points to `/verify-email`, which the backoffice does not have (see section 3 for the workaround).
- **Production deployment**: the Vite proxy exists only in development; a reverse proxy on the same origin is needed (see section 6).
- **Accessibility, Performance, Screenshots and the generated JSDoc** (sections 9, 11, 12, 13) are left for a future iteration.
