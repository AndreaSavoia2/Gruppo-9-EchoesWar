/**
 * @file Header and menu, the same on all protected pages.
 */
import { signOut } from './api.js';

/** Menu items: [page, label]. To add a section, one line is enough. */
const MENU_ITEMS = [
  ['card.html', 'Crea carta'],
  ['package.html', 'Crea pacchetto'],
  ['update-package.html', 'Aggiorna pacchetto'],
];

/**
 * Draws header and menu in the #header and #menu containers.
 * @param {string} activePage File name of the current page (e.g. "card.html").
 */
export function createLayout(activePage) {
  document.getElementById('header').innerHTML = `
    <button class="menu-toggle" type="button" aria-label="Apri il menu" aria-expanded="false">Menu</button>
    <span class="logo"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z"/></svg>Echoes’ War <small>Backoffice</small></span>
    <button class="link-button" type="button" id="sign-out">Esci</button>`;
  document.getElementById('menu').innerHTML = MENU_ITEMS
    .map(([url, label]) => `<a href="${url}"${url === activePage ? ' aria-current="page"' : ''}>${label}</a>`)
    .join('') + '<p class="menu-signature">Nexus 9</p>';
  document.getElementById('sign-out').addEventListener('click', () => signOut());
  const toggle = document.querySelector('.menu-toggle');
  toggle.addEventListener('click', () => {
    const open = document.body.classList.toggle('menu-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
}
