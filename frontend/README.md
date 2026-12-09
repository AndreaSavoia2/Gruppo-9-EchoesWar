# README Echoes' War - frontend

## Abstract

The frontend is split into three independent interfaces, each with its own build, plus a folder of resources shared between them: a public static website (plain HTML/JS, for SEO), a React game platform for registered users, and an HTML/JS backoffice for managing the card catalog. The split follows who can see what: free content needs to be indexable and simple, the logged-in game needs reusable components and fast re-rendering, and the catalog tools are restricted to admins. Section 5 explains this choice, and the others it led to, in full.

This is the general README of `frontend/`: it contains what is common to the three parts. Each part then has its own README, following the shared template, for its specific details (pages, SEO, accessibility, performance, JSDoc, known limitations):

- [`website/README.md`](./website/README.md)
- [`game-app/README.md`](./game-app/README.md)
- [`backoffice/README.md`](./backoffice/README.md)
- [`shared/README.md`](./shared/README.md) and [`shared/styles/README.md`](./shared/styles/README.md) (usage guide for the shared styles)

---

## Header

| Field | Value |
|---|---|
| Project | Echoes' War — frontend |
| Repo | `Gruppo-9-EchoesWar` |
| Folder | `frontend/` |
| Last updated | 09/12/2026 |
| Status | complete |

---

## Authors

| Name | GitHub |
|---|---|
| Alessia Masuzzo | `@alessiamasuzzo` |
| Flavio Ricci | `@just-flavio` |
| Leonardo Ore Ojeda | `@leonardoEliel` |

---

## 1. What it is

Echoes' War is a digital collectible card game. The frontend is split into three independent parts, plus a folder of shared resources:

| Folder | Owner | What it does | Technologies | Access | Indexed |
|---|---|---|---|---|---|
| `frontend/website/` | Alessia | Public pages of the website (rules, Echoes and Schools, cards, glossary, etc.) | HTML + SCSS + JS (Vite) | Open | Yes |
| `frontend/game-app/` | Flavio | Game platform: collection, decks, market, challenges | React + Vite + SCSS | Requires login | Only login and registration |
| `frontend/backoffice/` | Leonardo | Card catalog and pack management | HTML + SCSS + JS (Vite) | Restricted | No |
| `frontend/shared/` | Everyone, by agreement | Shared styles (colors, typography, spacing, breakpoints, gold button), fonts, icons | SCSS + assets | — | — |

Each part has its own, independent Vite build; the only thing they share is `frontend/shared/`.

## 2. General requirements and running everything together

- **Prerequisites:** Node.js. Each part has its own `node_modules/`: `npm install` must be run separately in `website/`, `game-app/` and `backoffice/`.
- **Backend:** website and backoffice call the public/private API of the Spring Boot backend; the game-app calls the authenticated API. The backend runs locally with Docker (see the backend's README) and is reachable at `http://localhost:8080`.
- **Fixed ports** (`strictPort`, so links between the parts don't break):

  | Part | Port | Why it's fixed |
  |---|---|---|
  | `website` | `3000` | The game-app links back to it for the Terms and Privacy pages (`VITE_SITE_URL`) |
  | `game-app` | `5173` | The website points here for "Log in"/"Start playing" (`?lang=it\|en`) |
  | `backoffice` | `5500` | No inbound links from other parts, but kept fixed for consistency |

- **Environment variables:** only the `game-app` needs them (`game-app/.env`, from `.env.example`):

  | Variable | What it's for |
  |---|---|
  | `VITE_API_URL` | Backend address (e.g. `http://localhost:8080/api/v1`) |
  | `VITE_SITE_URL` | Address of the static website, for the Terms and Privacy links in the registration form |

- **Running everything together** (to test the links between the parts): one terminal per folder, `npm run dev` in each. The backend must be started separately with Docker.

## 3. Data flow

```
Backoffice ──(private API, ROLE_ADMIN)──► Backend ──► Database (text and URLs)
                                            │      └─► S3 storage (images)
             ┌──────────────────────────────┴──────────────────┐
             ▼                                                 ▼
      Game-app React                                 Static website, Cards page
   (API with JWT token)                      (public catalog GET /api/v1/public/catalogs)
```

The backend accepts calls (CORS) from the frontend's development origins: `localhost:3000` (website), `5173` (game-app), `5500` (backoffice).

## 4. `shared/`

Folder for anything used by **at least two parts**: nothing used by only one goes in here. Full details, list of variables/mixins and usage examples in [`shared/README.md`](./shared/README.md) and [`shared/styles/README.md`](./shared/styles/README.md).

- **Inside:** color palette, typography (variables), spacing and radii, breakpoints, reset, fonts, gold button.
- **Outside, with the reason** (each part should explain this in its own README where it applies): Echo icons (the website can't reach `shared/` from HTML during `npm run dev`), favicon and logo (different files between website and game-app), card component (different implementations: JS on HTML in the website, React with container queries in the game-app), pagination (same logic, separate implementations).
- **Change rule:** before changing anything in `shared/`, the other parts are notified; PRs on `shared/` (`fe-shared/...`) are reviewed by everyone, because a change there shows up on all three parts.

## 5. Common technical choices and rationale

### Hybrid architecture: HTML/JS for public pages, React for the logged-in area

The frontend combines classic HTML, CSS and JS with ReactJS. The freely accessible, unauthenticated pages (`website/`: Home, About Us, FAQ, Glossary, Rules, etc.) are in **classic HTML, CSS and JS**: they need to exist on Google and be indexed, and plain HTML/JS sends code and content directly to search engines without needing external dependencies for SEO.

For the part where the user is logged in (`game-app/`: collection, decks, market, challenges), **ReactJS** is used instead, for three reasons:

1. **No SEO constraints**: it's a restricted area accessible only with login, so it doesn't need to be indexed.
2. **Reusable components**: it allows building reusable graphical blocks (cards, trade panels), reducing repeated code and the margin for error.
3. **Fast re-rendering and reactivity**: it updates only the element that changes instead of redrawing the whole interface; important in a game with constantly changing data (attack/defense, cards played, credit balance, deck constraints checked in real time).

This hybrid choice also makes it possible to split the work between frontend developers according to each person's skills.

**Session between website and game-app:** login happens through the Spring Boot backend's REST APIs; the authentication token (JWT) is saved in the browser at login. The website and game-app run on different ports (different origins for the browser) and don't share `localStorage`: that's why login, registration and forgotten password live only in the game-app (where the token is read and used), and the website only has direct links that open the game-app in a new tab.

**Maintenance cost:** having two code structures doesn't double maintenance time. The public HTML pages (FAQ, About Us, Contacts) are mostly static and change rarely; isolating the game logic in React (decks, trades, challenges) avoids mixing dynamic code with content pages, making both parts easier to maintain separately.

### From Tailwind CSS to SCSS

During the design phase, to keep a consistent style between the public HTML/JS pages and the React part, the initial choice was **Tailwind CSS**: a shared graphical configuration (palette, typography, spacing) to reuse identically across both technologies.

During development the group moved to **plain SCSS**, dropping Tailwind, for these reasons:

1. **Separation of concerns.** With Tailwind, styling is written as a sequence of classes directly in the HTML/JSX: the `class` attribute becomes very long and the styling ends up living in the markup instead of in dedicated files. With SCSS, styling stays in separate `.scss` sheets per page/component, and the HTML stays readable.
2. **Shared variables across three technologically different parts.** `website` is plain HTML/JS, `game-app` is React, `backoffice` is plain HTML/JS: with SCSS all three import the same `shared/styles/` with `@use` (colors, typography, spacing, breakpoints, gold button), with no need to align different build configurations.
3. **Cleaner HTML for the static website.** `website/` needs to stay simple HTML, mainly for SEO indexing: none of the very long `class` attributes typical of Tailwind's utility-first approach.

### Wireframe, Figma and in-code adjustments

Before development, the pages were sketched as hand-drawn wireframes on tablet, covering both the public site and the logged-in game flows (`docs/wireframe/`). These were then turned into a navigable Figma prototype, split across two pages: [static website](https://www.figma.com/design/Rn1lK4nJ2cAMWv2YPXJjr3/Mockup---EchoesWar?node-id=2044-863) and [dynamic site / game-app](https://www.figma.com/design/Rn1lK4nJ2cAMWv2YPXJjr3/Mockup---EchoesWar?node-id=225-576).

Once the Figma prototype was ready, the group reviewed it together and noted the aesthetic points to change. Those changes were made **directly in code**, not fed back into Figma: the Figma file reflects the prototype stage, not the final interface. A reference export of the relevant pages is kept in `docs/figma/` for documentation purposes.

The color variables defined in Figma were carried over as-is into the SCSS variables in `shared/styles/`, so the two stay consistent even where the layouts later diverged.

### Other shared choices

- **No templating framework for static HTML** (e.g. Handlebars): the website and backoffice use plain HTML partials (in the website, injected by `vite-plugin-html-inject`), to stay within the tools and skills covered in the course.
- **Units of measurement**: `rem` for text and spacing (1rem = 16px, value commented in px), `em` for breakpoints, `px` only for borders, shadows and the focus outline.
- **Mobile first**: base styles for mobile, media queries only to add tablet/desktop changes; the shared breakpoints are `$bp-tablet` (768px) and `$bp-desktop` (1024px).
- **Versioning**: one branch per feature (not per person), prefixes `fe-site/`, `fe-game/`, `fe-backoffice/`, `fe-shared/`; commits in Italian with a prefix (`feat:`, `fix:`, `style:`, `docs:`, `refactor:`); no PR can approve itself. Full rules in [`GIT_RULES.md`](./GIT_RULES.md).

## 6. Documentation per part

Each part (`website`, `game-app`, `backoffice`) has its own README following the same template and the same section order (What it is, Technologies, Getting started, Folder structure, Pages/Routes, Backend connection, Use of `shared/`, Part-specific choices and rationale, Accessibility, SEO, Performance, Screenshots, JSDoc, Known limitations), so they can be compared easily. The sections common to all three parts (general requirements, running everything together, data flow, `shared/` rules, cross-part technical choices) live only in this README, not repeated in the three others.