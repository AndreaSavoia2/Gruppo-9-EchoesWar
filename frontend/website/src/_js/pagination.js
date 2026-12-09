// Client-side pagination: the catalog has no filter parameters, so all cards are loaded
// and paginated here, which lets the filters work on the whole catalog.

import { getLanguage } from './language.js';

// 12 fills complete rows with 2, 3 or 4 columns.
const PAGE_SIZE = 12;

// The previous/next button texts are in the HTML.
const STATUS_TEXT = {
  it: 'Pagina {page} di {total}',
  en: 'Page {page} of {total}'
};

/**
 * Wires up the pagination buttons. Cards outside the current page stay in the DOM, hidden.
 * Nothing is rendered until update() is called.
 * @param {HTMLElement} nav - <nav id="pagination">: previous button, status, next button
 * @param {import('./filters.js').CardItem[]} items
 * @param {HTMLElement} noResults - .no-results message
 * @param {HTMLElement} list - #card-list, used to scroll back up on page change
 * @returns {{update: function(import('./filters.js').CardItem[]): void}}
 */
export function setupPagination(nav, items, noResults, list) {
  const lang = getLanguage();
  const previousButton = nav.querySelector('button:first-of-type');
  const nextButton = nav.querySelector('button:last-of-type');
  const status = nav.querySelector('p');

  let shownItems = items;
  let currentPage = 1;

  /**
   * Counts the pages needed for the shown cards.
   * @returns {number} number of pages, at least 1
   */
  function getTotalPages() {
    return Math.max(1, Math.ceil(shownItems.length / PAGE_SIZE));
  }

  /**
   * Shows the current page and updates the nav and the no-results message.
   */
  function render() {
    const totalPages = getTotalPages();
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageItems = new Set(shownItems.slice(start, start + PAGE_SIZE));

    for (const item of items) {
      item.element.hidden = !pageItems.has(item);
    }

    noResults.hidden = shownItems.length > 0;

    nav.hidden = totalPages <= 1;
    status.textContent = STATUS_TEXT[lang]
      .replace('{page}', currentPage)
      .replace('{total}', totalPages);
    previousButton.disabled = currentPage === 1;
    nextButton.disabled = currentPage === totalPages;
  }

  /**
   * Changes page and scrolls to the top of the gallery. If the pressed button becomes
   * disabled, focus moves to the other one so it isn't lost.
   * @param {number} step - -1 for previous, 1 for next
   * @param {HTMLButtonElement} pressedButton
   * @param {HTMLButtonElement} otherButton
   */
  function changePage(step, pressedButton, otherButton) {
    currentPage += step;
    render();
    list.parentElement.scrollIntoView();
    if (pressedButton.disabled) {
      otherButton.focus();
    }
  }

  previousButton.addEventListener('click', () => {
    changePage(-1, previousButton, nextButton);
  });
  nextButton.addEventListener('click', () => {
    changePage(1, nextButton, previousButton);
  });

  return {
    /**
     * Shows the given cards, starting from page 1.
     * @param {import('./filters.js').CardItem[]} newItems - all cards or the filtered ones
     */
    update(newItems) {
      shownItems = newItems;
      currentPage = 1;
      render();
    }
  };
}
