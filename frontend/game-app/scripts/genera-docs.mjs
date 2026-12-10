// Documentation helper: it is NOT part of the app code (it stays in scripts/, not in src/ or public/).
// It takes screenshots (desktop and mobile) and Lighthouse reports (desktop and mobile)
// of the game-app pages, in Italian and English, and saves them in docs/.
//
// Prerequisites (only once, from the frontend/game-app folder):
//   npm install
//   npx playwright install chromium
//
// Usage:
//   1. In a terminal: npm run dev   (app on http://localhost:5173, backend running)
//   2. In another terminal, from the frontend/game-app folder:
//      npm run docs -- --email nome@esempio.it --password la-tua-password
//
// For the Lighthouse scores of the README use the production build, with nothing else
// running on the PC (same method as the website):
//   npm run build && npm run preview      (app on http://localhost:4173)
//   npm run docs -- --url http://localhost:4173 --email ... --password ...
//
// Without --email and --password only the public pages are done (login, register, ...).
// Other options:
//   --pagine home,collezione   only these pages (names of the PAGES list)
//   --solo-screenshot          skips Lighthouse (much faster)
//   --url http://localhost:4173  another address (e.g. npm run preview)
//   --browser msedge           uses Microsoft Edge (already on Windows) or chrome (Google Chrome
//                              installed on the PC): no need for npx playwright install chromium

import { chromium } from 'playwright'
import lighthouse from 'lighthouse'
import desktopConfig from 'lighthouse/core/config/desktop-config.js'
import { mkdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DOCS_DIR = path.join(__dirname, '..', 'docs')

const { values: options } = parseArgs({
  options: {
    url: { type: 'string', default: 'http://localhost:5173' },
    email: { type: 'string' },
    password: { type: 'string' },
    pagine: { type: 'string' },
    'solo-screenshot': { type: 'boolean', default: false },
    browser: { type: 'string', default: 'chromium' },
  },
})

const BASE_URL = options.url.replace(/\/$/, '')
// Port where Lighthouse talks to the browser opened by Playwright
const DEBUG_PORT = 9333
const LANGUAGES = ['it', 'en']

// chromium = the browser downloaded by Playwright; msedge / chrome = the one installed on the PC
const BROWSERS = ['chromium', 'msedge', 'chrome']
if (!BROWSERS.includes(options.browser)) {
  console.error(`Errore: --browser deve essere uno di questi: ${BROWSERS.join(', ')}`)
  process.exit(1)
}
const LAUNCH = options.browser === 'chromium' ? {} : { channel: options.browser }

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 375, height: 812 },
}

// Page list. Same names as the screenshots already in the README (docs/screenshots).
//   path:  fixed address
//   find:  for pages with an id: the list page to open and the link to look for.
//          The id is read from the first matching link. If there is none
//          (e.g. no trade yet), the page is skipped with a message.
//   login: false for the pages that are seen without an account
//
// Not in the list, because they only exist during an action and visiting them changes data
// or shows a temporary state: /play/search/:id (opponent search), /challenge/:id (waiting
// for a challenge), /verify-email (link in the email), /welcome (only for new accounts).
const PAGES = [
  { name: 'accesso', path: '/login', login: false },
  { name: 'registrazione', path: '/register', login: false },
  { name: 'password-dimenticata', path: '/forgot-password', login: false },
  { name: 'nuova-password', path: '/reset-password?token=esempio', login: false },

  { name: 'home', path: '/' },
  { name: 'gioca', path: '/play' },
  { name: 'partita-casuale-mazzo', path: '/play/random' },
  { name: 'sfida-scelta-amico', path: '/play/friend' },
  { name: 'sfida-scelta-mazzo', find: { from: '/play/friend', link: /^\/play\/friend\/[^/?]+$/ } },
  { name: 'collezione', path: '/collection' },
  { name: 'dettaglio-carta', find: { from: '/collection', link: /^\/collection\/card\/\d+$/ } },
  { name: 'buste', path: '/collection/packs' },
  { name: 'mazzi', path: '/collection/decks' },
  { name: 'crea-mazzo-echi', path: '/collection/decks/new' },
  { name: 'crea-mazzo-carte', path: '/collection/decks/new/cards' },
  { name: 'modifica-mazzo', find: { from: '/collection/decks', link: /^\/collection\/decks\/\d+$/ } },
  { name: 'scambi', path: '/trades' },
  { name: 'nuova-proposta', path: '/trades/new' },
  { name: 'conferma-scambio', find: { from: '/trades', link: /^\/trades\/\d+$/ } },
  { name: 'amici', path: '/friends' },
  { name: 'richieste', path: '/requests' },
  { name: 'accetta-sfida-mazzo', find: { from: '/requests?tab=challenges', link: /^\/requests\/\d+\/deck$/ } },
  { name: 'negozio', path: '/shop' },
  { name: 'profilo', path: '/profile' },
  { name: 'dati-account', path: '/profile/data' },
  { name: 'cambia-password', path: '/profile/password' },
  { name: 'lingua', path: '/profile/language' },
  { name: 'prove-degli-echi', path: '/missions' },
  { name: 'cronologia', path: '/history' },
  { name: 'risultato-partita', find: { from: '/history', link: /^\/match\/\d+\/details$/, to: (l) => l.replace('/details', '') } },
  { name: 'dettagli-partita', find: { from: '/history', link: /^\/match\/\d+\/details$/ } },
  { name: 'battaglia', find: { from: '/history', link: /^\/match\/\d+\/details$/, to: (l) => l.replace('/details', '/battle') } },
  { name: 'replay', find: { from: '/history', link: /^\/match\/\d+\/details$/, to: (l) => l.replace('/details', '/replay') } },
  { name: 'presto-disponibile', path: '/pagina-che-non-esiste' },
]

/** Adds ?lang=it or ?lang=en to an address (the app reads the language from there). */
function withLanguage(address, language) {
  return `${address}${address.includes('?') ? '&' : '?'}lang=${language}`
}

/** Opens a page and waits until the data has arrived. */
async function open(page, address) {
  await page.goto(BASE_URL + address, { waitUntil: 'networkidle' })
  // Waits for the entry animations to end (not the endless ones, e.g. a spinner), at most 3 seconds
  await page.evaluate(() =>
    Promise.race([
      Promise.all(
        document
          .getAnimations()
          .filter((a) => a.effect?.getComputedTiming().iterations !== Infinity)
          .map((a) => a.finished.catch(() => {})),
      ),
      new Promise((resolve) => setTimeout(resolve, 3000)),
    ]),
  )
}

/** Logs in with the form of the app, ticking "Remember me" (token in localStorage). */
async function logIn(page) {
  await open(page, '/login')
  await page.fill('#email', options.email)
  await page.fill('#password', options.password)
  await page.check('.auth-form__check--remember input')
  await page.click('button[type=submit]')
  try {
    await page.waitForURL((url) => !url.pathname.startsWith('/login'), { timeout: 15000 })
  } catch {
    throw new Error('Login non riuscito: controlla email, password e che il backend sia acceso.')
  }
}

/** Builds the final address of every page, looking for the ids where needed. */
async function buildList(page, loggedIn) {
  const chosen = options.pagine?.split(',').map((n) => n.trim())
  const list = []
  for (const item of PAGES) {
    if (chosen && !chosen.includes(item.name)) continue
    const needsLogin = item.login !== false
    if (needsLogin && !loggedIn) continue

    let address = item.path
    if (item.find) {
      await open(page, item.find.from)
      const links = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')))
      const link = links.find((l) => item.find.link.test(l))
      if (!link) {
        console.log(`Salto ${item.name}: nessun link trovato in ${item.find.from}`)
        continue
      }
      address = item.find.to ? item.find.to(link) : link
    }
    list.push({ name: item.name, address, needsLogin })
  }
  return list
}

async function takeScreenshots(browser, list, storageState) {
  for (const device of Object.keys(VIEWPORTS)) {
    await mkdir(path.join(DOCS_DIR, 'screenshots', device), { recursive: true })
  }
  for (const device of Object.keys(VIEWPORTS)) {
    // Mobile like a phone: touch screen and sharp images
    const context = await browser.newContext({
      viewport: VIEWPORTS[device],
      ...(device === 'mobile' && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }),
    })
    const pages = {
      public: await context.newPage(),
      // The logged-in pages need a second context with the saved session
      private: storageState
        ? await (
            await browser.newContext({
              viewport: VIEWPORTS[device],
              storageState,
              ...(device === 'mobile' && { isMobile: true, hasTouch: true, deviceScaleFactor: 2 }),
            })
          ).newPage()
        : null,
    }
    for (const { name, address, needsLogin } of list) {
      const page = needsLogin ? pages.private : pages.public
      for (const language of LANGUAGES) {
        await open(page, withLanguage(address, language))
        const file = path.join(DOCS_DIR, 'screenshots', device, `${name}-${language}.png`)
        await page.screenshot({ path: file, fullPage: true })
        console.log(`Screenshot ${device}: ${name}-${language}.png`)
      }
    }
    await pages.private?.context().close()
    await context.close()
  }
}

async function runLighthouse(list) {
  for (const device of Object.keys(VIEWPORTS)) {
    await mkdir(path.join(DOCS_DIR, 'lighthouse', device), { recursive: true })
  }
  // A browser with its own profile: the login stays saved there, so Lighthouse
  // sees the logged-in pages (disableStorageReset keeps the token).
  const profile = path.join(tmpdir(), 'echoeswar-lighthouse')
  await rm(profile, { recursive: true, force: true })
  const context = await chromium.launchPersistentContext(profile, {
    ...LAUNCH,
    args: [`--remote-debugging-port=${DEBUG_PORT}`],
  })
  try {
    const page = context.pages()[0] ?? (await context.newPage())
    // Public pages first: once logged in, /login would send to the home page
    const ordered = [...list.filter((p) => !p.needsLogin), ...list.filter((p) => p.needsLogin)]
    let loggedIn = false

    for (const { name, address, needsLogin } of ordered) {
      if (needsLogin && !loggedIn) {
        await logIn(page)
        loggedIn = true
      }
      for (const language of LANGUAGES) {
        for (const device of Object.keys(VIEWPORTS)) {
          // Lighthouse's own settings, nothing forced by hand (same as the website):
          //   mobile  → default config: Moto G Power 412x823, slow 4G, CPU 4x slower
          //   desktop → official desktop config: 1350x940, fast network, normal CPU
          const result = await lighthouse(
            BASE_URL + withLanguage(address, language),
            { port: DEBUG_PORT, logLevel: 'error', output: 'html', disableStorageReset: true },
            device === 'desktop' ? desktopConfig : undefined,
          )
          const file = path.join(DOCS_DIR, 'lighthouse', device, `${name}-${language}-${device}.html`)
          await writeFile(file, result.report)
          const score = Math.round((result.lhr.categories.performance.score ?? 0) * 100)
          console.log(`Lighthouse ${device}: ${name}-${language} (performance ${score})`)
        }
      }
    }
  } finally {
    await context.close()
    await rm(profile, { recursive: true, force: true })
  }
}

async function main() {
  if (Boolean(options.email) !== Boolean(options.password)) {
    throw new Error('Servono sia --email sia --password.')
  }
  if (!options.email) {
    console.log('Senza --email e --password faccio solo le pagine pubbliche.\n')
  }

  let list = []
  const browser = await chromium.launch(LAUNCH)
  try {
    const context = await browser.newContext({ viewport: VIEWPORTS.desktop })
    const page = await context.newPage()
    let storageState = null
    if (options.email) {
      await logIn(page)
      storageState = await context.storageState()
    }
    list = await buildList(page, Boolean(options.email))
    await context.close()
    console.log(`Pagine da fare: ${list.length}\n`)

    await takeScreenshots(browser, list, storageState)
  } finally {
    await browser.close()
  }
  if (!options['solo-screenshot']) await runLighthouse(list)
}

main()
  .then(() => console.log('\nFatto. Controlla la cartella docs/.'))
  .catch((error) => {
    console.error('Errore:', error.message ?? error)
    process.exit(1)
  })
