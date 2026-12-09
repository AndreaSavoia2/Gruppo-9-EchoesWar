# README Echoes' War - game-app

**Italiano** · [English](README.en.md)

## Intestazione

| Campo | Valore |
|---|---|
| Parte | game-app |
| Autore | Flavio Ricci, @just-flavio |
| Repo / cartella | `frontend/game-app` |
| Ultimo aggiornamento | 8 dicembre 2026 |
| Stato | in corso (mancano screenshot e JSDoc in HTML, vedi sezioni 12 e 13) |

---

## 1. Cos'è

- La piattaforma di gioco di Echoes' War: è dove il giocatore accede, gioca le partite, gestisce collezione e mazzi, apre le buste, scambia carte e sfida gli amici.
- È rivolta ai **giocatori registrati**. Solo le pagine di accesso (login, registrazione, conferma email, password dimenticata) sono aperte a tutti.
- Lingue: **italiano** (predefinita) e **inglese**. La lingua arriva dal sito statico con `?lang=en` oppure si sceglie in Profilo → Lingua, e resta salvata nel browser.

## 2. Tecnologie

| Tecnologia | Versione | Perché |
|---|---|---|
| React | 19 | pagine fatte a componenti, riusati in molte schermate (carta, barra in alto, modali) |
| React Router | 8 | un indirizzo per ogni pagina, compreso il tasto "indietro" del browser |
| Vite | 8 | avvio veloce in sviluppo e build per la produzione |
| Sass (SCSS) | 1.108 | stili con le variabili di `frontend/shared` e la convenzione BEM |
| oxlint | 1.90 | controllo del codice (`npm run lint`) |

Scelte non ovvie dal `package.json`:
- **Nessuna libreria di grafica, animazioni o stato globale**: le animazioni (apertura buste, battaglia) sono CSS puro, lo stato condiviso usa il Context di React.
- **Nessuna libreria per le traduzioni**: una piccola funzione `t()` con due file di testi (vedi sezione 8).
- **Pagine caricate solo quando si aprono** (`React.lazy`): il file JS iniziale passa da 525 KB a 245 KB.

## 3. Avvio

**Prerequisiti:** Node.js 20.19 o più recente (richiesto da Vite 8), il backend avviato con Docker (vedi `backend/README.md` nel ramo `backend`).

**Installazione:**

```bash
npm install
```

**Comandi:**

| Comando | Cosa fa |
|---|---|
| `npm run dev` | avvia la app in sviluppo su `http://localhost:5173` |
| `npm run build` | crea la versione per la produzione nella cartella `dist/` |
| `npm run preview` | apre la versione di `dist/`, per provarla com'è in produzione (stessa porta 5173) |
| `npm run lint` | controlla il codice con oxlint |

**Porta fissa 5173:** il sito statico ha i link "Accedi" / "Registrati" verso `http://localhost:5173/login?lang=...`, e il backend scrive lo stesso indirizzo nelle email (conferma account, password dimenticata). Se la porta è occupata Vite si ferma invece di cambiarla, così i link non si rompono (`strictPort` in `vite.config.js`).

**Variabili d'ambiente:** copiare `.env.example`, rinominarlo `.env` e compilarlo. Il `.env` non va mai su GitHub.

| Variabile | A cosa serve | Esempio |
|---|---|---|
| `VITE_API_URL` | indirizzo del backend (finisce con `/api/v1`) | `http://localhost:8080/api/v1` |
| `VITE_SITE_URL` | indirizzo del sito statico, per i link a Termini e Privacy nella registrazione | `http://localhost:3000/` |

**Provare il collegamento con le altre parti:**
1. Backend avviato (Docker), con la app tra le origini permesse: `CORS_ALLOWED_ORIGINS=http://localhost:5173` nel `.env` del backend.
2. Sito statico avviato (`npm run dev` in `frontend/website`, porta 3000).
3. Game-app avviata (`npm run dev` qui, porta 5173).
4. Dal sito, cliccare "Accedi": si apre il login della game-app nella stessa lingua del sito.
5. Registrarsi: l'email di conferma si legge su Mailpit (`http://localhost:8025`) e il link riporta alla game-app (`/verify-email?token=...`).

## 4. Struttura delle cartelle

```
game-app/
  index.html        pagina unica della app (titolo, meta description, preconnect)
  vite.config.js    porta fissa 5173 e permesso di leggere frontend/shared
  .env.example      modello delle variabili d'ambiente
  public/
    icons/          icone della app (menu, frecce, Echi)
    images/         sfondi, busta, dorso e pila dei mazzi (WebP)
    robots.txt      cosa possono guardare i motori di ricerca (sezione 10)
    sitemap.xml     le pagine pubbliche (sezione 10)
  src/
    api/            chiamate al backend, un file per sezione (client.js = base comune e token)
    components/     componenti riusabili, ognuno con il suo .scss
      card/         la carta di gioco disegnata a livelli
      collection/, decks/, friends/, match/, packs/, replay/, trades/   componenti di ogni sezione
    context/        dati dell'utente condivisi da tutta la app
    data/           dati fissi (menu, regole, rarità, zone della cornice delle carte)
    hooks/          hook riusabili (connessione, conto alla rovescia, azioni sulle richieste)
    i18n/           testi in italiano e inglese e funzione t()
    pages/          una pagina per schermata, ognuna con il suo .scss
    styles/         stile principale, base, animazioni e variabili solo della app
    utils/          funzioni di aiuto (date, lingua, password...)
  docs/
    come-funziona.md  come funziona la app dentro: avvio, pagine, server, token, errori (in inglese: how-it-works.md)
    api-status.md     cosa è collegato al backend e cosa manca
    login.md          come funzionano accesso, registrazione e token
    project-map.md    a cosa serve ogni parte del progetto e ogni file
    translations.md   come funzionano i testi italiano / inglese
    screenshots/      immagini di tutte le pagine, mobile e desktop (sezione 12)
```

## 5. Pagine o rotte

Le pagine hanno **lo stesso indirizzo in italiano e in inglese**: l'inglese si ottiene con `?lang=en` (es. `/login?lang=en`) oppure scegliendo la lingua nel Profilo.

**Pagine pubbliche**

| Pagina | URL | Indicizzata |
|---|---|---|
| Accesso | `/login` | sì |
| Registrazione | `/register` | sì |
| Conferma email (anche link scaduto o già usato) | `/verify-email?token=...` | no |
| Password dimenticata | `/forgot-password` | no |
| Nuova password | `/reset-password?token=...` | no |

**Pagine dopo il login** (nessuna è indicizzata)

| Pagina | URL |
|---|---|
| Home | `/` |
| Primo accesso (scelta del mazzo iniziale) | `/welcome` |
| Gioca | `/play` |
| Partita casuale: scelta del mazzo | `/play/random` |
| Ricerca avversario | `/play/search/:id` |
| Sfida un amico: scelta amico | `/play/friend` |
| Sfida un amico: scelta mazzo | `/play/friend/:userId` |
| Attesa della risposta dell'amico | `/challenge/:id` |
| Risultato partita | `/match/:id` |
| Dettagli partita | `/match/:id/details` |
| Battaglia animata | `/match/:id/battle` |
| Replay | `/match/:id/replay` |
| Collezione | `/collection` |
| Dettaglio carta | `/collection/card/:id` |
| Buste | `/collection/packs` |
| Mazzi | `/collection/decks` |
| Crea mazzo: scelta degli Echi | `/collection/decks/new` |
| Crea mazzo: scelta delle carte | `/collection/decks/new/cards` |
| Modifica mazzo | `/collection/decks/:id` |
| Scambi | `/trades` |
| Nuova proposta di scambio | `/trades/new` |
| Conferma scambio | `/trades/:id` |
| Amici | `/friends` |
| Richieste (amicizie e sfide ricevute) | `/requests` |
| Accetta sfida: scelta mazzo | `/requests/:id/deck` |
| Negozio | `/shop` |
| Profilo | `/profile` |
| Dati dell'account | `/profile/data` |
| Cambia password | `/profile/password` |
| Lingua | `/profile/language` |
| Prove degli Echi (missioni) | `/missions` |
| Cronologia partite | `/history` |
| Qualsiasi altro indirizzo | pagina "Presto disponibile" |

## 6. Collegamento al backend

Il percorso completo di una richiesta, dal clic al server, è spiegato in [`docs/come-funziona.md`](docs/come-funziona.md).

- **Endpoint usati:** l'elenco completo, pagina per pagina, è in [`docs/api-status.md`](docs/api-status.md). Tutti i percorsi iniziano con `/api/v1`. La documentazione Swagger del backend è su `http://localhost:8080/swagger-ui.html` quando il backend è avviato.
- **Pubblici:** `/auth/login`, `/auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/password-reset/*`, `/auth/csrf`, `/auth/refresh`, `/public/catalogs`.
- **Con login:** tutti gli altri. La app manda il token JWT nell'intestazione `Authorization: Bearer ...`.
- **Tempo reale:** WebSocket `/private/notifications/ws` per le nuove richieste di amicizia, sfide e proposte di scambio (`src/api/notifications.js`): pallino del menu e liste si aggiornano subito. Dettagli in [`docs/come-funziona.md`](docs/come-funziona.md).
- **Token:** dura 15 minuti. Quando scade, la app ne chiede uno nuovo da sola con il cookie di refresh e ripete la richiesta. Se non si può rinnovare, torna al login con il messaggio "sessione scaduta". Dettagli in [`docs/login.md`](docs/login.md).
- **Dove sono le chiamate:** `src/api/*.js`. Il backend risponde `{ timestamp, httpStatus, message, data }`: `client.js` passa alle pagine solo `data`, `backend.js` traduce i dati (es. le carte) nel formato usato dalle pagine.
- **Caricamento:** le liste mostrano uno "scheletro" grigio (`Skeleton`) mentre i dati arrivano. Le liste a pagine del backend (10 elementi per pagina) scaricano la prima pagina, poi tutte le altre insieme.
- **Errori:**
  - senza connessione: schermata "Sei offline", e la app riprova quando la rete torna (`useOnline`);
  - backend spento: pagina di errore con il pulsante "Riprova";
  - errori di un modulo (es. email già usata): messaggio sotto il campo, letto anche dallo screen reader (`role="alert"`);
  - partita, sfida e ricerca avversario controllano lo stato ogni 2 secondi finché il backend non risponde "pronto".

## 7. Uso di `shared/`

**Cosa si importa da `shared/styles`:**

| File | Alias | Uso |
|---|---|---|
| `main.scss` | - | font, reset e stili del testo comuni, importato una volta in `src/styles/main.scss` |
| `_colors.scss` | `c.` | tutti i colori (es. `c.$color-text-primary`) |
| `_spacing.scss` | `sp.` | spaziature e margini |
| `_breakpoints.scss` | `bp.` | breakpoint tablet (768px) e desktop (1024px) |
| `_typography-vars.scss` | `t.` | dimensioni e famiglie dei testi |
| `_buttons.scss` | `b.` | stile dei bottoni dorati |

**Da `shared/assets`:** i font (Cinzel, Inter, EB Garamond, ...), caricati da `shared/styles/main.scss`.

**Cose non condivise, e perché:**
- `src/styles/_variables.scss` (`v.`): pochi valori usati solo dalla app (es. altezza della barra in basso su mobile, colori delle rarità delle carte). Non servono al sito né al backoffice.
- Le icone e gli sfondi in `public/` sono solo della app (menu, Echi, sfondi delle pagine).
- Le immagini delle carte (illustrazioni, cornici, maschere, icone di scuola ed Eco) non sono né qui né in `shared/`: arrivano dal backend come indirizzi.

## 8. Scelte e motivazioni

| Scelta | Valore | Perché |
|---|---|---|
| Breakpoint | mobile prima, poi desktop da 1024px (`bp.$bp-desktop`); tablet da 768px solo in pochi casi | il Figma ha due versioni, mobile e desktop: il tablet usa quella mobile allargata, tranne dove lo spazio lo richiede (es. griglie) |
| Carta disegnata a livelli | illustrazione + cornice + colore dell'Eco + icone, e sopra i testi in HTML | ATK e DEF cambiano durante la battaglia senza ridisegnare l'immagine, e lo screen reader legge la carta |
| Colore dell'Eco con un filtro SVG | non con `mask-image` del CSS | `mask-image` richiede intestazioni CORS sul server delle immagini, il filtro SVG no |
| Carta adattabile | tutte le misure in "punti carta" (750 × 1050) | la stessa carta va bene nella griglia, nel dettaglio e nella battaglia |
| Collezione | 12 carte per pagina, filtri applicati nel browser | 12 si divide bene per tutte le griglie: 3 righe da 4 su desktop, 4 da 3 su tablet, 6 da 2 su mobile; il backend non ha ancora i filtri |
| Prima fila della collezione | le prime 4 carte scaricano subito le immagini | sono visibili senza scorrere; le altre aspettano (lazy) |
| Password | da 12 a 72 caratteri, con maiuscola, minuscola, numero e carattere speciale | stesse regole del backend; 72 è il limite di bcrypt (in byte: "è" conta 2) |
| Nome utente | massimo 20 caratteri | è il nome con cui gli amici ti cercano: deve stare intero nelle liste |
| "Ricordami" | con la spunta il token resta nel browser (localStorage), senza solo nella scheda (sessionStorage) | chi usa un computer condiviso esce chiudendo la scheda |
| Conferma email | dopo l'attivazione, login automatico dopo 10 secondi, con "Resta su questa pagina" | il tempo per leggere il messaggio, ma chi vuole restare può fermare il conto alla rovescia |
| Controllo dello stato | ogni 2 secondi (ricerca avversario, sfida, partita) | il backend non ha notifiche in tempo reale: 2 secondi danno una risposta rapida senza troppe richieste |
| Mazzi | massimo 20 | stesso limite del backend |
| Traduzioni | `t('chiave')` con due file, `it.js` e `en.js` | due lingue e testi semplici: una libreria (es. i18next) sarebbe stata più pesante del necessario |
| Immagini | WebP, ridimensionate alla misura mostrata | da circa 20 MB di PNG a circa 1,4 MB, stessa qualità a schermo |
| Pagine | caricate solo quando si aprono, tranne Login e Home | sono le prime che si aprono: tutte le altre arrivano dopo |

**Alternative scartate:**
- **Carta come immagine unica** (già pronta dal backend): scartata perché i valori non potrebbero cambiare in battaglia e lo screen reader non leggerebbe niente.
- **Animazioni con una libreria** (es. Framer Motion): scartata perché bastava il CSS, che rispetta già "riduci movimento" del sistema.
- **Un breakpoint tablet completo**: scartato perché il Figma non ha la versione tablet.

## 9. Accessibilità

**Cosa è stato fatto:**
- **Landmark:** `<header>`, `<nav>`, `<main>` in ogni pagina; il menu indica la pagina attuale con `aria-current="page"`.
- **Lingua:** `<html lang="it">` oppure `"en"` cambia insieme alla lingua scelta, così lo screen reader pronuncia bene.
- **Focus:** contorno visibile con `:focus-visible` (nei campi dei moduli il contorno è sull'intero riquadro). Quando si apre un modale il focus entra nel modale, ed Esc lo chiude. Nell'apertura delle buste il focus segue le fasi (busta, carte, riepilogo). Dopo azioni che fanno sparire un bottone (es. "Gira tutte", "Resta su questa pagina") il focus va sul controllo successivo invece di perdersi.
- **Moduli:** ogni campo ha la sua etichetta; errori collegati al campo (`aria-describedby`, `aria-invalid`) e annunciati (`role="alert"`); le regole della password dicono "fatto" / "manca" anche allo screen reader.
- **Annunci:** risultati di ricerche, filtri e aperture delle buste annunciati con zone `aria-live` (testo nascosto alla vista con `.visually-hidden`).
- **Carte:** ogni carta ha un `aria-label` con tutto il contenuto in ordine (nome, rarità, Eco, scuola, costo, ATK, DEF, effetto).
- **Contrasto:** colori di `shared` controllati; il testo "Leggendaria" usa il marrone dorato perché il giallo dei bordi non arrivava a 4.5:1.
- **Movimento:** tutte le animazioni rispettano `prefers-reduced-motion` (apertura buste e battaglia diventano istantanee).
- **Bersagli touch:** bottoni piccoli (es. − e + nelle buste) con area di tocco di almeno 44 × 44 px.

**Come è stato verificato:**
- Lighthouse, categoria Accessibilità: **100** su tutte le pagine misurate (sezione 11).
- Navigazione solo da tastiera (Tab) su login e registrazione: l'ordine segue quello visivo (campi, mostra password, Ricordami / consenso, link) e ogni elemento ha il contorno di focus.

## 10. SEO

Solo **login** e **registrazione** sono indicizzabili, in italiano e in inglese:

| File | Cosa fa |
|---|---|
| `public/robots.txt` | permette `/login` e `/register` (e i file della app che servono a disegnarle), blocca tutto il resto |
| `public/sitemap.xml` | le 4 pagine pubbliche (login e registrazione, in italiano e con `?lang=en`) con i collegamenti `hreflang` tra le due lingue |
| `index.html` | `<title>` e `<meta name="description">` in italiano; con `?lang=en` la descrizione diventa inglese (`applyLanguage()` in `src/utils/language.js`) |

**Perché le altre pagine no:** richiedono il login. Un motore di ricerca vedrebbe solo di nuovo la pagina di accesso, quindi indicizzarle non serve e creerebbe doppioni. Per questo Lighthouse SEO su una pagina dopo il login dice "bloccata da robots.txt": è voluto.

**Indirizzo:** il gioco non è online. Sitemap e robots.txt usano `https://app.echoeswar.it`, in linea con il sito (`https://echoeswar.it`); i commenti dei due file dicono dove cambiarlo.

Lighthouse SEO su login e registrazione: **100**.

## 11. Performance

Lighthouse 12, misurato il **7 dicembre 2026** sulla build di produzione (`npm run build` + `npm run preview`) con il backend in locale. Mobile = telefono simulato con 4G lento.

**Le due misure di questa sezione**

| | Misura standard (tabella qui sotto) | Miglior caso (più in basso) |
|---|---|---|
| Rete | mobile: 4G lento simulato · desktop: connessione via cavo simulata (40 ms, 10 Mbit/s) | nessun rallentamento |
| Processore | mobile: rallentato 4 volte · desktop: velocità normale | velocità normale |
| Cosa mostra | la pagina su un telefono lento: è il voto di serie di Lighthouse | se il limite è il codice delle pagine o l'attesa dei dati |
| Data | 7 dicembre 2026 | 8 dicembre 2026 |

**Come rifarle.** Lighthouse da terminale, con il backend acceso. Le pagine richiedono il login, quindi Lighthouse usa una finestra di Chrome in cui si è già entrati:

1. Build di produzione: `npm run build`, poi `npx vite preview --port 5173 --strictPort` (porta 5173, la stessa permessa dal backend in `CORS_ALLOWED_ORIGINS`).
2. Chrome con la porta di debug e un profilo separato (percorso di Windows; su macOS e Linux cambia):
   `"C:\Program Files\Google\Chrome\Application\chrome.exe" --remote-debugging-port=9222 --user-data-dir="%TEMP%\lighthouse-profilo"`
3. In quella finestra: login su `http://localhost:5173/login` con **Ricordami** spuntato. La finestra resta aperta.
4. Lighthouse su una pagina (cambiare l'indirizzo per le altre):

```bash
# Misura standard, mobile (per desktop aggiungere --preset=desktop)
npx --yes lighthouse@12 http://localhost:5173/collection --port=9222 --disable-storage-reset --only-categories=performance,accessibility,best-practices --view

# Miglior caso, mobile (per desktop aggiungere --preset=desktop)
npx --yes lighthouse@12 http://localhost:5173/collection --port=9222 --disable-storage-reset --only-categories=performance,accessibility,best-practices --throttling-method=devtools --throttling.rttMs=0 --throttling.throughputKbps=0 --throttling.requestLatencyMs=0 --throttling.downloadThroughputKbps=0 --throttling.uploadThroughputKbps=0 --throttling.cpuSlowdownMultiplier=1 --view
```

- `--port=9222`: usa la finestra di Chrome del passo 2.
- `--disable-storage-reset`: non cancella il token prima della prova (altrimenti Lighthouse misura la pagina di login).
- `--throttling...` con tutti `0` e `cpuSlowdownMultiplier=1`: nessun rallentamento di rete e di processore.
- `--only-categories`: niente SEO, perché le pagine dopo il login sono bloccate da `robots.txt` apposta (sezione 10).

I voti cambiano un po' da un computer all'altro e tra una misura e l'altra.

| Pagina | Mobile | Desktop | Accessibilità |
|---|---|---|---|
| Login | 100 | 100 | 100 |
| Home | 89-90 | 99-100 | 100 |
| Collezione | 89 | 85 | 100 |
| Dettaglio carta | 73 | 95 | 100 |
| Amici | 93 | 100 | 100 |
| Crea mazzo (scelta carte) | 71 | 99 | 100 |
| Buste | 93 | 100 | 100 |

**Cosa è stato fatto:** immagini in WebP alla misura mostrata, pagine caricate quando si aprono, immagini delle carte in lazy (tranne quelle visibili subito), pagine del backend scaricate in parallelo.

**Perché alcune pagine restano sotto 90**

Il voto di performance dipende soprattutto dall'**LCP** (Largest Contentful Paint), cioè da quanto tempo passa prima che compaia l'elemento più grande della pagina. Nei report del 7 dicembre è l'LCP a togliere punti. Gli altri valori sono buoni su tutte le pagine:
- il blocco del browser (TBT) resta sotto 150 ms;
- gli spostamenti della pagina (CLS) sono quasi 0.

| Pagina | Voto | LCP | Elemento più grande | Perché compare tardi |
|---|---|---|---|---|
| Home (mobile) | 89-90 | 3,5 s | il saluto "Ciao, …" | viene scritto solo quando arrivano i dati dell'utente (`/auth/me`): 3 s su 3,5 sono attesa. È al limite e cambia di 1 punto tra una misura e l'altra |
| Collezione (mobile) | 89 | 3,4 s | l'immagine in cima | compare solo dopo il codice della pagina (che si scarica quando la pagina si apre) e gli stili: circa 2,7 s su 3,4 sono attesa |
| Collezione (desktop) | 85 | 2,8 s | una carta della griglia | la griglia compare solo dopo **tutte** le pagine della collezione (5 richieste da 10 carte). Poi si scarica la cornice: 750 × 1050 px per una carta mostrata a 239 × 334 |
| Dettaglio carta (mobile) | 73 | 8,1 s | la carta grande | per mostrare **una** carta l'app scarica tutta la collezione, perché non c'è una chiamata per una carta sola: 6,2 s su 8,1 sono questa attesa. Poi si scarica la cornice leggendaria (401 KB) |
| Crea mazzo (mobile) | 71 | 13 s | una carta della lista | come il Dettaglio carta (tutta la collezione), più 21 immagini del backend, circa 2,1 MB |

Le cause vengono dal backend, non dal codice delle pagine:
- **La collezione arriva a pagine da 10 e non c'è una chiamata per una carta sola.** L'app chiede la prima pagina per sapere quante sono, poi le altre insieme (`allPages` in `src/api/backend.js`). Sono comunque due giri di attesa prima di vedere le carte.
- **Ogni chiamata al backend sono due richieste.** Il browser manda prima un controllo CORS (`OPTIONS`) e poi la richiesta vera, perché app e backend sono su porte diverse e la richiesta ha il token. Con il 4G lento simulato, ogni richiesta in più costa.
- **Le immagini delle carte sono grandi.** Le cornici sono 750 × 1050 px e pesano da 237 a 401 KB, anche quando la carta è piccola. Il frontend non può chiedere una misura più piccola. Prova fatta: comprimere le cornici ha dato solo +4 punti al Dettaglio carta e +1 a Crea mazzo, quindi su mobile non sono la causa principale. Su Collezione desktop invece Lighthouse stima circa 1,4 s di LCP in meno con immagini della misura giusta.

**Prova nel miglior caso (8 dicembre 2026)**

Stessa build di produzione e stesse pagine, ma **senza rallentare rete e processore**, come su un computer veloce con una buona connessione. Serve a capire se il limite è il codice delle pagine o il percorso dei dati.

| Pagina | Mobile | Desktop | LCP mobile | LCP desktop |
|---|---|---|---|---|
| Login | 100 | 100 | 0,1 s | 0,2 s |
| Home | 100 | 100 | 0,3 s | 0,3 s |
| Collezione | 100 | 100 | 0,2 s | 0,6 s |
| Dettaglio carta | 100 | 100 | 0,4 s | 0,4 s |
| Amici | 100 | 100 | 0,3 s | 0,3 s |
| Crea mazzo (scelta carte) | 100 | 100 | 0,6 s | 0,3 s |
| Buste | 100 | 100 | 0,3 s | 0,3 s |

Accessibilità 100 su tutte le pagine. Best practices 100, tranne Collezione, Dettaglio carta e Crea mazzo su mobile (96): il testo dell'effetto dentro le carte piccole è di circa 8,6 px e Lighthouse chiede almeno 12 px.

**Cosa dice la prova:** con una connessione veloce tutte le pagine sono a 100. Il codice delle pagine quindi non è lento: il voto scende solo quando ogni richiesta al backend costa tempo, come nel 4G lento simulato. Questo conferma le cause scritte sopra.

**Miglioramenti possibili, non fatti per mancanza di tempo**

| Chi | Cosa | Effetto atteso |
|---|---|---|
| Backend | Una chiamata per una carta sola | Dettaglio carta: 1 richiesta invece di tutta la collezione (il guadagno più grande su mobile) |
| Backend | Pagine della collezione più grandi (oggi `@Max(10)`) o la collezione in una sola risposta | Collezione, Dettaglio carta e Crea mazzo: 1 richiesta invece di 5 |
| Backend | Cornici delle carte anche in una misura piccola (per esempio larga 300 px) | Collezione desktop: Lighthouse stima circa 1,4 s di LCP in meno |
| Team (messa online) | App e backend sullo stesso indirizzo | spariscono i controlli CORS: metà delle richieste |
| Frontend | Collezione tenuta in memoria tra le pagine (proposta nel branch `fe-game/collezione-in-memoria`) | navigazione Collezione → Dettaglio carta → Crea mazzo senza riscaricare. Il voto Lighthouse non cambia, perché misura ogni pagina da zero |
| Frontend | Quando il backend lo permette: alzare `PAGE_SIZE` in `src/api/backend.js` e usare la chiamata per una carta in `getCard()` (`src/api/collection.js`) | una o due righe per sfruttare i cambi del backend |
| Frontend | Nascondere il testo dell'effetto sulle carte più piccole (resta nel Dettaglio carta e nella carta ingrandita) | Best practices mobile da 96 a 100 |

Le modifiche del backend e della messa online sono da decidere col team.

**Tutti i report Lighthouse (9 dicembre 2026)**

I report di tutte le pagine sono in [`docs/lighthouse.zip`](docs/lighthouse.zip): 124 file HTML (31 pagine × italiano/inglese × desktop/mobile), fatti con lo script `genera-docs` (sezione 12) sulla build di produzione con il backend in locale. Nello ZIP c'è anche `RIEPILOGO.md`, con i 4 voti di ogni report.

- Quasi tutti i voti sono 100. Sotto 90 in Performance: Dati account su mobile (75–77) e Modifica mazzo su mobile (81).
- SEO 66 su tutte le pagine dopo il login: è voluto, perché `robots.txt` chiede ai motori di ricerca di non indicizzarle (senza account vedrebbero solo la pagina di accesso). Accesso e Registrazione hanno SEO 100.
- Mancano Sfida (scelta mazzo), Conferma scambio e Accetta sfida: nei dati di prova non c'era una sfida o uno scambio da aprire.

Per aprirli: estrarre lo ZIP e aprire un file `.html` con il browser.

## 12. Screenshot

Gli screenshot sono in `docs/screenshots/`, in formato WebP: uno per **mobile** (390 × 844, densità 2) e uno per **desktop** (1440 × 900), per ogni pagina della sezione 5.

Fatti l'8 dicembre 2026 sulla build di produzione, con il backend in locale, in italiano e con dati di prova (account di test, partite e scambi creati per l'occasione).

### Rifarli in automatico (script `genera-docs`)

Lo script `scripts/genera-docs.mjs` (stesso script del sito, adattato alla game-app) apre tutte le pagine e salva:

- screenshot **desktop** (1440 × 900) e **mobile** (375 × 812), in italiano e in inglese, in `docs/screenshots/desktop/` e `docs/screenshots/mobile/` (`<pagina>-<lingua>.png`);
- report **Lighthouse** desktop e mobile in `docs/lighthouse/` (`<pagina>-<lingua>-<dispositivo>.html`).

Per le pagine dopo il login fa l'accesso con un account di prova, poi usa la stessa sessione sia per gli screenshot sia per Lighthouse. Le pagine con un id (carta, mazzo, partita, scambio) prendono il primo elemento dalla pagina elenco: se non c'è (ad esempio nessuno scambio), la pagina viene saltata.

```bash
npm install
npx playwright install chromium
npm run dev
npm run docs -- --email nome@esempio.it --password la-tua-password
```

Opzioni: `--pagine home,collezione` (solo alcune pagine), `--solo-screenshot` (salta Lighthouse), `--url` (altro indirizzo, ad esempio `npm run preview` su 4173), `--browser msedge` o `--browser chrome` (usa Edge o Chrome già installati sul PC, se il download di Chromium non riesce). Le cartelle create pesano circa 200 MB e sono in `.gitignore`: i report Lighthouse si consegnano compressi in `docs/lighthouse.zip`.

| Pagina | URL | Mobile | Desktop |
|---|---|---|---|
| Accesso | `/login` | [mobile](docs/screenshots/accesso-mobile.webp) | [desktop](docs/screenshots/accesso-desktop.webp) |
| Registrazione | `/register` | [mobile](docs/screenshots/registrazione-mobile.webp) | [desktop](docs/screenshots/registrazione-desktop.webp) |
| Conferma email (account attivato) | `/verify-email` | [mobile](docs/screenshots/conferma-email-mobile.webp) | [desktop](docs/screenshots/conferma-email-desktop.webp) |
| Password dimenticata | `/forgot-password` | [mobile](docs/screenshots/password-dimenticata-mobile.webp) | [desktop](docs/screenshots/password-dimenticata-desktop.webp) |
| Nuova password | `/reset-password` | [mobile](docs/screenshots/nuova-password-mobile.webp) | [desktop](docs/screenshots/nuova-password-desktop.webp) |
| Home | `/` | [mobile](docs/screenshots/home-mobile.webp) | [desktop](docs/screenshots/home-desktop.webp) |
| Primo accesso | `/welcome` | [mobile](docs/screenshots/primo-accesso-mobile.webp) | [desktop](docs/screenshots/primo-accesso-desktop.webp) |
| Gioca | `/play` | [mobile](docs/screenshots/gioca-mobile.webp) | [desktop](docs/screenshots/gioca-desktop.webp) |
| Partita casuale: scelta del mazzo | `/play/random` | [mobile](docs/screenshots/partita-casuale-mazzo-mobile.webp) | [desktop](docs/screenshots/partita-casuale-mazzo-desktop.webp) |
| Ricerca avversario | `/play/search/:id` | [mobile](docs/screenshots/ricerca-avversario-mobile.webp) | [desktop](docs/screenshots/ricerca-avversario-desktop.webp) |
| Sfida un amico: scelta amico | `/play/friend` | [mobile](docs/screenshots/sfida-scelta-amico-mobile.webp) | [desktop](docs/screenshots/sfida-scelta-amico-desktop.webp) |
| Sfida un amico: scelta mazzo | `/play/friend/:userId` | [mobile](docs/screenshots/sfida-scelta-mazzo-mobile.webp) | [desktop](docs/screenshots/sfida-scelta-mazzo-desktop.webp) |
| Attesa della risposta dell'amico | `/challenge/:id` | [mobile](docs/screenshots/attesa-sfida-mobile.webp) | [desktop](docs/screenshots/attesa-sfida-desktop.webp) |
| Risultato partita | `/match/:id` | [mobile](docs/screenshots/risultato-partita-mobile.webp) | [desktop](docs/screenshots/risultato-partita-desktop.webp) |
| Dettagli partita | `/match/:id/details` | [mobile](docs/screenshots/dettagli-partita-mobile.webp) | [desktop](docs/screenshots/dettagli-partita-desktop.webp) |
| Battaglia animata | `/match/:id/battle` | [mobile](docs/screenshots/battaglia-mobile.webp) | [desktop](docs/screenshots/battaglia-desktop.webp) |
| Replay | `/match/:id/replay` | [mobile](docs/screenshots/replay-mobile.webp) | [desktop](docs/screenshots/replay-desktop.webp) |
| Collezione | `/collection` | [mobile](docs/screenshots/collezione-mobile.webp) | [desktop](docs/screenshots/collezione-desktop.webp) |
| Dettaglio carta | `/collection/card/:id` | [mobile](docs/screenshots/dettaglio-carta-mobile.webp) | [desktop](docs/screenshots/dettaglio-carta-desktop.webp) |
| Buste | `/collection/packs` | [mobile](docs/screenshots/buste-mobile.webp) | [desktop](docs/screenshots/buste-desktop.webp) |
| Mazzi | `/collection/decks` | [mobile](docs/screenshots/mazzi-mobile.webp) | [desktop](docs/screenshots/mazzi-desktop.webp) |
| Crea mazzo: scelta degli Echi | `/collection/decks/new` | [mobile](docs/screenshots/crea-mazzo-echi-mobile.webp) | [desktop](docs/screenshots/crea-mazzo-echi-desktop.webp) |
| Crea mazzo: scelta delle carte | `/collection/decks/new/cards` | [mobile](docs/screenshots/crea-mazzo-carte-mobile.webp) | [desktop](docs/screenshots/crea-mazzo-carte-desktop.webp) |
| Modifica mazzo | `/collection/decks/:id` | [mobile](docs/screenshots/modifica-mazzo-mobile.webp) | [desktop](docs/screenshots/modifica-mazzo-desktop.webp) |
| Scambi | `/trades` | [mobile](docs/screenshots/scambi-mobile.webp) | [desktop](docs/screenshots/scambi-desktop.webp) |
| Nuova proposta di scambio | `/trades/new` | [mobile](docs/screenshots/nuova-proposta-mobile.webp) | [desktop](docs/screenshots/nuova-proposta-desktop.webp) |
| Conferma scambio | `/trades/:id` | [mobile](docs/screenshots/conferma-scambio-mobile.webp) | [desktop](docs/screenshots/conferma-scambio-desktop.webp) |
| Amici | `/friends` | [mobile](docs/screenshots/amici-mobile.webp) | [desktop](docs/screenshots/amici-desktop.webp) |
| Richieste | `/requests` | [mobile](docs/screenshots/richieste-mobile.webp) | [desktop](docs/screenshots/richieste-desktop.webp) |
| Accetta sfida: scelta mazzo | `/requests/:id/deck` | [mobile](docs/screenshots/accetta-sfida-mazzo-mobile.webp) | [desktop](docs/screenshots/accetta-sfida-mazzo-desktop.webp) |
| Negozio | `/shop` | [mobile](docs/screenshots/negozio-mobile.webp) | [desktop](docs/screenshots/negozio-desktop.webp) |
| Profilo | `/profile` | [mobile](docs/screenshots/profilo-mobile.webp) | [desktop](docs/screenshots/profilo-desktop.webp) |
| Dati dell'account | `/profile/data` | [mobile](docs/screenshots/dati-account-mobile.webp) | [desktop](docs/screenshots/dati-account-desktop.webp) |
| Cambia password | `/profile/password` | [mobile](docs/screenshots/cambia-password-mobile.webp) | [desktop](docs/screenshots/cambia-password-desktop.webp) |
| Lingua | `/profile/language` | [mobile](docs/screenshots/lingua-mobile.webp) | [desktop](docs/screenshots/lingua-desktop.webp) |
| Prove degli Echi | `/missions` | [mobile](docs/screenshots/prove-degli-echi-mobile.webp) | [desktop](docs/screenshots/prove-degli-echi-desktop.webp) |
| Cronologia partite | `/history` | [mobile](docs/screenshots/cronologia-mobile.webp) | [desktop](docs/screenshots/cronologia-desktop.webp) |
| Presto disponibile (indirizzo sconosciuto) | qualsiasi altro indirizzo | [mobile](docs/screenshots/presto-disponibile-mobile.webp) | [desktop](docs/screenshots/presto-disponibile-desktop.webp) |

Esempio (Collezione, mobile e desktop):

<img src="docs/screenshots/collezione-mobile.webp" alt="Collezione su mobile" height="420"> <img src="docs/screenshots/collezione-desktop.webp" alt="Collezione su desktop" height="420">

## 13. JSDoc

- **Dove sono i commenti:** ogni componente, pagina, hook e funzione di `src/` ha un commento JSDoc sopra (`/** ... */`) con cosa fa, i parametri (`@param`) e cosa restituisce (`@returns`). Le funzioni in `src/api/` scrivono anche l'endpoint usato e la forma della risposta del backend.
- **Versione HTML:** non ancora generata. Verrà generata come ultimo passaggio, a codice e commenti completati.

## 14. Limiti noti e sviluppi futuri

| Cosa | Perché è rimasto aperto |
|---|---|
| Cronologia partite senza il nome dell'avversario | `/matches/completed` non lo manda: la lista mostra il mazzo usato |
| Scambi: si può chiedere qualsiasi carta | non c'è una chiamata per la collezione dell'amico: se l'amico non ha la carta, il backend rifiuta la proposta |
| Copie di una carta già nei mazzi (Dettaglio carta) | il backend non lo manda: la app mostra 0 |
| Dettaglio carta e Crea mazzo sotto 90 su mobile | dipende dal peso delle immagini e dalle chiamate del backend (sezione 11): da decidere col team |
| Link "Torna al sito" nelle pagine di accesso | da decidere col team |
| Screenshot e JSDoc in HTML | ultimi passaggi della documentazione (sezioni 12 e 13) |
