// Vite config for the multi-page static site: https://vite.dev/config/

import { defineConfig } from 'vite';

import { resolve } from 'node:path';

// Enables <load src="..." /> to include the partials in src/_partials/.
import injectHTML from 'vite-plugin-html-inject';

const projectDir = import.meta.dirname;

export default defineConfig({
  root: 'src',

  // Relative to root.
  publicDir: '../public',

  build: {
    outDir: '../dist',

    // Must be explicit because dist/ is outside the root.
    emptyOutDir: true,

    rollupOptions: {
      // The build includes only the pages listed here (dev serves any page): add new ones.
      input: {
        // --- Italian ---
        home: resolve(projectDir, 'src/index.html'),
        regolamento: resolve(projectDir, 'src/regolamento/index.html'),
        echiEScuole: resolve(projectDir, 'src/echi-e-scuole/index.html'),
        carte: resolve(projectDir, 'src/carte/index.html'),
        glossario: resolve(projectDir, 'src/glossario/index.html'),
        chiSiamo: resolve(projectDir, 'src/chi-siamo/index.html'),
        faq: resolve(projectDir, 'src/faq/index.html'),
        privacy: resolve(projectDir, 'src/privacy/index.html'),
        terminiCondizioni: resolve(projectDir, 'src/termini-condizioni/index.html'),
        cookie: resolve(projectDir, 'src/cookie/index.html'),
        notFound: resolve(projectDir, 'src/404.html'),

        // --- English ---
        homeEn: resolve(projectDir, 'src/en/index.html'),
        rulesEn: resolve(projectDir, 'src/en/rules/index.html'),
        echoesAndSchoolsEn: resolve(projectDir, 'src/en/echoes-and-schools/index.html'),
        cardsEn: resolve(projectDir, 'src/en/cards/index.html'),
        glossaryEn: resolve(projectDir, 'src/en/glossary/index.html'),
        aboutUsEn: resolve(projectDir, 'src/en/about-us/index.html'),
        faqEn: resolve(projectDir, 'src/en/faq/index.html'),
        privacyPolicyEn: resolve(projectDir, 'src/en/privacy-policy/index.html'),
        termsConditionsEn: resolve(projectDir, 'src/en/terms-and-conditions/index.html'),
        cookiePolicyEn: resolve(projectDir, 'src/en/cookie-policy/index.html'),
        notFoundEn: resolve(projectDir, 'src/en/404.html'),
      },
    },
  },

  // Port 5173 belongs to the game app; 3000 is allowed by the backend CORS (card catalog).
  server: {
    port: 3000,

    // Fail instead of silently picking another port, which CORS would block.
    strictPort: true,
  },

  // Same port as dev, for the same CORS reason.
  preview: {
    port: 3000,
    strictPort: true,
  },

  plugins: [
    injectHTML(),
  ],
});
