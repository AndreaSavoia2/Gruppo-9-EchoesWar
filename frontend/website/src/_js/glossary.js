// Glossary search (IT and EN): case and accent insensitive, matches term names (<dt>) only.

import { getLanguage } from './language.js';

const COUNT_TEXT = {
  it: { one: '1 risultato', many: '{count} risultati' },
  en: { one: '1 result', many: '{count} results' }
};

/**
 * Lowercases and strips accents for comparison, e.g. "Rarità" becomes "rarita".
 * NFD splits accented letters so the combining marks can be removed.
 * @param {string} text
 * @returns {string}
 */
function normalize(text) {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase();
}

/**
 * A glossary term.
 * @typedef {Object} Term
 * @property {HTMLElement} element - term box (<div> inside the <dl>)
 * @property {string} text - normalized term name
 */

/**
 * Collects the terms of the page.
 * @param {HTMLElement} terms - <section id="terms">
 * @returns {Term[]}
 */
function collectTerms(terms) {
  const result = [];
  for (const element of terms.querySelectorAll('dl > div')) {
    result.push({ element: element, text: normalize(element.querySelector('dt').textContent) });
  }
  return result;
}

/**
 * Shows only the terms whose name contains every searched word, hides empty letter sections
 * and updates the result count and the no-results message.
 * @param {string} query
 * @param {Term[]} items
 * @param {HTMLElement} terms - <section id="terms">
 * @param {HTMLElement} noResults - .no-results message
 * @param {HTMLElement} count - #results-count, a role="status" element
 */
function filterTerms(query, items, terms, noResults, count) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  let visibleCount = 0;

  for (const item of items) {
    const matches = words.every((word) => item.text.includes(word));
    item.element.hidden = !matches;
    if (matches) {
      visibleCount++;
    }
  }

  for (const letter of terms.querySelectorAll(':scope > section')) {
    letter.hidden = letter.querySelector('dl > div:not([hidden])') === null;
  }

  noResults.hidden = visibleCount > 0;

  // No count when there are no results: .no-results already announces it.
  const text = COUNT_TEXT[getLanguage()];
  if (words.length === 0 || visibleCount === 0) {
    count.textContent = '';
  } else if (visibleCount === 1) {
    count.textContent = text.one;
  } else {
    count.textContent = text.many.replace('{count}', visibleCount);
  }
  // Otherwise the section heading would be left on its own.
  terms.hidden = visibleCount === 0;
}

/**
 * Wires up the search field and form, if the page has all the elements.
 */
function init() {
  const form = document.getElementById('search-form');
  const input = document.getElementById('search');
  const terms = document.getElementById('terms');
  const noResults = document.querySelector('.no-results');
  const count = document.getElementById('results-count');
  if (!form || !input || !terms || !noResults || !count) {
    return;
  }

  const items = collectTerms(terms);

  input.addEventListener('input', () => {
    filterTerms(input.value, items, terms, noResults, count);
  });

  // Without preventDefault, Enter or the button would reload the page with ?search=...
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    filterTerms(input.value, items, terms, noResults, count);
  });
}

init();
