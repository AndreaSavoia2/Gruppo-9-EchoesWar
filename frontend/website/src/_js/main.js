// Shared by every page: hamburger menu, current nav link and back-to-top button.

import { getLanguage } from './language.js';

const MENU_LABELS = {
  it: { open: 'apri il menu', close: 'chiudi il menu' },
  en: { open: 'open the menu', close: 'close the menu' }
};

/**
 * Wires up the hamburger menu. Only aria-expanded and the button label change: the CSS shows
 * the list. Closes on Esc, outside click, link click and when switching to desktop.
 */
function setupMenu() {
  const button = document.getElementById('button-menu');
  if (!button) {
    return;
  }

  const nav = button.parentElement;
  const labels = MENU_LABELS[getLanguage()];
  const desktop = window.matchMedia('(min-width: 64em)'); // matches bp-desktop

  /**
   * Opens or closes the menu.
   * @param {boolean} open
   */
  function setOpen(open) {
    button.setAttribute('aria-expanded', String(open));
    button.setAttribute('aria-label', open ? labels.close : labels.open);
  }

  function isOpen() {
    return button.getAttribute('aria-expanded') === 'true';
  }

  button.addEventListener('click', () => {
    setOpen(!isOpen());
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      setOpen(false);
      // Otherwise focus could stay on a hidden link.
      button.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!isOpen()) {
      return;
    }
    if (!nav.contains(event.target) || event.target.closest('a')) {
      setOpen(false);
    }
  });

  desktop.addEventListener('change', (event) => {
    if (event.matches) {
      setOpen(false);
    }
  });
}

/**
 * Strips "index.html" and adds a trailing slash, so "/carte" and "/carte/index.html" both
 * become "/carte/".
 * @param {string} path
 * @returns {string}
 */
function normalizePath(path) {
  let result = path.replace(/index\.html$/, '');
  if (!result.endsWith('/')) {
    result += '/';
  }
  return result;
}

/**
 * Sets aria-current="page" on the menu link of the current page (styled in _header.scss).
 */
function markCurrentPage() {
  const currentPath = normalizePath(window.location.pathname);
  const links = document.querySelectorAll('#main-menu a');

  for (const link of links) {
    if (normalizePath(link.pathname) === currentPath) {
      link.setAttribute('aria-current', 'page');
    }
  }
}

const SCROLL_UP_LABEL = { it: 'Torna su', en: 'Back to top' };

/**
 * Creates the back-to-top button (built here because it is the same on every page).
 * It shows after scrolling more than one screen.
 */
function setupScrollUp() {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'scroll-up';
  button.hidden = true;
  const label = SCROLL_UP_LABEL[getLanguage()];
  button.setAttribute('aria-label', label);
  button.title = label;
  document.body.append(button);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let waiting = false;

  // Throttled to once per frame.
  function update() {
    waiting = false;
    button.hidden = window.scrollY <= window.innerHeight;
  }

  window.addEventListener('scroll', () => {
    if (!waiting) {
      waiting = true;
      window.requestAnimationFrame(update);
    }
  }, { passive: true });

  button.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: reducedMotion.matches ? 'auto' : 'smooth' });
    // The button is about to hide: focus <body> so the next Tab starts from the skip link.
    document.body.tabIndex = -1;
    document.body.focus({ preventScroll: true });
  });

  // No initial update(): reading scrollY during load forces a costly reflow, and a page
  // restored further down fires a scroll event anyway.
}

setupMenu();
markCurrentPage();
setupScrollUp();
