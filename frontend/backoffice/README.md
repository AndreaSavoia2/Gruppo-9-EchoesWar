# Backoffice – Echoes' War

Administration interface for the card game **Echoes' War**. It lets a user with the `ROLE_ADMIN` role create cards, create packages and update the rules of existing packages, by talking to the **Management-Service** (backend, port 8080).

It is a static web application (HTML + JavaScript modules + SCSS), with no framework, built with **Vite**. Code and comments are in English; the texts shown to the user are in Italian.

## 1. Requirements

- **Node.js 20.19 or higher** (required by Vite 8).
- **Backend running** at `http://localhost:8080` (see the backend README: `docker compose up --build`).
- An **administrator user** to log in (see section 8).

## 2. Quick start

From the `frontend/backoffice/` folder (it also needs `frontend/shared/`, which is part of the repository):

```bash
npm install
npm run dev
```

This opens `http://localhost:5500` with the login page.

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server with a proxy to the backend (port 5500) |
| `npm run build` | Generates the production build in `dist/` |
| `npm run preview` | Serves the output of `build` locally |

## 3. Folder structure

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

The backoffice **does not have its own copy** of `shared/`: it uses `frontend/shared/` through `@use "../../shared/styles/main"` in `styles/main.scss`. `vite.config.js` allows the dev server to serve the fonts from that folder (`server.fs.allow`). The dev server runs on port **5500** and `strictPort` is enabled: if the port is already in use, Vite stops with an error instead of switching to another port.

## 4. Configuration

Everything that depends on the backend is in **`js/config.js`**. When the backend changes (new endpoints, field names), only this file needs to be updated.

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

## 5. Authentication and session

1. **Login** (`POST /api/v1/auth/login`) with email and password. The server returns a JWT *access token* and sets a *refresh* cookie (`ECHOESWAR_REFRESH_TOKEN`).
2. Right after, `GET /api/v1/auth/me` is called and the code checks that `role === 'ROLE_ADMIN'`. If not, access is denied.
3. The access token is stored in `sessionStorage` (key `backoffice_token`) and sent as `Authorization: Bearer <token>`. **It lasts 15 minutes.**
4. If a call returns **401**, the backoffice renews the token on its own: it requests the CSRF token (`GET /auth/csrf`) and calls `POST /auth/refresh` with the refresh cookie (valid for 7 days). Then it repeats the original call. If the renewal fails, it goes back to the login with the message "Sessione scaduta" (session expired).
5. **Logout** calls `POST /auth/logout` (revokes the refresh token on the server) and clears the session.

The **password is never stored** in the browser.

Login error messages:

| Response | Message shown |
| --- | --- |
| 401 | Email o password non corrette (wrong email or password) |
| 403 | L'utente non ha i permessi di amministratore (the user has no administrator permissions) |
| Network (status 0) | Server non raggiungibile (server unreachable) |

## 6. Pages

All pages except the login require an active session (`requireAccess()` redirects to the login if the token is missing). The menu is defined in `js/layout.js`: to add a section you only need one line in `MENU_ITEMS` and an HTML page, which must also be added to `vite.config.js`.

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

## 7. Backend endpoints used

All under `/api/v1` (defined in `ENDPOINTS` in `js/config.js`):

| Use | Method and path |
| --- | --- |
| Login | `POST /auth/login` |
| CSRF token | `GET /auth/csrf` |
| Session renewal | `POST /auth/refresh` |
| Logout | `POST /auth/logout` |
| Current user | `GET /auth/me` |
| Echo, School, Tier, Effect lists | `GET /private/factions`, `/private/schools`, `/private/tiers`, `/private/effects` |
| Package list | `GET /private/packs` |
| Create card | `POST /private/cards` |
| Card image | `PUT /private/cards/{id}/image` (multipart, field `file`) |
| Create package | `POST /private/packages` |
| Update package | `PUT /private/packages/pull-rules` |

Server responses have the shape `{ message, data, errors }`. Per-field errors (`errors`) are translated to the form's field names and appear under the right field.

## 8. Creating a test administrator user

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

## 9. Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| "Server non raggiungibile" (server unreachable) | Backend is down, or `npm run dev` is not running (the proxy is needed) |
| "Email o password non corrette" (401) | Wrong credentials or account not yet active |
| "L'utente non ha i permessi di amministratore" (403) | The user has `ROLE_USER`: set `role_id = 2` |
| The Echo/School/Tier/Effect lists are empty | The backend is not responding or the user is not an admin; check the browser console. The alert lists all the lists that failed to load |
| Error on the card cost | The cost must be between 1 and 10 |
| "Sessione scaduta" (session expired) after a while | The refresh failed (cookie expired after 7 days) or the backend was restarted |
| `Port 5500 is already in use` when running `npm run dev` | Another program is using port 5500 (`strictPort` is on): close it and try again |

## 10. Notes for developers

- Work only in `frontend/backoffice/`. For `frontend/shared/`, notify the others first.
- Branches: `fe-backoffice/work-name`. Pull Requests go **to `frontend`**, never to `main` (see `frontend/GIT_RULES.md`).
- Common styles (fonts, reset, typography, colors, spacing, breakpoints) come from `frontend/shared/styles/`; the backoffice's own styles are in `styles/`. Write mobile first, with the `bp.$bp-tablet` / `bp.$bp-desktop` breakpoints (in em) and without colors or fonts defined locally.
- Code and comments in English, as in website and game-app.
- The validations in `js/validators.js` and the limits in `RULES` (`js/config.js`) must stay aligned with the backend checks.
