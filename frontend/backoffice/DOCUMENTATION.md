# Backoffice – Technical Documentation

Technical reference for the **Echoes' War backoffice**. It complements the [README](README.md): the README explains how to run and use the application, while this document explains **how it is built** and **how to change it**.

## Contents

1. [Overview](#1-overview)
2. [Architecture](#2-architecture)
3. [Module reference](#3-module-reference)
4. [Page lifecycle](#4-page-lifecycle)
5. [Session and authentication internals](#5-session-and-authentication-internals)
6. [Error handling](#6-error-handling)
7. [Validation rules](#7-validation-rules)
8. [HTML and CSS conventions](#8-html-and-css-conventions)
9. [How to extend the backoffice](#9-how-to-extend-the-backoffice)
10. [Build and deployment](#10-build-and-deployment)
11. [Known limitations](#11-known-limitations)

---

## 1. Overview

The backoffice is a small admin tool used by users with the `ROLE_ADMIN` role to manage game content through the **Management-Service** REST API:

- create **cards** (with an optional WebP artwork);
- create **packages** (booster packs, with their drawing rules);
- create a **new version of the rules** of an existing package.

Design choices:

| Choice | Reason |
| --- | --- |
| No framework, plain ES modules | The app is small (about 1,300 lines); there is nothing to gain from a framework runtime |
| **Vite** as dev server and bundler | Fast dev server, native ES modules, built-in SCSS support and a proxy to the backend |
| One configuration file (`js/config.js`) | Everything that depends on the backend is in one place |
| Multi-page app (one HTML file per page) | Simple navigation and no client-side router |
| Same-origin API calls through a dev proxy | No CORS problems and the refresh cookie works |
| Validation in pure functions | Easy to read, test and keep aligned with the backend |

Technology: HTML5, JavaScript (ES2022 modules), SCSS (`sass`), Vite 8. Node.js **20.19+** is required.

## 2. Architecture

### 2.1 Layers

```mermaid
flowchart TD
    subgraph Pages["Pages (HTML + js/pages)"]
        L[login.js]
        C[card.js]
        P[package.js]
    end
    subgraph Shared["Shared modules (js/)"]
        LAY[layout.js]
        FU[form-utils.js]
        VAL[validators.js]
        API[api.js]
        CFG[config.js]
    end
    BE[(Management-Service<br/>localhost:8080)]

    L --> API
    L --> FU
    C --> API
    C --> LAY
    C --> VAL
    C --> FU
    P --> API
    P --> LAY
    P --> VAL
    P --> FU
    LAY --> API
    FU --> CFG
    VAL --> CFG
    API --> CFG
    API -->|"fetch via Vite proxy"| BE
```

Rules of the architecture:

- **`config.js` imports nothing.** Every other module can import from it.
- **Only `api.js` talks to the network.** Pages never call `fetch` directly.
- **`validators.js` has no side effects and no DOM access.** It receives values and returns errors.
- **`form-utils.js` is the only module that touches form elements** (reading values, showing errors and notices).
- **Pages only orchestrate**: they wire the form events to the modules above.

### 2.2 Data flow of a form submission

```mermaid
sequenceDiagram
    actor U as Admin
    participant Pg as Page (card.js / package.js)
    participant FU as form-utils.js
    participant V as validators.js
    participant A as api.js
    participant S as Backend

    U->>Pg: submit
    Pg->>FU: readForm(form)
    FU-->>Pg: values
    Pg->>V: validate(values)
    V-->>Pg: errors
    alt errors found
        Pg->>FU: showErrors(form, errors)
    else valid
        Pg->>A: createCard / createPackage / updatePackage(values)
        A->>A: buildPayload (form names → backend names)
        A->>S: POST / PUT (Bearer token)
        alt success
            S-->>A: { message, data, errors }
            A-->>Pg: data
            Pg->>FU: showNotice('success', ...)
        else error
            S-->>A: status + errors
            A->>A: translated() (backend names → form names)
            A-->>Pg: ApiError
            Pg->>FU: showErrors + showNotice('error', ...)
        end
    end
```

### 2.3 Folder structure

```
frontend/
├── shared/                     Styles and fonts common to the whole frontend
└── backoffice/
    ├── index.html              Login page
    ├── card.html               Create card
    ├── package.html            Create package
    ├── update-package.html     Update package
    ├── vite.config.js          Dev server (port 5500, proxy) and build inputs
    ├── package.json            Scripts: dev, build, preview
    ├── assets/                 Static images (login background)
    ├── styles/                 SCSS (entry point: main.scss)
    └── js/
        ├── config.js
        ├── api.js
        ├── validators.js
        ├── form-utils.js
        ├── layout.js
        └── pages/              One script per HTML page
```

## 3. Module reference

### 3.1 `js/config.js`

Single configuration file. **When the backend changes, only this file should need to be edited.**

| Export | Type | Purpose |
| --- | --- | --- |
| `API_BASE_URL` | `string` | Prefix of every API call. Empty in development (same origin, forwarded by the Vite proxy) |
| `ENDPOINTS` | `object` | Paths of the backend endpoints. `cardImage(id)` is a function that builds the image path |
| `LOGIN` | `object` | Names of the login request fields (`email`, `password`) and of the token in the response (`accessToken`) |
| `ADMIN_ROLE` | `string` | Role required to use the backoffice (`ROLE_ADMIN`) |
| `UPDATE_PACKAGE_METHOD` | `string` | HTTP method used to update a package (`PUT`) |
| `FIELDS` | `object` | Maps **form field name → backend JSON name**, for `card`, `package` and `updatePackage` |
| `OPTION` | `object` | How to read the `value` and the `label` of an item of a backend list (used by selects) |
| `CREATED_CODE` | `function` | Reads the server-generated `code` from a creation response |
| `RULES` | `object` | Validation limits and feature flags (see [section 7](#7-validation-rules)) |

`FIELDS` is the **translation table** between the form and the API:

| Form field | Backend field |
| --- | --- |
| `cost` | `playCost` |
| `maxDeckCopies` | `maxCopyDeck` |
| `echoId` | `echoesId` |
| `cardCount` | `cardsPerPackage` |
| `guaranteedCommons` / `guaranteedRares` | `guaranteeCommonCards` / `guaranteeRareCards` |
| `legendaryCycle` | `cycleLength` |
| `creditCost` | `priceCredits` |
| `commonPercent` / `rarePercent` | `randomCommonThreshold` / `randomRareThreshold` |

A key removed from `FIELDS` is **not sent** to the server.

### 3.2 `js/api.js`

HTTP client and session handling.

**Exported functions**

| Function | Description |
| --- | --- |
| `login(email, password)` | Calls the login endpoint, stores the access token, then calls `/auth/me` and checks the role. If the user is not an admin the token is removed and a 403 `ApiError` is thrown |
| `signOut(expired = false)` | Calls the logout endpoint (fire and forget, `keepalive`), clears the token and redirects to `index.html`. With `expired = true` it also sets a flag so the login page can show "Sessione scaduta" |
| `requireAccess()` | To be called at the start of every protected page: redirects to the login if there is no token |
| `getToken()` | Returns the stored access token |
| `consumeSessionExpired()` | Returns `true` once if the login was reached because the session expired |
| `getList(name)` | Reads a backend list: `factions`, `schools`, `tiers`, `effects` or `packs` |
| `createCard(values)` | `POST` a new card |
| `uploadCardImage(id, file)` | `PUT` (multipart) the artwork of an existing card |
| `createPackage(values)` | `POST` a new package |
| `updatePackage(id, values)` | `PUT` a new version of the rules of package `id` |
| `errorMessage(error)` | Converts any error into a message for the user (see [section 6](#6-error-handling)) |
| `ApiError` | Error class with `status`, `message` and `fields` |

**Internal functions**

| Function | Description |
| --- | --- |
| `request(path, options, isRetry)` | Generic `fetch` wrapper. Adds the `Authorization` header, sends JSON or `FormData`, parses the `{ message, data, errors }` envelope and returns `data`. On 401 it tries to renew the session once |
| `renewSession()` | Gets a CSRF token, then calls the refresh endpoint with the refresh cookie. Concurrent calls share the same promise (`refreshInProgress`) |
| `buildPayload(map, values)` | Builds the backend JSON from the form values using a `FIELDS` map |
| `translated(map, call)` | Runs a write call and converts the per-field errors from backend names to form names |

**Payload rules applied by `buildPayload`**

- Select fields `echoId`, `schoolId`, `tierId`, `effectId` are sent as **numbers**, or `null` if empty.
- Empty `descriptionIt` / `descriptionEn` are sent as `null`.
- All other fields are sent as they are.

### 3.3 `js/validators.js`

Pure functions: they receive the form values and return an object `{ fieldName: message }`. An empty object means that everything is valid.

| Function | Description |
| --- | --- |
| `validateCard(values)` | Validation of the "Create card" form |
| `validatePackage(values, { update })` | Validation of the package forms. With `update: true` there are no name/description fields and `packageId` is required |

Private helpers: `isEmpty`, `checkNumber`, `checkImage`, `checkTexts`, `onlyErrors`.

### 3.4 `js/form-utils.js`

| Function | Description |
| --- | --- |
| `readForm(form)` | Reads all named fields. `number` inputs become numbers (`null` if empty), `file` inputs become a `File` (or `null`), other fields are trimmed strings |
| `showError(form, name, message)` | Shows or hides the error under one field and sets `aria-invalid` / `aria-describedby` |
| `showErrors(form, errors)` | Updates the errors of all fields and focuses the first invalid one |
| `enableLiveValidation(form, validator)` | After a field has been left (`focusout`), keeps its error updated while typing. Returns `{ touchAll, reset }` |
| `showNotice(type, text)` / `hideNotice()` | Shows or hides the success/error notice at the top of the page (`#notice`) |
| `fillSelect(select, items, labels)` | Fills a `<select>` from a backend list. An empty list keeps the select usable and shows an informative text |
| `setLoading(button, active)` | Disables the submit button and shows "Salvataggio…" while saving |

### 3.5 `js/layout.js`

`createLayout(activePage)` draws the header and the side menu in the `#header` and `#menu` containers, marks the current page with `aria-current="page"`, and wires the logout button and the mobile menu toggle. The menu is defined by the `MENU_ITEMS` array.

### 3.6 `js/pages/*`

| Script | Page | Responsibility |
| --- | --- | --- |
| `login.js` | `index.html` | Login form. Redirects to `card.html` if a token already exists |
| `card.js` | `card.html` | Loads the four selects, validates and saves the card, handles the artwork upload and its retry |
| `package.js` | `package.html`, `update-package.html` | Same script for both pages: the mode is chosen by `data-mode="create"` or `data-mode="update"` on the form |

## 4. Page lifecycle

### 4.1 Login (`index.html`)

1. If a token already exists, redirect to `card.html`.
2. If `consumeSessionExpired()` is `true`, show "Sessione scaduta: accedi di nuovo."
3. On submit: check that email and password are not empty → `login()` → redirect to `card.html`.

### 4.2 Protected pages

Every protected page starts with:

```js
requireAccess();          // no token → redirect to the login
createLayout('card.html'); // header + menu, current page highlighted
```

### 4.3 Create card

1. `loadSelects()` loads `factions`, `schools`, `tiers` and `effects` in parallel (`Promise.all`). Lists that fail to load are reported together in a single notice, and the other selects still work.
2. On submit the form is read, validated and, if valid, sent with `createCard()`.
3. If an artwork was chosen it is uploaded as a **second request** with `uploadCardImage()`, using the `id` returned by the creation.
4. Success: notice with the generated card code and the form is reset.

**Image upload failure and retry.** The card already exists when the upload fails, so the page stores it in `pendingCard` and changes the button to "Riprova caricamento immagine". While `pendingCard` is set, a submit **only retries the upload** and never creates the card again. This prevents duplicate cards. Reloading the page clears `pendingCard`.

### 4.4 Create and update package

- Create: validate → `createPackage()` → notice with the generated code → form reset.
- Update: `loadPackages()` fills the package select from `GET /private/packs`; on submit `updatePackage(packageId, values)` sends the new rules with `packageId` in the body.
- While the user types, `updateSummary()` shows the effective drawing probabilities for each random card:

  | Rarity | Probability |
  | --- | --- |
  | Common | `commonPercent` |
  | Rare | `rarePercent − commonPercent` |
  | Legendary | `100 − rarePercent` (computed by the server) |

## 5. Session and authentication internals

### 5.1 Stored data

| Where | Key | Content |
| --- | --- | --- |
| `sessionStorage` | `backoffice_token` | JWT access token (valid 15 minutes) |
| `sessionStorage` | `backoffice_session_expired` | Flag `'1'` to show the "session expired" message on the login |
| Cookie (set by the server, not readable by JavaScript) | `ECHOESWAR_REFRESH_TOKEN` | Refresh token (valid 7 days) |

The **password is never stored**. Using `sessionStorage` means the session ends when the tab is closed.

### 5.2 Automatic renewal

```mermaid
sequenceDiagram
    participant Pg as Page
    participant A as api.js
    participant S as Backend

    Pg->>A: request(path)
    A->>S: call with Bearer token
    S-->>A: 401
    A->>S: GET /auth/csrf (cookie)
    S-->>A: CSRF token
    A->>S: POST /auth/refresh (cookie + CSRF header)
    alt refresh ok
        S-->>A: new access token
        A->>A: save token
        A->>S: repeat the original call (once)
        S-->>A: response
        A-->>Pg: data
    else refresh failed
        A->>A: signOut(expired = true)
        A-->>Pg: ApiError 401
    end
```

Details:

- The original call is retried **only once** (`isRetry`), so there are no infinite loops.
- If several calls receive 401 at the same time, `renewSession()` returns the **same promise** to all of them: only one refresh is made.
- Calls made with `auth: false` (login, csrf, refresh) never trigger a renewal.
- Calls that need cookies use `credentials: 'include'`; all other calls use `credentials: 'omit'`.

## 6. Error handling

### 6.1 The `ApiError` class

```js
new ApiError(status, message, fields)
```

- `status`: HTTP status code, or `0` when the server cannot be reached.
- `message`: message sent by the server (`message` or `error` of the response).
- `fields`: per-field errors `{ field: message }`. `translated()` converts the keys from backend names to **form field names**, so each message appears under the right field.

### 6.2 Messages shown by `errorMessage()`

| Status | Message (Italian, as shown to the user) |
| --- | --- |
| `0` | Server non raggiungibile. Controlla che il backend sia avviato… |
| `400` | The server message, or "Dati non validi." |
| `401` | Sessione scaduta: accedi di nuovo. |
| `403` | Non hai i permessi di amministratore. |
| `404` | The server message, or "Elemento non trovato…" |
| `409` | The server message, or "Le regole del pacchetto non sono valide." |
| other | The server message, or "Errore del server (status)." |
| not an `ApiError` | Si è verificato un errore imprevisto. |

All user-facing text is in Italian; code and comments are in English.

## 7. Validation rules

The validators and the server must always agree. The limits live in `RULES` (`js/config.js`).

### 7.1 `RULES` values

| Key | Value | Meaning |
| --- | --- | --- |
| `maxDeckCopies` | `3` | Maximum copies of a card in a deck |
| `maxStat` | `127` | Maximum attack and defense (byte type on the server) |
| `minCost` / `maxCost` | `1` / `10` | Play cost, database constraint `chk_cards_play_cost` |
| `maxPackageCredits` | `10000` | Maximum package cost in credits |
| `maxName` | `150` | Maximum length of a name |
| `maxDescription` | `5000` | Maximum length of a description |
| `maxImageBytes` | `5 MB` | Maximum artwork size |
| `imageType` | `image/webp` | The only accepted image format |
| `requireSelects` | `true` | Echo, School and Tier are required |
| `requirePercentages` | `true` | Common and rare percentages are required |
| `optionalEffect` | `true` | A card may have no effect (`effectId` is not `@NotNull` in the backend) |

### 7.2 Card

| Field | Rule |
| --- | --- |
| `nameIt`, `nameEn` | Required, at most `maxName` characters |
| `descriptionIt`, `descriptionEn` | Optional, at most `maxDescription` characters |
| `attack`, `defense` | Integer, `0` to `maxStat` |
| `cost` | Integer, `minCost` to `maxCost` |
| `maxDeckCopies` | Integer, `1` to `maxDeckCopies` |
| `artFile` | Optional; WebP only; at most `maxImageBytes` |
| `echoId`, `schoolId`, `tierId` | Required (if `requireSelects`) |
| `effectId` | Required only if `optionalEffect` is `false` |

### 7.3 Package

| Field | Rule |
| --- | --- |
| `nameIt`, `nameEn` | Required, at most `maxName` characters (create only) |
| `descriptionIt`, `descriptionEn` | Optional (create only) |
| `packageId` | Required (update only) |
| `cardCount` | Integer ≥ 1 |
| `guaranteedCommons`, `guaranteedRares` | Integers ≥ 0; their **sum must be lower than** `cardCount` |
| `legendaryCycle` | Integer ≥ 1 |
| `creditCost` | Integer, `1` to `maxPackageCredits` |
| `commonPercent` | Integer `0`–`100`, required (if `requirePercentages`) |
| `rarePercent` | Integer `1`–`100`, required (if `requirePercentages`) |
| Percentages together | `commonPercent` ≤ `rarePercent` |

Note that `rarePercent` must be **at least 1**, in addition to the `common ≤ rare ≤ 100` rule.

## 8. HTML and CSS conventions

### 8.1 HTML contract between pages and scripts

The scripts rely on these conventions. If a page does not follow them, errors will not appear.

| Element | Convention |
| --- | --- |
| Form fields | Each `<input>`, `<select>` or `<textarea>` has a `name` equal to the key used in `validators.js` and `FIELDS` |
| Error boxes | `<p class="error" data-error="fieldName" hidden></p>`, next to each field. `showError()` looks it up by `data-error` |
| Notice | A single `<div id="notice" class="notice" role="status" hidden></div>` per page |
| Layout containers | `<header id="header">` and `<nav id="menu">` on protected pages |
| Package forms | `<form data-mode="create">` or `data-mode="update">` |
| Card form | `<form id="card-form">` |
| Summary | `<p id="summary" aria-live="polite">` for the probabilities (package pages) |
| Scripts | `<script type="module" src="js/pages/xxx.js">` at the end of the body |
| Forms | `novalidate`: validation is done by `validators.js`, not by the browser |

### 8.2 Accessibility

- Errors are linked to their field with `aria-describedby` and `aria-invalid`.
- The first invalid field receives the focus after a failed submit.
- Notices use `role="status"`; the probability summary uses `aria-live="polite"`.
- The mobile menu button updates `aria-expanded`; the active menu item has `aria-current="page"`.

### 8.3 Styles

- `styles/main.scss` is the entry point: it imports `shared/styles/main` and the partials `_layout`, `_forms` and `_login`.
- Colors, fonts, spacing and breakpoints come from `frontend/shared/styles/`. **Do not define colors or fonts locally.**
- Typography variables are imported from `shared/styles/typography-vars`.
- Styles are written **mobile first**, with the `bp.$bp-tablet` and `bp.$bp-desktop` breakpoints.

| Partial | Contents |
| --- | --- |
| `_layout.scss` | `.shell`, `.menu` (a drawer on mobile, a side column from the tablet breakpoint), `.header`, `.logo`, `.menu-toggle`, `.content` |
| `_forms.scss` | `.card`, `.field`, `.field-pair`, `.error`, `.note`, `.btn`, `.notice` |
| `_login.scss` | Login page with the background image |

## 9. How to extend the backoffice

### 9.1 Add a page to the menu

1. Create the HTML file (copy `card.html` or `package.html` as a starting point).
2. Create `js/pages/my-page.js` starting with `requireAccess()` and `createLayout('my-page.html')`.
3. Add one line to `MENU_ITEMS` in `js/layout.js`:
   ```js
   ['my-page.html', 'My page'],
   ```
4. Add the page to `build.rollupOptions.input` in `vite.config.js`. Without this it works in development but is missing from the production build.

### 9.2 Add a field to a form

1. Add the `<input>` with its `name` and a `<p class="error" data-error="name" hidden>` to the HTML.
2. Add the mapping `formName: 'backendName'` to the right object in `FIELDS` (`js/config.js`).
3. Add its rule to `validateCard` or `validatePackage` in `js/validators.js`, and its limit to `RULES` if needed.
4. If the field is a select with a numeric id, add its name to `ID_FIELDS` in `js/api.js`; if it is an optional text, add it to `OPTIONAL_TEXT_FIELDS`.

### 9.3 The backend renames a field or an endpoint

Edit only `js/config.js`: the right entry of `FIELDS` or `ENDPOINTS`. The form, the validators and the error translation keep working because they use form names.

### 9.4 Add a new list-based select

1. Add the endpoint to `ENDPOINTS`.
2. Add `{ field, list, label }` to the `SELECTS` array in `js/pages/card.js`.
3. Add the new list name to the `getList` JSDoc, and its form field to `ID_FIELDS` if it is a numeric id.

### 9.5 Allow another admin role or method

`ADMIN_ROLE` and `UPDATE_PACKAGE_METHOD` in `js/config.js` are the single place to change.

## 10. Build and deployment

| Command | Result |
| --- | --- |
| `npm run dev` | Dev server at `http://localhost:5500` (`strictPort`: it fails instead of using another port) with a proxy `/api` → `http://localhost:8080` |
| `npm run build` | Production build in `dist/` (4 HTML pages as separate entries) |
| `npm run preview` | Serves `dist/` locally |

The `dist/` and `node_modules/` folders are ignored by Git.

**Important:** the proxy exists only in the Vite dev server. A production deployment must either:

- serve the backoffice and the API from the **same origin** through a reverse proxy; or
- set `API_BASE_URL` to the backend URL and add the backoffice origin to `CORS_ALLOWED_ORIGINS` in the backend. In that case, check that the refresh cookie is also valid across origins.

## 11. Known limitations

- **Update package does not load the current values.** The administrator must fill in all the composition fields and the percentages again.
- **Package name and description cannot be changed** from the backoffice.
- **No list, edit or delete screens** for cards and packages: only creation (and package rules update).
- **The access token is stored in `sessionStorage`**, so it is readable by any script running on the same origin. The refresh token, instead, is in a cookie the page cannot read.
- **No email verification page.** The backend verification link points to a `/verify-email` page that the backoffice does not have (see the README for the workaround).
- **No automated tests.** The validators are pure functions and are good candidates for the first unit tests.
- **Texts are in Italian only**, with no translation mechanism.
