# README Echoes' War - Sito Statico

## Intestazione

| Campo | Valore |
|---|---|
| Parte | website (sito statico) |
| Autore | Alessia Masuzzo, @alessiamasuzzo |
| Repo / cartella | `frontend/website/` |
| Ultimo aggiornamento | 09/12/2026 |
| Stato | completo |

---

## 1. Cos'è

Pagine statiche pubbliche del sito di "Echoes' War", in italiano e inglese. Rivolto a visitatori e potenziali giocatori: presenta il gioco (regolamento, Echi e Scuole, carte, glossario) prima della registrazione e porta all'accesso nella game-app. Non contiene login, registrazione né area riservata: quelle sono nella game-app (React).

Il sito è pensato per essere consegnato e fatto girare in locale, non per essere pubblicato online: per questo l'indirizzo del backend e il link di accesso alla game-app restano fissi su `localhost` (vedi sezione 6 e 8).

## 2. Tecnologie

- **Vite 8** — build tool e server di sviluppo.
- **Sass (SCSS)** — fogli di stile, collegati direttamente dall'HTML (`<link rel="stylesheet" href="/_styles/main.scss">`), compilati da Vite.
- **`vite-plugin-html-inject`** — inserisce gli HTML partial (header, footer, head) nelle pagine, sia in sviluppo sia in build; supporta parametri (`{=$nome}`).
- Nessun framework JavaScript: logica scritta in JavaScript puro (ES modules), solo per la pagina Carte (le altre pagine sono statiche, con un piccolo script comune per menu e voce attiva, più un modulo condiviso per la lingua della pagina).

## 3. Avvio

- Prerequisiti: Node.js.
- Installazione: `npm install`
- Comandi:
  - `npm run dev` — server di sviluppo su `http://localhost:3000/`
  - `npm run build` — build di produzione in `dist/`
  - `npm run preview` — serve la build su `http://localhost:3000/` (stessa porta di `dev`, impostata fissa con `strictPort`)
- Nessuna variabile d'ambiente richiesta per il sito: l'indirizzo del backend è scritto fisso in `src/_js/api.js` (scelta motivata in sezione 8).
- Per provare il collegamento sito → game-app: `npm run dev` qui e, in un altro terminale, lo stesso nella cartella `game-app/` (porta 5173). Dal sito, i pulsanti "Inizia a giocare"/"Gioca ora" aprono `http://localhost:5173/login?lang=it` (o `en`) in una nuova scheda.

## 4. Struttura delle cartelle

```
website/
├── public/              file serviti così come sono: favicon, robots.txt, sitemap.xml, images/
├── src/
│   ├── _partials/       head.html, header-it/en.html, footer-it/en.html
│   ├── _styles/         main.scss (importa shared/ + stili del sito) e un partial per pagina/componente
│   ├── _js/             main.js (comune), language.js (lingua della pagina, comune), glossary.js, e i file della pagina Carte (api.js, card.js, cards.js, filters.js, pagination.js, fit-text.js, card-detail.js)
│   ├── index.html, regolamento/, echi-e-scuole/, carte/, glossario/, faq/, chi-siamo/, privacy/, termini-condizioni/, cookie/, 404.html   (IT)
│   └── en/              stessa struttura, versione inglese
└── docs/                documentazione: screenshots/, lighthouse/, jsdoc/
```

Una cartella per pagina con `index.html` (URL puliti con `/` finale); le cartelle che iniziano con `_` sono tecniche, non pagine.

## 5. Pagine o rotte

| Pagina | URL IT | URL EN | Indicizzata |
|---|---|---|---|
| Home | `/` | `/en/` | Sì |
| Regolamento | `/regolamento/` | `/en/rules/` | Sì |
| Echi e Scuole | `/echi-e-scuole/` | `/en/echoes-and-schools/` | Sì |
| Carte | `/carte/` | `/en/cards/` | Sì (la pagina, non le singole carte) |
| Glossario | `/glossario/` | `/en/glossary/` | Sì |
| FAQ | `/faq/` | `/en/faq/` | Sì |
| Chi siamo | `/chi-siamo/` | `/en/about-us/` | Sì |
| Privacy Policy | `/privacy/` | `/en/privacy-policy/` | Sì |
| Termini e condizioni | `/termini-condizioni/` | `/en/terms-and-conditions/` | Sì |
| Cookie Policy | `/cookie/` | `/en/cookie-policy/` | Sì |
| 404 | `404.html` | `en/404.html` | No (`noindex`) |

## 6. Collegamento al backend

- **Endpoint usato (solo nella pagina Carte):** `GET /api/v1/public/catalogs` — pubblico, nessun login richiesto. Parametri: `pageNumber`, `pageSize` (fino a 50, il catalogo attuale), `sortBy`, `direction`.
- `src/_js/api.js` (`fetchAllCards()`) scarica il catalogo con `pageSize=50`: con le attuali 50 carte basta una sola chiamata (`totalPages` è 1). La funzione resta comunque in grado di scaricare più pagine in parallelo se il catalogo crescesse oltre il `pageSize`.
- Indirizzo fisso: `http://localhost:8080/api/v1/public/catalogs` (vedi sezione 8, scelta deliberata).
- **Gestione errori:** rete irraggiungibile, stato HTTP non 2xx o risposta non nel formato atteso generano un messaggio d'errore mostrato all'utente (`#cards-error`, `role="alert"`), senza bloccare il resto della pagina.

## 7. Uso di `shared/`

- Importato da `src/_styles/main.scss`: font (`_fonts.scss`), reset (`_reset.scss`), tipografia (`_typography.scss`).
- Usati con namespace nei partial di stile: colori (`_colors.scss`), spaziature e raggi (`_spacing.scss`), breakpoint (`_breakpoints.scss`), mixin bottone dorato (`_buttons.scss`).
- **Eccezioni, non condivise:**
  - Icone degli Echi, favicon e logo restano in `public/images/` del sito (non in `shared/assets/`): un `<img>` non raggiunge `shared/` durante `npm run dev` (solo in build), quindi si tengono copie locali allineate agli originali.
  - Componente carta (SCSS + JS): implementazione propria del sito (misure in `em`, JS che costruisce gli elementi), diversa da quella React della game-app. Duplicazione accettata, non condivisa (decisione di gruppo, motivata dalla complessità di condividere la logica tra le due implementazioni).
  - Paginazione: stessa logica/aspetto della game-app ma implementazione separata (JS su HTML qui, componente React lì).

## 8. Scelte e motivazioni

- **Partial per header/footer/head, con `vite-plugin-html-inject`**: evita di ripetere la stessa marcatura in ogni pagina (una versione per lingua, `-it`/`-en`). Il plugin viene dalla sua repo GitHub (`donnikitos/vite-plugin-html-inject`), licenza MIT, piccolo e mantenuto da una sola persona; la versione è bloccata da `package-lock.json`. È una devDependency in più rispetto agli strumenti visti a corso, ma accettata perché non vincola in alcun modo l'output: il tag `<load>` viene sostituito sia in sviluppo sia in build, e il risultato finale resta HTML statico normale, senza nessun runtime aggiuntivo nel sito consegnato. Preferito a un vero linguaggio di template (es. Handlebars), che avrebbe introdotto una sintassi nuova da imparare.
- **Catalogo carte scaricato per intero e impaginato lato client** (non con la paginazione nativa del backend): l'endpoint pubblico non supporta filtri, quindi filtrare lato server avrebbe mostrato solo le carte della pagina corrente. Scaricando tutto il catalogo una volta, i filtri (Scuola, Eco, Rarità, Abilità) lavorano sull'intero set e le opzioni dei menu si costruiscono dai dati reali. Limite accettato: con migliaia di carte il caricamento iniziale peggiorerebbe; con 50 carte non è un problema.
  - **`pageSize`**: dato che i filtri lavorano comunque lato client su tutto il catalogo, ha senso scaricare tutte le 50 carte con una sola chiamata; per questo `PAGE_SIZE` è impostato a 50. Il backend supporta questo limite (inizialmente era più basso: il valore 50 è stato scelto apposta per coprire l'intero catalogo in un'unica richiesta). Quando i filtri saranno spostati lato backend, l'impaginazione tornerà comunque coerente con quella del server.
- **Pagina Carte non indicizzata per singola carta**: si rinuncia alla SEO della scheda-carta singola in cambio di un catalogo sempre aggiornato dal backoffice, senza dover rigenerare pagine statiche a ogni carta nuova/modificata.
- **Breadcrumb mantenute** in tutte le pagine interne, con `BreadcrumbList` nel JSON-LD.
- **Login fuori dal sito statico, dentro la game-app (React)**: accesso, registrazione e password dimenticata vivono nella game-app, non nel sito; dal sito solo link diretti (`?lang=it|en`), aperti in nuova scheda con avviso per screen reader. Motivo: il token di accesso va salvato e riletto nella stessa origine che lo usa per le chiamate autenticate. Sito e game-app girano su porte diverse (`3000` e `5173`), quindi per il browser sono due origini diverse e **non condividono il `localStorage`**: un token salvato dal sito non sarebbe leggibile dalla game-app. Mettere login/registrazione direttamente nella game-app evita qualsiasi passaggio di token tra le due origini. In più, il sito è pensato come HTML statico (per la SEO e la semplicità): gestire stato di accesso, redirect ed errori di autenticazione è un compito dinamico, più naturale in un'app React che in pagine statiche.
- **Indirizzo del backend fisso su `localhost:8080`**: scelta deliberata, non un limite. Il progetto si consegna per essere fatto girare in locale (non pubblicato online), quindi non serve una variabile d'ambiente per un dominio di produzione.
- **Preload dell'immagine di intestazione, in un partial condiviso** (`_partials/header-photo-preload.html`, incluso in Home e in tutte le pagine interne): precarica con `<link rel="preload">` l'immagine di sfondo dell'intestazione, in due varianti (mobile/desktop) scelte con `media` così il browser scarica solo quella giusta, con `fetchpriority="high"`. Decisione presa dopo i report Lighthouse: quell'immagine è il Largest Contentful Paint di ogni pagina; senza preload il browser la scopre solo dopo aver letto il CSS, ritardando il caricamento percepito. Messo in un partial unico per non ripeterlo in ogni pagina e per aggiornare i due file una sola volta se cambiano.
- **Dominio segnaposto per SEO** (`https://echoeswar.it`, in `_partials/head.html`): usato per canonical, hreflang, Open Graph e sitemap in assenza di un dominio reale — unico punto da cambiare se mai venisse pubblicato.

## 9. Accessibilità

Obiettivo WCAG 2.1 AA. Fatto:
- Landmark semantici (`header`, `nav`, `main`, `footer`), link "salta al contenuto".
- FAQ con `details`/`summary`; glossario con `dl`/`dt`/`dd` (lettere attive solo se hanno termini).
- `aria-label` su icone e menu; `aria-expanded`/`aria-controls` sul bottone hamburger; `aria-current="page"` sul link attivo (impostato via JS).
- Focus sempre visibile; contrasto colori verificato (anche quello della carta, misurato per ogni combinazione Eco/rarità); aree cliccabili minime 44×44px.
- Nessuna informazione affidata solo al colore (Echi: colore + nome/icona).
- `prefers-reduced-motion` rispettato per animazioni (freccia hero, pulsante "Torna su").
- Annunci screen reader affidabili in Glossario e Carte (`role="status"`/`role="alert"` su contenitori già presenti nell'HTML, il JS ne cambia solo il testo).

Verificato con: checklist di accessibilità del gruppo, validator W3C, prova con sola tastiera, controllo responsive (mobile/tablet/desktop) su tutte le pagine.

**Punto ancora in discussione con le altre parti** (non bloccante): contrasto del colore del focus — oggi corretto localmente in `src/_styles/_focus.scss` (marrone, invece dell'oro del reset condiviso, che non raggiunge 3:1 su alcuni sfondi); la correzione definitiva in `shared/` è ancora da decidere insieme a game-app e backoffice.

## 10. SEO

- Per ogni pagina: `lang`, `title` e `meta description` unici, `canonical`, `hreflang` IT/EN + `x-default`, Open Graph, un solo `H1`.
- `robots.txt` e `sitemap.xml` con le versioni IT/EN.
- JSON-LD: `WebSite` + `Organization` in Home, `BreadcrumbList` nelle pagine interne, `FAQPage` (oltre a `BreadcrumbList`) nella FAQ; nessuno nella 404 (`noindex`, non indicizzata).
- Immagini in formato webp, con `alt`, `width`, `height`, `loading="lazy"` sotto la prima schermata.
- Pagina Carte: solo la parte statica della pagina (H1, breadcrumb, testo introduttivo) è indicizzabile; tutte le carte, senza eccezioni, arrivano dal backend tramite chiamata API e vengono costruite lato client, quindi non sono indicizzate.

## 11. Performance

Punteggi Lighthouse per pagina, misurati su build di produzione (`npm run build` + `npm run preview`), CPU/rete non caricate da altri processi in background. Report completi in `docs/lighthouse/desktop/` e `docs/lighthouse/mobile/`.

**Desktop**

| Pagina | Lingua | Performance | Accessibilità | Best Practices | SEO |
|---|---|---|---|---|---|
| Home | IT | 100 | 100 | 100 | 100 |
| Home | EN | 100 | 100 | 100 | 100 |
| Regolamento | IT | 100 | 100 | 100 | 100 |
| Regolamento | EN | 100 | 100 | 100 | 100 |
| Echi e Scuole | IT | 100 | 100 | 100 | 100 |
| Echi e Scuole | EN | 100 | 100 | 100 | 100 |
| Carte | IT | 100 | 100 | 100 | 100 |
| Carte | EN | 100 | 100 | 100 | 100 |
| Glossario | IT | 100 | 100 | 100 | 100 |
| Glossario | EN | 100 | 100 | 100 | 100 |
| FAQ | IT | 100 | 100 | 100 | 100 |
| FAQ | EN | 100 | 100 | 100 | 100 |
| Chi siamo | IT | 92 | 100 | 100 | 100 |
| Chi siamo | EN | 100 | 100 | 100 | 100 |
| Privacy | IT | 100 | 100 | 100 | 100 |
| Privacy | EN | 99 | 100 | 100 | 100 |
| Termini e condizioni | IT | 100 | 100 | 100 | 100 |
| Termini e condizioni | EN | 100 | 100 | 100 | 100 |
| Cookie | IT | 100 | 100 | 100 | 100 |
| Cookie | EN | 100 | 100 | 100 | 100 |
| 404 | IT | 100 | 100 | 100 | 58* |
| 404 | EN | 100 | 100 | 100 | 58* |

**Mobile**

| Pagina | Lingua | Performance | Accessibilità | Best Practices | SEO |
|---|---|---|---|---|---|
| Home | IT | 99 | 100 | 100 | 100 |
| Home | EN | 95 | 100 | 100 | 100 |
| Regolamento | IT | 98 | 100 | 100 | 100 |
| Regolamento | EN | 96 | 100 | 100 | 100 |
| Echi e Scuole | IT | 95 | 100 | 100 | 100 |
| Echi e Scuole | EN | 97 | 100 | 100 | 100 |
| Carte | IT | 93 | 100 | 100 | 100 |
| Carte | EN | 96 | 100 | 96 | 100 |
| Glossario | IT | 98 | 100 | 100 | 100 |
| Glossario | EN | 98 | 100 | 100 | 100 |
| FAQ | IT | 99 | 100 | 100 | 100 |
| FAQ | EN | 98 | 100 | 100 | 100 |
| Chi siamo | IT | 96 | 100 | 100 | 100 |
| Chi siamo | EN | 98 | 100 | 100 | 100 |
| Privacy | IT | 98 | 100 | 100 | 100 |
| Privacy | EN | 95 | 100 | 100 | 100 |
| Termini e condizioni | IT | 99 | 100 | 100 | 100 |
| Termini e condizioni | EN | 99 | 100 | 100 | 100 |
| Cookie | IT | 100 | 100 | 100 | 100 |
| Cookie | EN | 100 | 100 | 100 | 100 |
| 404 | IT | 100 | 100 | 100 | 58* |
| 404 | EN | 100 | 100 | 100 | 58* |

*\*Il punteggio SEO della 404 è basso di proposito: la pagina ha `noindex` e non deve essere indicizzata, quindi Lighthouse segnala correttamente l'assenza degli elementi SEO (non è un errore da correggere).*

### Pagina Carte: prestazioni su mobile e sviluppi futuri

I valori di Performance mobile in tabella sono misurazioni singole e possono variare leggermente da una prova all'altra. Un'analisi dedicata sulla pagina Carte (mediana di 3 prove, build di produzione, finestra in incognito) dà un quadro più stabile, utile a motivare gli interventi fatti e quelli ancora da fare:

**Stato attuale (Lighthouse mobile, mediana di 3 prove):** Performance 88 su `/carte/`, fino a 95 su `/en/cards/`. CLS 0,001, LCP circa 2,2 s. Su desktop: 100.

**Cosa limita il punteggio:** il tempo di blocco (TBT, circa 200–500 ms con CPU simulata 4 volte più lenta). Non dipende dalla rete, ma dal lavoro del browser per costruire e disegnare le carte: il frontend riceve tutto il catalogo (50 carte) per gestire filtri e ordinamento nel browser, e oggi crea l'HTML di tutte le carte, anche di quelle nelle pagine non visibili.

**Interventi già fatti:** carte segnaposto per evitare salti di layout, adattamento del testo ottimizzato (solo carte visibili, letture e scritture del layout separate), chiamate al catalogo in parallelo, preload della foto dell'header (vedi sezione 8).

**Sviluppi futuri:**
- **Frontend:** creare l'HTML solo per le carte della pagina corrente, mantenendo filtri e ordinamento sui dati dell'intero catalogo.
- **Backend:** paginazione, filtri e ordinamento per lingua lato server, così che il frontend riceva e costruisca solo le carte visibili.
- **Immagini delle carte:** miniature per la griglia (oggi illustrazioni da 728×580 mostrate a circa 180–300 px) e `Cache-Control` lungo sullo storage (oggi circa 1,3 MB per pagina, senza cache).

## 12. Screenshot

In `docs/screenshots/desktop/` e `docs/screenshots/mobile/`, nome file `nomepagina-lingua.png`. Coprono tutte le 11 pagine, IT ed EN (22 screenshot per dispositivo), più 2 screenshot aggiuntivi per dispositivo dello stato di errore della pagina Carte (`carte-error-en`/`carte-errore-it`, quando il backend non risponde).

## 13. JSDoc

- Commenti nel codice: `src/_js/*.js` (tutti i 10 file della logica del sito).
- HTML generato in `docs/jsdoc/`, con la configurazione `jsdoc.conf.json` (necessaria perché la cartella `_js` inizia per underscore, esclusa di default da JSDoc).
- Comando per rigenerare: `npx jsdoc src/_js -d docs/jsdoc -c jsdoc.conf.json`
- Nota: i tipi nei commenti usano la sintassi JSDoc semplice (es. `{Card}`, `{Array.<{code: string, label: string}>}`), non la sintassi `import('./file.js').Tipo` di TypeScript, non supportata dal generatore HTML classico.

## 14. Limiti noti e sviluppi futuri

- **Dominio segnaposto**: `https://echoeswar.it` usato per SEO/canonical/sitemap non è un dominio reale — da sostituire se il sito venisse mai pubblicato (oggi il progetto è pensato solo per girare in locale).
- **Scalabilità del catalogo carte**: la scelta di scaricare tutte le carte per far funzionare i filtri lato client non reggerebbe con un catalogo molto più grande delle attuali 50 carte.
- **Filtri lato backend (obiettivo futuro)**: aggiungere all'endpoint `/api/v1/public/catalogs` parametri di filtro (es. scuola, eco, rarità, effetto), per passare da un'impaginazione interamente lato client a una gestita dal server — risolverebbe anche il limite di scalabilità del punto precedente.