# README Echoes' War - static website

## Header

| Field | Value |
|---|---|
| Part | website (static website) |
| Author | Alessia Masuzzo, @alessiamasuzzo |
| Repo / folder | `frontend/website/` |
| Last updated | 09/12/2026 |
| Status | complete |

---

## 1. What it is

Public static pages of the "Echoes' War" website, in Italian and English. Aimed at visitors and potential players: it introduces the game (rules, Echoes and Schools, cards, glossary) before registration and leads to login in the game-app. It has no login, registration or restricted area: those live in the game-app (React).

The site is meant to be delivered and run locally, not published online: that's why the backend address and the login link to the game-app stay fixed on `localhost` (see sections 6 and 8).

## 2. Technologies

- **Vite 8** — build tool and development server.
- **Sass (SCSS)** — stylesheets, linked directly from the HTML (`<link rel="stylesheet" href="/_styles/main.scss">`), compiled by Vite.
- **`vite-plugin-html-inject`** — injects the HTML partials (header, footer, head) into the pages, both in development and in the build; supports parameters (`{=$name}`).
- No JavaScript framework: logic written in plain JavaScript (ES modules), only for the Cards page (the other pages are static, with a small shared script for the menu and active nav item, plus a shared module for the page language).

## 3. Running it

- Prerequisites: Node.js.
- Install: `npm install`
- Commands:
  - `npm run dev` — development server at `http://localhost:3000/`
  - `npm run build` — production build in `dist/`
  - `npm run preview` — serves the build at `http://localhost:3000/` (same port as `dev`, fixed with `strictPort`)
- No environment variables needed for the site: the backend address is hardcoded in `src/_js/api.js` (reason explained in section 8).
- To test the website → game-app link: `npm run dev` here and, in another terminal, the same in the `game-app/` folder (port 5173). On the site, the "Start playing"/"Play now" buttons open `http://localhost:5173/login?lang=it` (or `en`) in a new tab.

## 4. Folder structure

```
website/
├── public/              files served as-is: favicon, robots.txt, sitemap.xml, images/
├── src/
│   ├── _partials/       head.html, header-it/en.html, footer-it/en.html
│   ├── _styles/         main.scss (imports shared/ + site styles) and one partial per page/component
│   ├── _js/             main.js (shared), language.js (page language, shared), glossary.js, and the Cards page files (api.js, card.js, cards.js, filters.js, pagination.js, fit-text.js, card-detail.js)
│   ├── index.html, regolamento/, echi-e-scuole/, carte/, glossario/, faq/, chi-siamo/, privacy/, termini-condizioni/, cookie/, 404.html   (IT)
│   └── en/              same structure, English version
└── docs/                documentation: screenshots/, lighthouse/, jsdoc/
```

One folder per page with `index.html` (clean URLs ending in `/`); folders starting with `_` are technical, not pages.

## 5. Pages or routes

| Page | IT URL | EN URL | Indexed |
|---|---|---|---|
| Home | `/` | `/en/` | Yes |
| Rules | `/regolamento/` | `/en/rules/` | Yes |
| Echoes and Schools | `/echi-e-scuole/` | `/en/echoes-and-schools/` | Yes |
| Cards | `/carte/` | `/en/cards/` | Yes (the page, not individual cards) |
| Glossary | `/glossario/` | `/en/glossary/` | Yes |
| FAQ | `/faq/` | `/en/faq/` | Yes |
| About us | `/chi-siamo/` | `/en/about-us/` | Yes |
| Privacy Policy | `/privacy/` | `/en/privacy-policy/` | Yes |
| Terms and conditions | `/termini-condizioni/` | `/en/terms-and-conditions/` | Yes |
| Cookie Policy | `/cookie/` | `/en/cookie-policy/` | Yes |
| 404 | `404.html` | `en/404.html` | No (`noindex`) |

## 6. Backend connection

- **Endpoint used (only on the Cards page):** `GET /api/v1/public/catalogs` — public, no login required. Parameters: `pageNumber`, `pageSize` (up to 50, the current catalog size), `sortBy`, `direction`.
- `src/_js/api.js` (`fetchAllCards()`) downloads the catalog with `pageSize=50`: with the current 50 cards, a single call is enough (`totalPages` is 1). The function can still download multiple pages in parallel if the catalog grows beyond `pageSize`.
- Fixed address: `http://localhost:8080/api/v1/public/catalogs` (see section 8, a deliberate choice).
- **Error handling:** unreachable network, a non-2xx HTTP status, or a response in an unexpected format all produce an error message shown to the user (`#cards-error`, `role="alert"`), without blocking the rest of the page.

## 7. Use of `shared/`

- Imported from `src/_styles/main.scss`: fonts (`_fonts.scss`), reset (`_reset.scss`), typography (`_typography.scss`).
- Imported with a namespace in the page/component style partials: colors (`_colors.scss`), spacing and radii (`_spacing.scss`), breakpoints (`_breakpoints.scss`), gold button mixin (`_buttons.scss`).
- **Exceptions, not shared:**
  - Echoes icons, favicon and logo stay in the site's `public/images/` (not in `shared/assets/`): an `<img>` can't reach `shared/` during `npm run dev` (only in the build), so local copies are kept aligned with the originals.
  - Card component (SCSS + JS): the site's own implementation (measurements in `em`, JS that builds the elements), different from the game-app's React one. Duplication accepted, not shared (a group decision, due to the complexity of sharing the logic between the two implementations).
  - Pagination: same logic/look as the game-app but a separate implementation (JS over HTML here, a React component there).

## 8. Choices and reasons

- **Partials for header/footer/head, with `vite-plugin-html-inject`**: avoids repeating the same markup on every page (one version per language, `-it`/`-en`). The plugin comes from its GitHub repo (`donnikitos/vite-plugin-html-inject`), MIT license, small and maintained by a single person; the version is pinned by `package-lock.json`. It's one extra devDependency compared to the tools seen in the course, but accepted because it doesn't constrain the output in any way: the `<load>` tag is replaced both in development and in the build, and the final result stays plain static HTML, with no extra runtime in the delivered site. Preferred over a real templating language (e.g. Handlebars), which would have introduced a new syntax to learn.
- **Card catalog downloaded in full and paginated client-side** (not with the backend's native pagination): the public endpoint doesn't support filters, so filtering server-side would only show the cards of the current page. By downloading the whole catalog once, the filters (School, Echo, Rarity, Ability) work on the entire set and the menu options are built from the real data. Accepted limit: with thousands of cards the initial load would get worse; with 50 cards it isn't a problem.
  - **`pageSize`**: since the filters work client-side on the whole catalog anyway, it makes sense to download all 50 cards in a single call; that's why `PAGE_SIZE` is set to 50. The backend supports this limit (it was initially lower: 50 was chosen specifically to cover the whole catalog in one request). When the filters move to the backend, pagination will still stay consistent with the server's.
- **Cards page not indexed per single card**: the group gives up SEO for the individual card page in exchange for a catalog that's always up to date from the backoffice, without having to regenerate static pages for every new/changed card.
- **Breadcrumbs kept** on every internal page, with `BreadcrumbList` in the JSON-LD.
- **Login outside the static site, inside the game-app (React)**: login, registration and forgotten password live in the game-app, not on the site; the site only has direct links (`?lang=it|en`), opened in a new tab with a screen-reader notice. Reason: the access token must be saved and read back from the same origin that uses it for authenticated calls. The site and game-app run on different ports (`3000` and `5173`), so for the browser they are two different origins and **don't share `localStorage`**: a token saved by the site wouldn't be readable by the game-app. Putting login/registration directly in the game-app avoids any token passing between the two origins. On top of that, the site is meant to be static HTML (for SEO and simplicity): handling login state, redirects and authentication errors is a dynamic task, more natural in a React app than in static pages.
- **Backend address fixed at `localhost:8080`**: a deliberate choice, not a limitation. The project is delivered to be run locally (not published online), so no environment variable is needed for a production domain.
- **Header photo preload, in a shared partial** (`_partials/header-photo-preload.html`, included in Home and every internal page): preloads the header's background image with `<link rel="preload">`, in two variants (mobile/desktop) chosen via `media` so the browser only downloads the right one, with `fetchpriority="high"`. Decision made after the Lighthouse reports: that image is the Largest Contentful Paint of every page; without preload the browser only discovers it after reading the CSS, delaying perceived load time. Put in a single shared partial so it isn't repeated on every page and the two files only need updating once if they change.
- **Placeholder domain for SEO** (`https://echoeswar.it`, in `_partials/head.html`): used for canonical, hreflang, Open Graph and the sitemap in the absence of a real domain — the only point to change if the site were ever published.

## 9. Accessibility

Target WCAG 2.1 AA. Done:
- Semantic landmarks (`header`, `nav`, `main`, `footer`), "skip to content" link.
- FAQ with `details`/`summary`; glossary with `dl`/`dt`/`dd` (letters active only if they have terms).
- `aria-label` on icons and menu; `aria-expanded`/`aria-controls` on the hamburger button; `aria-current="page"` on the active link (set via JS).
- Focus always visible; color contrast verified (including the card's, measured for every Echo/rarity combination); clickable areas at least 44×44px.
- No information conveyed by color alone (Echoes: color + name/icon).
- `prefers-reduced-motion` respected for animations (hero arrow, "Back to top" button).
- Reliable screen-reader announcements on Glossary and Cards (`role="status"`/`role="alert"` on containers already present in the HTML, JS only changes their text).

Verified with: the group's accessibility checklist, W3C validator, keyboard-only testing, responsive check (mobile/tablet/desktop) on every page.

**Point still under discussion with the other parts** (not blocking): focus color contrast — currently fixed locally in `src/_styles/_focus.scss` (brown, instead of the shared reset's gold, which doesn't reach 3:1 on some backgrounds); the final fix in `shared/` is still to be decided together with game-app and backoffice.

## 10. SEO

- For every page: unique `lang`, `title` and `meta description`, `canonical`, `hreflang` IT/EN + `x-default`, Open Graph, a single `H1`.
- `robots.txt` and `sitemap.xml` with the IT/EN versions.
- JSON-LD: `WebSite` + `Organization` on Home, `BreadcrumbList` on internal pages, `FAQPage` (besides `BreadcrumbList`) on the FAQ; none on the 404 (`noindex`, not indexed).
- Images in webp format, with `alt`, `width`, `height`, `loading="lazy"` below the fold.
- Cards page: only the static part of the page (H1, breadcrumb, intro text) is indexable; every card, with no exceptions, comes from the backend via an API call and is built client-side, so none are indexed.

## 11. Performance

Lighthouse scores per page, measured on a production build (`npm run build` + `npm run preview`), CPU/network not loaded by other background processes. Full reports in `docs/lighthouse/desktop/` and `docs/lighthouse/mobile/`.

**Desktop**

| Page | Language | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|---|
| Home | IT | 100 | 100 | 100 | 100 |
| Home | EN | 100 | 100 | 100 | 100 |
| Rules | IT | 100 | 100 | 100 | 100 |
| Rules | EN | 100 | 100 | 100 | 100 |
| Echoes and Schools | IT | 100 | 100 | 100 | 100 |
| Echoes and Schools | EN | 100 | 100 | 100 | 100 |
| Cards | IT | 100 | 100 | 100 | 100 |
| Cards | EN | 100 | 100 | 100 | 100 |
| Glossary | IT | 100 | 100 | 100 | 100 |
| Glossary | EN | 100 | 100 | 100 | 100 |
| FAQ | IT | 100 | 100 | 100 | 100 |
| FAQ | EN | 100 | 100 | 100 | 100 |
| About us | IT | 92 | 100 | 100 | 100 |
| About us | EN | 100 | 100 | 100 | 100 |
| Privacy | IT | 100 | 100 | 100 | 100 |
| Privacy | EN | 99 | 100 | 100 | 100 |
| Terms and conditions | IT | 100 | 100 | 100 | 100 |
| Terms and conditions | EN | 100 | 100 | 100 | 100 |
| Cookie | IT | 100 | 100 | 100 | 100 |
| Cookie | EN | 100 | 100 | 100 | 100 |
| 404 | IT | 100 | 100 | 100 | 58* |
| 404 | EN | 100 | 100 | 100 | 58* |

**Mobile**

| Page | Language | Performance | Accessibility | Best Practices | SEO |
|---|---|---|---|---|---|
| Home | IT | 99 | 100 | 100 | 100 |
| Home | EN | 95 | 100 | 100 | 100 |
| Rules | IT | 98 | 100 | 100 | 100 |
| Rules | EN | 96 | 100 | 100 | 100 |
| Echoes and Schools | IT | 95 | 100 | 100 | 100 |
| Echoes and Schools | EN | 97 | 100 | 100 | 100 |
| Cards | IT | 93 | 100 | 100 | 100 |
| Cards | EN | 96 | 100 | 96 | 100 |
| Glossary | IT | 98 | 100 | 100 | 100 |
| Glossary | EN | 98 | 100 | 100 | 100 |
| FAQ | IT | 99 | 100 | 100 | 100 |
| FAQ | EN | 98 | 100 | 100 | 100 |
| About us | IT | 96 | 100 | 100 | 100 |
| About us | EN | 98 | 100 | 100 | 100 |
| Privacy | IT | 98 | 100 | 100 | 100 |
| Privacy | EN | 95 | 100 | 100 | 100 |
| Terms and conditions | IT | 99 | 100 | 100 | 100 |
| Terms and conditions | EN | 99 | 100 | 100 | 100 |
| Cookie | IT | 100 | 100 | 100 | 100 |
| Cookie | EN | 100 | 100 | 100 | 100 |
| 404 | IT | 100 | 100 | 100 | 58* |
| 404 | EN | 100 | 100 | 100 | 58* |

*\*The 404 page's SEO score is deliberately low: the page has `noindex` and must not be indexed, so Lighthouse correctly flags the absence of SEO elements (not an error to fix).*

### Cards page: mobile performance and future work

The mobile Performance values in the table above are single measurements and can vary slightly between runs. A dedicated analysis of the Cards page (median of 3 runs, production build, incognito window) gives a more stable picture, useful to justify the work already done and what's still left:

**Current state (mobile Lighthouse, median of 3 runs):** Performance 88 on `/carte/`, up to 95 on `/en/cards/`. CLS 0.001, LCP around 2.2 s. Desktop: 100.

**What limits the score:** blocking time (TBT, roughly 200–500 ms with a 4x slower simulated CPU). It doesn't depend on the network, but on the work the browser does to build and draw the cards: the frontend receives the whole catalog (50 cards) to handle filtering and sorting in the browser, and today it builds the HTML for every card, even the ones on pages that aren't visible.

**Work already done:** placeholder cards to avoid layout shifts, optimized text-fitting (only visible cards, layout reads and writes kept separate), parallel catalog calls, header photo preload (see section 8).

**Future work:**
- **Frontend:** build HTML only for the cards on the current page, while keeping filtering and sorting on the data of the whole catalog.
- **Backend:** server-side pagination, filtering and sorting by language, so the frontend only receives and builds the visible cards.
- **Card images:** thumbnails for the grid (today 728×580 illustrations shown at roughly 180–300 px) and long `Cache-Control` on storage (today about 1.3 MB per page, no caching).

## 12. Screenshots

In `docs/screenshots/desktop/` and `docs/screenshots/mobile/`, file name `pagename-language.png`. They cover all 11 pages, IT and EN (22 screenshots per device), plus 2 extra screenshots per device for the Cards page's error state (`carte-error-en`/`carte-errore-it`, when the backend doesn't respond).

## 13. JSDoc

- Code comments: `src/_js/*.js` (all 10 files of the site's logic).
- HTML generated in `docs/jsdoc/`, with the `jsdoc.conf.json` configuration (needed because the `_js` folder starts with an underscore, excluded by JSDoc by default).
- Command to regenerate: `npx jsdoc src/_js -d docs/jsdoc -c jsdoc.conf.json`
- Note: the types in the comments use plain JSDoc syntax (e.g. `{Card}`, `{Array.<{code: string, label: string}>}`), not TypeScript's `import('./file.js').Type` syntax, which isn't supported by the classic HTML generator.

## 14. Known limitations and future work

- **Placeholder domain**: `https://echoeswar.it` used for SEO/canonical/sitemap isn't a real domain — to be replaced if the site is ever published (today the project is meant only to run locally).
- **Card catalog scalability**: downloading every card to make the client-side filters work wouldn't hold up with a catalog much larger than the current 50 cards.
- **Backend-side filters (future goal)**: add filter parameters to the `/api/v1/public/catalogs` endpoint (e.g. school, echo, rarity, effect), to move from fully client-side pagination to server-managed pagination — this would also solve the scalability limit above.