# README Echoes' War - game-app

[Italiano](README.md) · **English**

## Header

| Field | Value |
|---|---|
| Part | game-app |
| Author | Flavio Ricci, @just-flavio |
| Repo / folder | `frontend/game-app` |
| Last update | 9 December 2026 |
| Status | complete |

---

## 1. What it is

- The game platform of Echoes' War: this is where the player logs in, plays matches, manages the collection and the decks, opens packs, trades cards and challenges friends.
- It is for **registered players**. Only the access pages (log in, sign up, email confirmation, forgot password) are open to everybody.
- Languages: **Italian** (default) and **English**. The language comes from the static website with `?lang=en`, or it can be chosen in Profile → Language, and it stays saved in the browser.

## 2. Technologies

| Technology | Version | Why |
|---|---|---|
| React | 19 | pages made of components, reused in many screens (card, top bar, modals) |
| React Router | 8 | one address for every page, including the browser "back" button |
| Vite | 8 | fast start in development and build for production |
| Sass (SCSS) | 1.108 | styles with the variables of `frontend/shared` and the BEM convention |
| oxlint | 1.90 | code check (`npm run lint`) |

Choices that are not obvious from `package.json`:
- **No library for graphics, animations or global state**: the animations (pack opening, battle) are plain CSS, the shared state uses React Context.
- **No library for translations**: a small `t()` function with two text files (see section 8).
- **Pages loaded only when they are opened** (`React.lazy`): the initial JS file goes from 525 KB to 245 KB.

## 3. Getting started

**Requirements:** Node.js 20.19 or newer (required by Vite 8), the backend started with Docker (see `backend/README.md` in the `backend` branch).

**Installation:**

```bash
npm install
```

**Commands:**

| Command | What it does |
|---|---|
| `npm run dev` | starts the app in development on `http://localhost:5173` |
| `npm run build` | creates the production version in the `dist/` folder |
| `npm run preview` | opens the `dist/` version, to try it as it is in production (same port 5173) |
| `npm run lint` | checks the code with oxlint |

**Fixed port 5173:** the static website has the "Log in" / "Sign up" links to `http://localhost:5173/login?lang=...`, and the backend writes the same address in the emails (account confirmation, forgot password). If the port is busy Vite stops instead of changing it, so the links do not break (`strictPort` in `vite.config.js`).

**Environment variables:** copy `.env.example`, rename it `.env` and fill it in. The `.env` file must never go on GitHub.

| Variable | What it is for | Example |
|---|---|---|
| `VITE_API_URL` | backend address (it ends with `/api/v1`) | `http://localhost:8080/api/v1` |
| `VITE_SITE_URL` | static website address, for the Terms and Privacy links in the sign up page | `http://localhost:3000/` |

**Trying the connection with the other parts:**
1. Backend started (Docker), with the app among the allowed origins: `CORS_ALLOWED_ORIGINS=http://localhost:5173` in the backend `.env`.
2. Static website started (`npm run dev` in `frontend/website`, port 3000).
3. Game-app started (`npm run dev` here, port 5173).
4. From the website, click "Log in": the game-app login opens in the same language as the website.
5. Sign up: the confirmation email can be read on Mailpit (`http://localhost:8025`) and its link goes back to the game-app (`/verify-email?token=...`).

## 4. Folder structure

```
game-app/
  index.html        the single page of the app (title, meta description, preconnect)
  vite.config.js    fixed port 5173 and permission to read frontend/shared
  .env.example      template of the environment variables
  public/
    icons/          icons of the app (menu, arrows, Echoes)
    images/         backgrounds, pack, card back and deck pile (WebP)
    robots.txt      what search engines can look at (section 10)
    sitemap.xml     the public pages (section 10)
  src/
    api/            backend calls, one file per section (client.js = common base and token)
    components/     reusable components, each with its own .scss
      card/         the game card drawn in layers
      collection/, decks/, friends/, match/, packs/, replay/, trades/   components of each section
    context/        user data shared by the whole app
    data/           fixed data (menu, rules, rarities, zones of the card frame)
    hooks/          reusable hooks (connection, countdown, actions on requests)
    i18n/           Italian and English texts and the t() function
    pages/          one page per screen, each with its own .scss
    styles/         main style, base, animations and app-only variables
    utils/          helper functions (dates, language, password...)
  docs/
    how-it-works.md   how the app works inside: start, pages, server, token, errors (in Italian: come-funziona.md)
    api-status.md     what is connected to the backend and what is missing
    login.md          how log in, sign up and the token work
    project-map.md    what every part of the project and every file is for
    translations.md   how the Italian / English texts work
    screenshots/      pictures of every page, mobile and desktop (section 12)
    lighthouse.zip    Lighthouse reports of every page (section 11)
    jsdoc/            HTML JSDoc, to open in the browser (section 13)
```

## 5. Pages and routes

The pages have **the same address in Italian and in English**: English is chosen with `?lang=en` (e.g. `/login?lang=en`) or by choosing the language in the Profile.

**Public pages**

| Page | URL | Indexed |
|---|---|---|
| Log in | `/login` | yes |
| Sign up | `/register` | yes |
| Email confirmation (also expired or already used link) | `/verify-email?token=...` | no |
| Forgot password | `/forgot-password` | no |
| New password | `/reset-password?token=...` | no |

**Pages after log in** (none of them is indexed)

| Page | URL |
|---|---|
| Home | `/` |
| First log in (choice of the starter deck) | `/welcome` |
| Play | `/play` |
| Random match: deck choice | `/play/random` |
| Opponent search | `/play/search/:id` |
| Challenge a friend: friend choice | `/play/friend` |
| Challenge a friend: deck choice | `/play/friend/:userId` |
| Waiting for the friend's answer | `/challenge/:id` |
| Match result | `/match/:id` |
| Match details | `/match/:id/details` |
| Animated battle | `/match/:id/battle` |
| Replay | `/match/:id/replay` |
| Collection | `/collection` |
| Card detail | `/collection/card/:id` |
| Packs | `/collection/packs` |
| Decks | `/collection/decks` |
| Create deck: choice of the Echoes | `/collection/decks/new` |
| Create deck: choice of the cards | `/collection/decks/new/cards` |
| Edit deck | `/collection/decks/:id` |
| Trades | `/trades` |
| New trade proposal | `/trades/new` |
| Trade confirmation | `/trades/:id` |
| Friends | `/friends` |
| Requests (friendships and received challenges) | `/requests` |
| Accept a challenge: deck choice | `/requests/:id/deck` |
| Shop | `/shop` |
| Profile | `/profile` |
| Account data | `/profile/data` |
| Change password | `/profile/password` |
| Language | `/profile/language` |
| Echo Trials (missions) | `/missions` |
| Match history | `/history` |
| Any other address | "Coming soon" page |

## 6. Connection to the backend

The full path of a request, from the click to the server, is explained in [`docs/how-it-works.md`](docs/how-it-works.md).

- **Endpoints used:** the full list, page by page, is in [`docs/api-status.md`](docs/api-status.md). All the paths start with `/api/v1`. The backend Swagger documentation is at `http://localhost:8080/swagger-ui.html` while the backend is running.
- **Public:** `/auth/login`, `/auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/password-reset/*`, `/auth/csrf`, `/auth/refresh`, `/public/catalogs`.
- **With log in:** all the others. The app sends the JWT token in the `Authorization: Bearer ...` header.
- **Real time:** WebSocket `/private/notifications/ws` for new friend requests, challenges and trade proposals (`src/api/notifications.js`): the menu dot and the lists update straight away. Details in [`docs/how-it-works.md`](docs/how-it-works.md).
- **Token:** it lasts 15 minutes. When it expires, the app asks for a new one by itself with the refresh cookie and repeats the request. If it cannot be renewed, it goes back to the log in page with the "session expired" message. Details in [`docs/login.md`](docs/login.md).
- **Where the calls are:** `src/api/*.js`. The backend answers `{ timestamp, httpStatus, message, data }`: `client.js` gives the pages only `data`, `backend.js` translates the data (e.g. the cards) into the format used by the pages.
- **Loading:** the lists show a grey "skeleton" (`Skeleton`) while the data arrives. The paged lists of the backend (10 items per page) download the first page, then all the others together.
- **Errors:**
  - no connection: "You are offline" screen, and the app tries again when the network comes back (`useOnline`);
  - backend off: error page with the "Try again" button;
  - form errors (e.g. email already used): message under the field, also read by the screen reader (`role="alert"`);
  - match, challenge and opponent search check the state every 2 seconds until the backend answers "ready".

## 7. Use of `shared/`

**What is imported from `shared/styles`:**

| File | Alias | Use |
|---|---|---|
| `main.scss` | - | common fonts, reset and text styles, imported once in `src/styles/main.scss` |
| `_colors.scss` | `c.` | all the colours (e.g. `c.$color-text-primary`) |
| `_spacing.scss` | `sp.` | spacing and margins |
| `_breakpoints.scss` | `bp.` | tablet (768px) and desktop (1024px) breakpoints |
| `_typography-vars.scss` | `t.` | text sizes and families |
| `_buttons.scss` | `b.` | style of the gold buttons |

**From `shared/assets`:** the fonts (Cinzel, Inter, EB Garamond, ...), loaded by `shared/styles/main.scss`.

**What is not shared, and why:**
- `src/styles/_variables.scss` (`v.`): a few values used only by the app (e.g. height of the bottom bar on mobile, colours of the card rarities). The website and the backoffice do not need them.
- The icons and backgrounds in `public/` belong only to the app (menu, Echoes, page backgrounds).
- The card images (illustrations, frames, masks, school and Echo icons) are neither here nor in `shared/`: they come from the backend as addresses.

## 8. Choices and reasons

| Choice | Value | Why |
|---|---|---|
| Breakpoints | mobile first, then desktop from 1024px (`bp.$bp-desktop`); tablet from 768px only in a few cases | the Figma has two versions, mobile and desktop: the tablet uses the wider mobile one, except where the space needs it (e.g. grids) |
| Card drawn in layers | illustration + frame + Echo colour + icons, with the HTML texts on top | ATK and DEF change during the battle without redrawing the image, and the screen reader reads the card |
| Echo colour with an SVG filter | not with CSS `mask-image` | `mask-image` needs CORS headers on the image server, the SVG filter does not |
| Card that adapts | all the sizes in "card points" (750 × 1050) | the same card works in the grid, in the detail and in the battle |
| Collection | 12 cards per page, filters applied in the browser | 12 divides well for all the grids: 3 rows of 4 on desktop, 4 of 3 on tablet, 6 of 2 on mobile; the backend has no filters yet |
| First row of the collection | the first 4 cards download their images at once | they are visible without scrolling; the others wait (lazy) |
| Password | from 12 to 72 characters, with an upper case letter, a lower case letter, a number and a special character | same rules as the backend; 72 is the bcrypt limit (in bytes: "è" counts 2) |
| Username | at most 20 characters | it is the name friends search for: it must fit whole in the lists |
| "Remember me" | ticked, the token stays in the browser (localStorage); not ticked, only in the tab (sessionStorage) | on a shared computer, closing the tab logs you out |
| Email confirmation | after the activation, log in page after 10 seconds, with "Stay on this page" | time to read the message, but whoever wants to stay can stop the countdown |
| State check | every 2 seconds (opponent search, challenge, match) | the backend WebSocket only announces new requests, not the state of matches and challenges: 2 seconds give a quick answer without too many requests |
| Decks | at most 20 | same limit as the backend |
| Translations | `t('key')` with two files, `it.js` and `en.js` | two languages and simple texts: a library (e.g. i18next) would have been heavier than needed |
| Images | WebP, resized to the size shown | from about 20 MB of PNG to about 1.4 MB, same quality on screen |
| Pages | loaded only when they are opened, except Log in and Home | they are the first ones to open: all the others come later |

**Discarded alternatives:**
- **Card as a single image** (ready-made by the backend): discarded because the values could not change in battle and the screen reader would read nothing.
- **Animations with a library** (e.g. Framer Motion): discarded because CSS was enough, and it already respects the system "reduce motion" setting.
- **A full tablet breakpoint**: discarded because the Figma has no tablet version.

## 9. Accessibility

**What was done:**
- **Landmarks:** `<header>`, `<nav>`, `<main>` in every page; the menu marks the current page with `aria-current="page"`.
- **Language:** `<html lang="it">` or `"en"` changes together with the chosen language, so the screen reader pronounces correctly.
- **Focus:** visible outline with `:focus-visible` (in form fields the outline is on the whole box). When a modal opens the focus goes into it, and Esc closes it. In the pack opening the focus follows the steps (pack, cards, summary). After actions that make a button disappear (e.g. "Flip all", "Stay on this page") the focus goes to the next control instead of getting lost.
- **Forms:** every field has its label; errors linked to the field (`aria-describedby`, `aria-invalid`) and announced (`role="alert"`); the password rules say "done" / "missing" to the screen reader too.
- **Announcements:** results of searches, filters and pack openings announced with `aria-live` regions (text hidden from view with `.visually-hidden`).
- **Cards:** every card has an `aria-label` with all its content in order (name, rarity, Echo, school, cost, ATK, DEF, effect).
- **Contrast:** `shared` colours checked; the "Legendary" text uses the golden brown because the yellow of the borders did not reach 4.5:1.
- **Motion:** all the animations respect `prefers-reduced-motion` (pack opening and battle become instant).
- **Touch targets:** small buttons (e.g. − and + in the packs) with a touch area of at least 44 × 44 px.

**How it was checked:**
- Lighthouse, Accessibility category: **100** on all the measured pages (section 11).
- Keyboard-only navigation (Tab) on log in and sign up: the order follows the visual one (fields, show password, Remember me / consent, links) and every element has the focus outline.

## 10. SEO

Only **log in** and **sign up** can be indexed, in Italian and in English:

| File | What it does |
|---|---|
| `public/robots.txt` | allows `/login` and `/register` (and the app files needed to draw them), blocks everything else |
| `public/sitemap.xml` | the 4 public pages (log in and sign up, in Italian and with `?lang=en`) with the `hreflang` links between the two languages |
| `index.html` | `<title>` and `<meta name="description">` in Italian; with `?lang=en` the description becomes English (`applyLanguage()` in `src/utils/language.js`) |

**Why not the other pages:** they need the log in. A search engine would only see the log in page again, so indexing them is useless and would create duplicates. This is why Lighthouse SEO on a page after log in says "blocked by robots.txt": it is on purpose.

**Address:** the game is not online. Sitemap and robots.txt use `https://app.echoeswar.it`, in line with the website (`https://echoeswar.it`); the comments of the two files say where to change it.

Lighthouse SEO on log in and sign up: **100**.

## 11. Performance

Lighthouse 12, measured on **9 December 2026** with the same method used for the website:
- **production build** (`npm run build` + `npm run preview`), with the backend running locally and nothing else running on the computer;
- **Lighthouse settings unchanged**: mobile = Moto G Power 412 × 823, simulated slow 4G and a 4x slower processor; desktop = official desktop configuration (1350 × 940);
- every page, in Italian and in English, with the `genera-docs` script (section 12);
- pages with unstable scores were measured **3 times** and the middle score (median) is kept.

**How to run them again**

```bash
npm run build
```

```bash
npm run preview
```

In another terminal (with the backend running):

```bash
npm run docs -- --url http://localhost:4173 --email <email> --password <password>
```

For one page only: `--pagine collezione`. The backend must allow `http://localhost:4173` in `CORS_ALLOWED_ORIGINS`. Scores change a little from one computer to another and between runs.

**Results (Performance, 9 December 2026)**

| Pages | Mobile | Desktop |
|---|---|---|
| All the other 24 pages | 100 | 100 |
| Home, Decks | 99–100 | 100 |
| Collection | 98–99 | 93–100 |
| Profile, Match result | 98 | 100 |
| Edit deck | **81–84** | 100 |
| Account data | **78–79** | **87–88** |

| Other scores | Result |
|---|---|
| Accessibility | 100, except Language (95) and Requests (98) |
| Best practices | 100 on every page |
| SEO | 100 on Login and Sign up; 66 on the pages after login, on purpose (`robots.txt`, section 10) |

Compared with the 7 December runs (Home 89, Collection 85 on desktop, Card detail 73, Create deck 71 on mobile) almost every page goes up to 98–100: the collection kept in memory, WebP images at the right size and pages loaded only when opened reduce the wait before the content shows up.

**Why some pages stay below 90**

| Page | Score | Value that costs points | Cause |
|---|---|---|---|
| Account data (mobile and desktop) | 78–88 | **CLS** 0.23–0.47 (page moving) | while the data loads, the "Data" card shows a shorter skeleton. When the data arrives the card grows and pushes the "Devices" section down |
| Edit deck (mobile) | 81–84 | **TBT** 0.75 s (browser blocked) | the page draws every card of the collection at once: with a 4x slower processor the browser stays busy for about 0.7 s |

| Accessibility | Cause |
|---|---|
| Language (95) | the small text under each language has low contrast (brown `#91633e` on sand `#e5c98b`: 3.2 instead of 4.5) |
| Requests (98) | the request cards have an `h3` heading with no `h2` before it |

**Possible improvements, not done for lack of time**

| Who | What | Expected effect |
|---|---|---|
| Frontend | Account data: skeleton as tall as the real card | CLS almost 0, score close to 100 |
| Frontend | Edit deck: draw the visible cards first and the others later | lower TBT on mobile |
| Frontend | Language: darker text colour; Requests: heading order | Accessibility 100 |
| Backend | A call for a single card and bigger collection pages (today `@Max(10)`) | fewer requests on the first load of Collection, Card detail and Create deck |
| Backend | Card frames also in a small size (for example 300 px wide) | lighter images on Collection desktop |
| Team (deployment) | App and backend on the same address | no more CORS checks (`OPTIONS`): half the requests |
| Frontend | ~~Collection kept in memory between pages~~ **done** (1 minute, `src/api/collection.js`) | Collection → Card detail → Create deck without downloading again |

The backend and deployment changes are to be decided with the team.

**All the Lighthouse reports**

The reports of every page are in [`docs/lighthouse.zip`](docs/lighthouse.zip): 124 HTML files (31 pages × Italian/English × desktop/mobile), split into the `desktop/` and `mobile/` folders. The ZIP also has `RIEPILOGO.md`, with the scores, LCP, TBT and CLS of every report.

- For Account data and Edit deck on mobile, and Account data on desktop, the report in the ZIP is the one with the middle score out of 3 runs.
- Missing: Challenge (deck choice), Trade confirmation and Accept challenge (deck choice): the test data had no challenge or trade to open.

To open them: extract the ZIP and open an `.html` file in the browser.

## 12. Screenshots

The screenshots are in `docs/screenshots/`, in WebP format: one for **mobile** (390 × 844, density 2) and one for **desktop** (1440 × 900), for every page of section 5.

Taken on 8 December 2026 on the production build, with the backend running locally, in Italian and with test data (test accounts, matches and trades created for the occasion). The file names are in Italian, like the page names in the Italian README.

### Taking them again automatically (`genera-docs` script)

The script `scripts/genera-docs.mjs` (the same script as the website, adapted to the game-app) opens all the pages and saves:

- **desktop** (1440 × 900) and **mobile** (375 × 812) screenshots, in Italian and English, in `docs/screenshots/desktop/` and `docs/screenshots/mobile/` (`<page>-<language>.png`);
- **Lighthouse** reports in `docs/lighthouse/desktop/` and `docs/lighthouse/mobile/` (`<page>-<language>-<device>.html`), with Lighthouse's own settings, nothing changed: mobile = Moto G Power 412 × 823, slow 4G and a 4x slower processor; desktop = official desktop configuration (1350 × 940).

For the pages after login it logs in with a test account, then uses the same session for both screenshots and Lighthouse. The pages with an id (card, deck, match, trade) take the first item from the list page: if there is none (for example no trade), the page is skipped.

```bash
npm install
npx playwright install chromium
npm run dev
npm run docs -- --email name@example.com --password your-password
```

For the Lighthouse scores in the README use the **production build**, with nothing else running on the PC (same method as the website):

```bash
npm run build
npm run preview
npm run docs -- --url http://localhost:4173 --email name@example.com --password your-password
```

`npm run preview` opens the app on `http://localhost:4173`: this address must be among the ones allowed by the backend (`CORS_ALLOWED_ORIGINS` in the backend `.env`).

Options: `--pagine home,collezione` (only some pages), `--solo-screenshot` (skips Lighthouse), `--url` (another address, for example `npm run preview` on 4173), `--browser msedge` or `--browser chrome` (uses Edge or Chrome already installed on the PC, if the Chromium download fails). The generated folders weigh about 200 MB and are in `.gitignore`: the Lighthouse reports are delivered compressed in `docs/lighthouse.zip`.

| Page | URL | Mobile | Desktop |
|---|---|---|---|
| Log in | `/login` | [mobile](docs/screenshots/accesso-mobile.webp) | [desktop](docs/screenshots/accesso-desktop.webp) |
| Sign up | `/register` | [mobile](docs/screenshots/registrazione-mobile.webp) | [desktop](docs/screenshots/registrazione-desktop.webp) |
| Email confirmation (account activated) | `/verify-email` | [mobile](docs/screenshots/conferma-email-mobile.webp) | [desktop](docs/screenshots/conferma-email-desktop.webp) |
| Forgot password | `/forgot-password` | [mobile](docs/screenshots/password-dimenticata-mobile.webp) | [desktop](docs/screenshots/password-dimenticata-desktop.webp) |
| New password | `/reset-password` | [mobile](docs/screenshots/nuova-password-mobile.webp) | [desktop](docs/screenshots/nuova-password-desktop.webp) |
| Home | `/` | [mobile](docs/screenshots/home-mobile.webp) | [desktop](docs/screenshots/home-desktop.webp) |
| First login | `/welcome` | [mobile](docs/screenshots/primo-accesso-mobile.webp) | [desktop](docs/screenshots/primo-accesso-desktop.webp) |
| Play | `/play` | [mobile](docs/screenshots/gioca-mobile.webp) | [desktop](docs/screenshots/gioca-desktop.webp) |
| Random match: deck choice | `/play/random` | [mobile](docs/screenshots/partita-casuale-mazzo-mobile.webp) | [desktop](docs/screenshots/partita-casuale-mazzo-desktop.webp) |
| Opponent search | `/play/search/:id` | [mobile](docs/screenshots/ricerca-avversario-mobile.webp) | [desktop](docs/screenshots/ricerca-avversario-desktop.webp) |
| Challenge a friend: friend choice | `/play/friend` | [mobile](docs/screenshots/sfida-scelta-amico-mobile.webp) | [desktop](docs/screenshots/sfida-scelta-amico-desktop.webp) |
| Challenge a friend: deck choice | `/play/friend/:userId` | [mobile](docs/screenshots/sfida-scelta-mazzo-mobile.webp) | [desktop](docs/screenshots/sfida-scelta-mazzo-desktop.webp) |
| Waiting for the friend's answer | `/challenge/:id` | [mobile](docs/screenshots/attesa-sfida-mobile.webp) | [desktop](docs/screenshots/attesa-sfida-desktop.webp) |
| Match result | `/match/:id` | [mobile](docs/screenshots/risultato-partita-mobile.webp) | [desktop](docs/screenshots/risultato-partita-desktop.webp) |
| Match details | `/match/:id/details` | [mobile](docs/screenshots/dettagli-partita-mobile.webp) | [desktop](docs/screenshots/dettagli-partita-desktop.webp) |
| Animated battle | `/match/:id/battle` | [mobile](docs/screenshots/battaglia-mobile.webp) | [desktop](docs/screenshots/battaglia-desktop.webp) |
| Replay | `/match/:id/replay` | [mobile](docs/screenshots/replay-mobile.webp) | [desktop](docs/screenshots/replay-desktop.webp) |
| Collection | `/collection` | [mobile](docs/screenshots/collezione-mobile.webp) | [desktop](docs/screenshots/collezione-desktop.webp) |
| Card detail | `/collection/card/:id` | [mobile](docs/screenshots/dettaglio-carta-mobile.webp) | [desktop](docs/screenshots/dettaglio-carta-desktop.webp) |
| Packs | `/collection/packs` | [mobile](docs/screenshots/buste-mobile.webp) | [desktop](docs/screenshots/buste-desktop.webp) |
| Decks | `/collection/decks` | [mobile](docs/screenshots/mazzi-mobile.webp) | [desktop](docs/screenshots/mazzi-desktop.webp) |
| Create deck: Echo choice | `/collection/decks/new` | [mobile](docs/screenshots/crea-mazzo-echi-mobile.webp) | [desktop](docs/screenshots/crea-mazzo-echi-desktop.webp) |
| Create deck: card choice | `/collection/decks/new/cards` | [mobile](docs/screenshots/crea-mazzo-carte-mobile.webp) | [desktop](docs/screenshots/crea-mazzo-carte-desktop.webp) |
| Edit deck | `/collection/decks/:id` | [mobile](docs/screenshots/modifica-mazzo-mobile.webp) | [desktop](docs/screenshots/modifica-mazzo-desktop.webp) |
| Trades | `/trades` | [mobile](docs/screenshots/scambi-mobile.webp) | [desktop](docs/screenshots/scambi-desktop.webp) |
| New trade proposal | `/trades/new` | [mobile](docs/screenshots/nuova-proposta-mobile.webp) | [desktop](docs/screenshots/nuova-proposta-desktop.webp) |
| Trade confirmation | `/trades/:id` | [mobile](docs/screenshots/conferma-scambio-mobile.webp) | [desktop](docs/screenshots/conferma-scambio-desktop.webp) |
| Friends | `/friends` | [mobile](docs/screenshots/amici-mobile.webp) | [desktop](docs/screenshots/amici-desktop.webp) |
| Requests | `/requests` | [mobile](docs/screenshots/richieste-mobile.webp) | [desktop](docs/screenshots/richieste-desktop.webp) |
| Accept challenge: deck choice | `/requests/:id/deck` | [mobile](docs/screenshots/accetta-sfida-mazzo-mobile.webp) | [desktop](docs/screenshots/accetta-sfida-mazzo-desktop.webp) |
| Shop | `/shop` | [mobile](docs/screenshots/negozio-mobile.webp) | [desktop](docs/screenshots/negozio-desktop.webp) |
| Profile | `/profile` | [mobile](docs/screenshots/profilo-mobile.webp) | [desktop](docs/screenshots/profilo-desktop.webp) |
| Account data | `/profile/data` | [mobile](docs/screenshots/dati-account-mobile.webp) | [desktop](docs/screenshots/dati-account-desktop.webp) |
| Change password | `/profile/password` | [mobile](docs/screenshots/cambia-password-mobile.webp) | [desktop](docs/screenshots/cambia-password-desktop.webp) |
| Language | `/profile/language` | [mobile](docs/screenshots/lingua-mobile.webp) | [desktop](docs/screenshots/lingua-desktop.webp) |
| Echo Trials | `/missions` | [mobile](docs/screenshots/prove-degli-echi-mobile.webp) | [desktop](docs/screenshots/prove-degli-echi-desktop.webp) |
| Match history | `/history` | [mobile](docs/screenshots/cronologia-mobile.webp) | [desktop](docs/screenshots/cronologia-desktop.webp) |
| Coming soon (unknown address) | any other address | [mobile](docs/screenshots/presto-disponibile-mobile.webp) | [desktop](docs/screenshots/presto-disponibile-desktop.webp) |

Example (Collection, mobile and desktop):

<img src="docs/screenshots/collezione-mobile.webp" alt="Collection on mobile" height="420"> <img src="docs/screenshots/collezione-desktop.webp" alt="Collection on desktop" height="420">

## 13. JSDoc

- **Where the comments are:** every component, page, hook and function in `src/` has a JSDoc comment above it (`/** ... */`) with what it does, its parameters (`@param`) and what it returns (`@returns`). The functions in `src/api/` also write the endpoint used and the shape of the backend answer.
- **HTML version:** in `docs/jsdoc/` (open `docs/jsdoc/index.html` in the browser), generated with the `jsdoc.conf.json` configuration, the same as the website.
- **Command to regenerate it:** `npx jsdoc -r src -d docs/jsdoc -c jsdoc.conf.json` (`-r` also reads the subfolders of `src/`, `.js` and `.jsx` files).
- **Note:** the types in the comments use the classic JSDoc syntax (e.g. `{Array.<string>}`, `{Promise.<object>}`, `{function(object)}`), not TypeScript's (`string[]`, `Promise<object>`, `() => void`), which the HTML generator cannot read.

## 14. Known limits and future work

| What | Why it is still open |
|---|---|
| Match history without the opponent's name | `/matches/completed` does not send it: the list shows the deck used |
| Trades: any card can be asked for | there is no call for the friend's collection: if the friend does not own the card, the backend refuses the proposal |
| Copies of a card already in decks (Card detail) | the backend does not send it: the app shows 0 |
| Account data and Edit deck under 90 on mobile | page moving while loading and too many cards drawn at once (section 11) |
| "Back to the website" link in the access pages | to be decided with the team |
