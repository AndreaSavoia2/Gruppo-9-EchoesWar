import { chromium } from 'playwright';
import lighthouse from 'lighthouse';
import * as chromeLauncher from 'chrome-launcher';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOCS_DIR = path.join(__dirname, '..', 'docs');
const BASE_URL = 'http://localhost:5500';

const PAGES = [
  { name: 'index', it: '/index.html' },
  { name: 'card', it: '/card.html' },
  { name: 'package', it: '/package.html' },
  { name: 'update-package', it: '/update-package.html' },
];

const VIEWPORTS = {
  desktop: { width: 1440, height: 900 },
  mobile: { width: 375, height: 812 },
};

async function faiScreenshot(browser) {
  for (const dispositivo of ['desktop', 'mobile']) {
    await mkdir(path.join(DOCS_DIR, 'screenshots', dispositivo), { recursive: true });
  }
  for (const { name, it } of PAGES) {
    for (const dispositivo of ['desktop', 'mobile']) {
      const pagina = await browser.newPage({ viewport: VIEWPORTS[dispositivo] });
      await pagina.goto(BASE_URL + it, { waitUntil: 'networkidle' });
      const file = path.join(DOCS_DIR, 'screenshots', dispositivo, `${name}-it.png`);
      await pagina.screenshot({ path: file, fullPage: true });
      await pagina.close();
      console.log(`Screenshot ${dispositivo}: ${name}-it.png`);
    }
  }
}

async function faiLighthouse() {
  await mkdir(path.join(DOCS_DIR, 'lighthouse'), { recursive: true });
  for (const { name, it } of PAGES) {
    for (const dispositivo of ['desktop', 'mobile']) {
      const chrome = await chromeLauncher.launch({ chromeFlags: ['--headless=new'] });
      const opzioni = {
        logLevel: 'error',
        output: 'html',
        port: chrome.port,
        formFactor: dispositivo,
        screenEmulation: dispositivo === 'desktop'
          ? { disabled: true }
          : { mobile: true, width: 375, height: 812, deviceScaleFactor: 2 },
        throttlingMethod: dispositivo === 'desktop' ? 'devtools' : 'simulate',
      };
      const risultato = await lighthouse(BASE_URL + it, opzioni);
      const file = path.join(DOCS_DIR, 'lighthouse', `${name}-it-${dispositivo}.html`);
      await writeFile(file, risultato.report);
      await chrome.kill();
      console.log(`Lighthouse ${dispositivo}: ${name}-it-${dispositivo}.html`);
    }
  }
}

async function main() {
  const browser = await chromium.launch();
  try {
    await faiScreenshot(browser);
  } finally {
    await browser.close();
  }
  await faiLighthouse();
  console.log('\nFatto. Controlla la cartella docs/.');
}

main().catch((errore) => {
  console.error('Errore:', errore);
  process.exit(1);
});
