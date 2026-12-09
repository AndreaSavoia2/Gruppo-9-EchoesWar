// Entry script of the Cards page: loads the catalog and wires up grid, filters, pagination and detail.

import { fetchAllCards } from './api.js';
import { createCard, createLabel, pickText } from './card.js';
import { getLanguage } from './language.js';
import { setupDetail } from './card-detail.js';
import { setupFilters } from './filters.js';
import { setupPagination } from './pagination.js';
import { loadCardFonts, watchCardTexts } from './fit-text.js';

const MESSAGES = {
  it: {
    loading: 'Caricamento delle carte in corso…',
    error: 'Non riusciamo a mostrare le carte in questo momento. Controlla la connessione e riprova.',
    retry: 'Riprova'
  },
  en: {
    loading: 'Loading cards…',
    error: 'We can\'t show the cards right now. Check your connection and try again.',
    retry: 'Try again'
  }
};

/**
 * Elements of the Cards page.
 * @typedef {Object} PageElements
 * @property {HTMLElement} title - #gallery-title (tabindex="-1", receives focus on retry)
 * @property {HTMLElement} list - #card-list
 * @property {HTMLElement} status - #cards-status, loading message
 * @property {HTMLElement} error - #cards-error, error message and retry button
 * @property {HTMLElement} noResults - .no-results message
 * @property {HTMLFormElement} filters - #filters form
 * @property {HTMLElement} pagination - <nav id="pagination">
 * @property {function(import('./api.js').Card): void} openDetail
 */

/**
 * Replaces a container's content with a message. Focus does not move.
 * The containers are already in the HTML, empty, so screen readers announce the change
 * (role="status" politely, role="alert" immediately).
 * @param {HTMLElement} container - #cards-status or #cards-error
 * @param {string} text
 */
function showMessage(container, text) {
  const message = document.createElement('p');
  message.textContent = text;
  container.replaceChildren(message);
}

/**
 * Sorts cards by name in the page language: the backend orders by Italian name even for EN pages.
 * @param {import('./api.js').Card[]} cards
 * @param {'it'|'en'} lang
 * @returns {import('./api.js').Card[]} a new sorted array
 */
function sortByName(cards, lang) {
  return [...cards].sort((cardA, cardB) => {
    // A missing name sorts first instead of breaking the sort.
    const nameA = pickText(cardA, 'name', lang) ?? '';
    const nameB = pickText(cardB, 'name', lang) ?? '';
    return nameA.localeCompare(nameB, lang);
  });
}

/**
 * Shows or hides the skeleton: card-sized placeholders in the HTML that prevent layout shift.
 * @param {HTMLElement} list - #card-list
 * @param {boolean} visible
 */
function showSkeleton(list, visible) {
  for (const placeholder of list.querySelectorAll(':scope > li[aria-hidden="true"]')) {
    placeholder.hidden = !visible;
  }
}

/**
 * Replaces the list content with one hidden <li> per card (pagination reveals them).
 * Each card is covered by a transparent button that carries its accessible label and opens the detail.
 * @param {import('./api.js').Card[]} cards
 * @param {HTMLElement} list - #card-list
 * @param {function(import('./api.js').Card): void} openDetail
 * @returns {import('./filters.js').CardItem[]} each card with its <li>, used by filters and pagination
 */
function showCards(cards, list, openDetail) {
  const lang = getLanguage();
  const items = [];
  // Built off-page and inserted at once, so the layout is recalculated only once.
  const fragment = document.createDocumentFragment();
  for (const card of cards) {
    const element = document.createElement('li');
    element.hidden = true;
    const cardElement = createCard(card);
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', createLabel(card, lang));
    button.addEventListener('click', () => {
      openDetail(card);
    });
    element.append(cardElement, button);
    fragment.append(element);
    // Long texts are shrunk to fit once the card becomes visible (fit-text.js).
    watchCardTexts(cardElement);
    items.push({ card, element });
  }
  list.replaceChildren(fragment);
  return items;
}

/**
 * Loads and shows the cards, handling the loading, error (with retry) and empty states.
 * Filters and pagination are enabled only when there is at least one card.
 * Safe to call again after a failure.
 * @param {PageElements} page
 * @param {{loading: string, error: string, retry: string}} messages
 * @returns {Promise<void>}
 */
async function loadCards(page, messages) {
  // The loading message is for screen readers only: sighted users see the skeleton.
  page.error.replaceChildren();
  showMessage(page.status, messages.loading);
  showSkeleton(page.list, true);
  page.list.setAttribute('aria-busy', 'true');
  page.noResults.hidden = true;
  page.pagination.hidden = true;

  // Fonts load alongside the catalog so card texts are fitted once, with the right fonts.
  let cards;
  try {
    [cards] = await Promise.all([fetchAllCards(), loadCardFonts()]);
  } catch (error) {
    console.error('Errore nel caricamento delle carte:', error.message);
    showSkeleton(page.list, false);
    page.list.setAttribute('aria-busy', 'false');

    page.status.replaceChildren();
    showMessage(page.error, messages.error);
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.textContent = messages.retry;
    retryButton.addEventListener('click', () => {
      // This button is about to be removed: move focus so it doesn't fall back to <body>.
      page.title.focus();
      loadCards(page, messages);
    });
    page.error.append(retryButton);
    return;
  }

  page.status.replaceChildren();
  page.list.setAttribute('aria-busy', 'false');

  if (cards.length === 0) {
    showSkeleton(page.list, false);
    page.noResults.hidden = false;
    return;
  }

  const sortedCards = sortByName(cards, getLanguage());
  const items = showCards(sortedCards, page.list, page.openDetail);
  const pagination = setupPagination(page.pagination, items, page.noResults, page.list);
  pagination.update(items);
  setupFilters(page.filters, items, pagination.update);
}

/**
 * Collects the page elements and starts loading in the page language.
 */
function init() {
  const list = document.getElementById('card-list');
  const lang = getLanguage();

  const page = {
    title: document.getElementById('gallery-title'),
    list: list,
    status: document.getElementById('cards-status'),
    error: document.getElementById('cards-error'),
    noResults: document.querySelector('.no-results'),
    filters: document.getElementById('filters'),
    pagination: document.getElementById('pagination'),
    openDetail: setupDetail(document.getElementById('card-detail'))
  };

  loadCards(page, MESSAGES[lang]);
}

init();
