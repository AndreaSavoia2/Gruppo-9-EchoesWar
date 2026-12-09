# README Echoes' War - game-app

[Italiano](README.md) · **English**

## Header

| Field | Value |
|---|---|
| Part | game-app |
| Author | Flavio Ricci, @just-flavio |
| Repo / folder | `frontend/game-app` |
| Last update | 8 December 2026 |
| Status | in progress (screenshots and HTML JSDoc are missing, see sections 12 and 13) |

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
| State check | every 2 seconds (opponent search, challenge, match) | the backend has no real-time notifications: 2 seconds give a quick answer without too many requests |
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

Lighthouse 12, measured on **7 December 2026** on the production build (`npm run build` + `npm run preview`) with the backend running locally. Mobile = simulated phone with slow 4G.

**The two measurements of this section**

| | Standard measurement (table below) | Best case (further down) |
|---|---|---|
| Network | mobile: simulated slow 4G · desktop: simulated cable connection (40 ms, 10 Mbit/s) | no slowdown |
| Processor | mobile: slowed down 4 times · desktop: normal speed | normal speed |
| What it shows | the page on a slow phone: it is the default Lighthouse score | whether the limit is the page code or the wait for the data |
| Date | 7 December 2026 | 8 December 2026 |

**How to repeat them.** Lighthouse from the terminal, with the backend running. The pages need the log in, so Lighthouse uses a Chrome window where the user is already logged in:

1. Production build: `npm run build`, then `npx vite preview --port 5173 --strictPort` (port 5173, the one allowed by the backend in `CORS_ALLOWED_ORIGINS`).
2. Chrome with the debug port and a separate profile (Windows path; it changes on macOS and Linux):
   `"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="%TEMP%\lighthouse-profilo"`
3. In that window: log in at `http://localhost:5173/login` with **Remember me** checked. Keep the window open.
4. Lighthouse on one page (change the address for the others):

```bash
# Standard measurement, mobile (for desktop add --preset=desktop)
npx --yes lighthouse@12 http://localhost:5173/collection --port=9222 --disable-storage-reset --only-categories=performance,accessibility,best-practices --view

# Best case, mobile (for desktop add --preset=desktop)
npx --yes lighthouse@12 http://localhost:5173/collection --port=9222 --disable-storage-reset --only-categories=performance,accessibility,best-practices --throttling-method=devtools --throttling.rttMs=0 --throttling.throughputKbps=0 --throttling.requestLatencyMs=0 --throttling.downloadThroughputKbps=0 --throttling.uploadThroughputKbps=0 --throttling.cpuSlowdownMultiplier=1 --view
```

- `--port=9222`: uses the Chrome window of step 2.
- `--disable-storage-reset`: does not delete the token before the test (otherwise Lighthouse measures the log in page).
- `--throttling...` all set to `0` and `cpuSlowdownMultiplier=1`: no network and processor slowdown.
- `--only-categories`: no SEO, because the pages after log in are blocked by `robots.txt` on purpose (section 10).

The scores change a little from one computer to another and between measurements.

| Page | Mobile | Desktop | Accessibility |
|---|---|---|---|
| Log in | 100 | 100 | 100 |
| Home | 89-90 | 99-100 | 100 |
| Collection | 89 | 85 | 100 |
| Card detail | 73 | 95 | 100 |
| Friends | 93 | 100 | 100 |
| Create deck (card choice) | 71 | 99 | 100 |
| Packs | 93 | 100 | 100 |

**What was done:** WebP images at the size shown, pages loaded when they are opened, lazy card images (except the ones visible at once), backend pages downloaded in parallel.

**Why some pages stay under 90**

The performance score depends mostly on the **LCP** (Largest Contentful Paint), that is how long it takes for the biggest element of the page to appear. In the 7 December reports the LCP is what takes points away. The other values are good on every page:
- the browser blocking time (TBT) stays under 150 ms;
- the layout shifts (CLS) are almost 0.

| Page | Score | LCP | Biggest element | Why it appears late |
|---|---|---|---|---|
| Home (mobile) | 89-90 | 3.5 s | the greeting "Hello, …" | it is written only when the user data arrive (`/auth/me`): 3 s out of 3.5 are waiting. It is on the edge and changes by 1 point between measurements |
| Collection (mobile) | 89 | 3.4 s | the image at the top | it appears only after the page code (downloaded when the page is opened) and the styles: about 2.7 s out of 3.4 are waiting |
| Collection (desktop) | 85 | 2.8 s | a card of the grid | the grid appears only after **all** the collection pages (5 requests of 10 cards). Then the frame is downloaded: 750 × 1050 px for a card shown at 239 × 334 |
| Card detail (mobile) | 73 | 8.1 s | the big card | to show **one** card the app downloads the whole collection, because there is no call for a single card: 6.2 s out of 8.1 are this wait. Then the legendary frame is downloaded (401 KB) |
| Create deck (mobile) | 71 | 13 s | a card of the list | like Card detail (the whole collection), plus 21 backend images, about 2.1 MB |

The causes come from the backend, not from the page code:
- **The collection arrives in pages of 10 and there is no call for a single card.** The app asks for the first page to know how many there are, then for the others together (`allPages` in `src/api/backend.js`). That is still two rounds of waiting before the cards are shown.
- **Every backend call is two requests.** The browser first sends a CORS check (`OPTIONS`) and then the real request, because the app and the backend are on different ports and the request carries the token. With the simulated slow 4G, every extra request costs time.
- **The card images are big.** The frames are 750 × 1050 px and weigh from 237 to 401 KB, even when the card is small. The frontend cannot ask for a smaller size. Test done: compressing the frames gave only +4 points to Card detail and +1 to Create deck, so on mobile they are not the main cause. On Collection desktop, instead, Lighthouse estimates about 1.4 s less LCP with images of the right size.

**Best case test (8 December 2026)**

Same production build and same pages, but **without slowing down the network and the processor**, like on a fast computer with a good connection. It shows whether the limit is the page code or the way the data arrive.

| Page | Mobile | Desktop | LCP mobile | LCP desktop |
|---|---|---|---|---|
| Log in | 100 | 100 | 0.1 s | 0.2 s |
| Home | 100 | 100 | 0.3 s | 0.3 s |
| Collection | 100 | 100 | 0.2 s | 0.6 s |
| Card detail | 100 | 100 | 0.4 s | 0.4 s |
| Friends | 100 | 100 | 0.3 s | 0.3 s |
| Create deck (card choice) | 100 | 100 | 0.6 s | 0.3 s |
| Packs | 100 | 100 | 0.3 s | 0.3 s |

Accessibility 100 on every page. Best practices 100, except Collection, Card detail and Create deck on mobile (96): the effect text inside the small cards is about 8.6 px and Lighthouse asks for at least 12 px.

**What the test says:** with a fast connection every page scores 100. So the page code is not slow: the score drops only when every backend request costs time, as with the simulated slow 4G. This confirms the causes written above.

**Possible improvements, not done for lack of time**

| Who | What | Expected effect |
|---|---|---|
| Backend | A call for a single card | Card detail: 1 request instead of the whole collection (the biggest gain on mobile) |
| Backend | Bigger collection pages (today `@Max(10)`) or the collection in a single answer | Collection, Card detail and Create deck: 1 request instead of 5 |
| Backend | Card frames also in a small size (for example 300 px wide) | Collection desktop: Lighthouse estimates about 1.4 s less LCP |
| Team (going online) | App and backend on the same address | the CORS checks disappear: half of the requests |
| Frontend | Collection kept in memory between pages (proposed in the `fe-game/collezione-in-memoria` branch) | Collection → Card detail → Create deck without downloading again. The Lighthouse score does not change, because it measures every page from scratch |
| Frontend | When the backend allows it: raise `PAGE_SIZE` in `src/api/backend.js` and use the single card call in `getCard()` (`src/api/collection.js`) | one or two lines to use the backend changes |
| Frontend | Hide the effect text on the smallest cards (it stays in Card detail and in the enlarged card) | Best practices on mobile from 96 to 100 |

The backend and going-online changes are to be decided with the team.

**All the Lighthouse reports (9 December 2026)**

The reports of all the pages are in [`docs/lighthouse.zip`](docs/lighthouse.zip): 124 HTML files (31 pages × Italian/English × desktop/mobile), made with the `genera-docs` script (section 12) on the production build with the backend running locally. The ZIP also has `RIEPILOGO.md`, with the 4 scores of every report.

- Almost all the scores are 100. Below 90 in Performance: Account data on mobile (75–77) and Edit deck on mobile (81).
- SEO 66 on all the pages after login: this is on purpose, because `robots.txt` asks search engines not to index them (without an account they would only see the log in page). Log in and Sign up have SEO 100.
- Missing: Challenge (deck choice), Confirm trade and Accept challenge: the test data had no challenge or trade to open.

To open them: extract the ZIP and open an `.html` file with the browser.

## 12. Screenshots

The screenshots are in `docs/screenshots/`, in WebP format: one for **mobile** (390 × 844, density 2) and one for **desktop** (1440 × 900), for every page of section 5.

Taken on 8 December 2026 on the production build, with the backend running locally, in Italian and with test data (test accounts, matches and trades created for the occasion). The file names are in Italian, like the page names in the Italian README.

### Taking them again automatically (`genera-docs` script)

The script `scripts/genera-docs.mjs` (the same script as the website, adapted to the game-app) opens all the pages and saves:

- **desktop** (1440 × 900) and **mobile** (375 × 812) screenshots, in Italian and English, in `docs/screenshots/desktop/` and `docs/screenshots/mobile/` (`<page>-<language>.png`);
- **Lighthouse** reports, desktop and mobile, in `docs/lighthouse/` (`<page>-<language>-<device>.html`).

For the pages after login it logs in with a test account, then uses the same session for both screenshots and Lighthouse. The pages with an id (card, deck, match, trade) take the first item from the list page: if there is none (for example no trade), the page is skipped.

```bash
npm install
npx playwright install chromium
npm run dev
npm run docs -- --email name@example.com --password your-password
```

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
- **HTML version:** not generated yet. It will be generated as the last step, when code and comments are complete.

## 14. Known limits and future work

| What | Why it is still open |
|---|---|
| Match history without the opponent's name | `/matches/completed` does not send it: the list shows the deck used |
| Trades: any card can be asked for | there is no call for the friend's collection: if the friend does not own the card, the backend refuses the proposal |
| Copies of a card already in decks (Card detail) | the backend does not send it: the app shows 0 |
| Card detail and Create deck under 90 on mobile | it depends on the weight of the images and on the backend calls (section 11): to be decided with the team |
| "Back to the website" link in the access pages | to be decided with the team |
| Screenshots and HTML JSDoc | last steps of the documentation (sections 12 and 13) |
