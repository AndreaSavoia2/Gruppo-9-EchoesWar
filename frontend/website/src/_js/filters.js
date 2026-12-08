// Cards page filters: options come from the already loaded cards, filtering runs in the browser.

import { getLanguage } from './language.js';

// name: checkbox name in the HTML (menu id is "filter-" + name); nameField takes an It/En suffix;
// orderField sorts the options (null: sorted by label).
const FILTERS = [
  { name: 'school', codeField: 'schoolCode', nameField: 'schoolName', orderField: 'schoolId' },
  { name: 'echo', codeField: 'echoesCode', nameField: 'echoesName', orderField: 'echoesId' },
  { name: 'rarity', codeField: 'tierCode', nameField: 'tierName', orderField: 'tierLevel' },
  { name: 'ability', codeField: 'effectCode', nameField: 'effectName', orderField: null }
];

// Pseudo-code for cards without an effect in the ability filter.
const NO_ABILITY = 'NONE';
const NO_ABILITY_LABEL = {
  it: 'Senza abilità',
  en: 'No ability'
};

/**
 * A card with its <li> in the page.
 * @typedef {Object} CardItem
 * @property {import('./api.js').Card} card
 * @property {HTMLLIElement} element
 */

/**
 * Returns a card's code for a filter (e.g. 'ROGUE' for school), or NO_ABILITY if the field is empty.
 * @param {import('./api.js').Card} card
 * @param {{codeField: string}} filter
 * @returns {string}
 */
function getCode(card, filter) {
  return card[filter.codeField] || NO_ABILITY;
}

/**
 * Collects one option per distinct value of a filter.
 * The ability filter always ends with the "no ability" option.
 * @param {import('./api.js').Card[]} cards
 * @param {{name: string, codeField: string, nameField: string, orderField: string|null}} filter
 * @param {'it'|'en'} lang
 * @returns {{code: string, label: string}[]} sorted options
 */
function collectOptions(cards, filter, lang) {
  const suffix = lang === 'en' ? 'En' : 'It';
  const found = new Map();

  for (const card of cards) {
    const code = card[filter.codeField];
    if (code && !found.has(code)) {
      found.set(code, {
        code: code,
        label: card[filter.nameField + suffix],
        order: filter.orderField ? card[filter.orderField] : 0
      });
    }
  }

  const options = [...found.values()];
  if (filter.orderField) {
    options.sort((a, b) => a.order - b.order);
  } else {
    options.sort((a, b) => a.label.localeCompare(b.label, lang));
  }

  if (filter.name === 'ability') {
    options.push({ code: NO_ABILITY, label: NO_ABILITY_LABEL[lang] });
  }

  return options;
}

/**
 * Creates a checkbox option: <li><label><input type="checkbox"> Label</label></li>.
 * @param {string} name - checkbox name (e.g. 'school')
 * @param {{code: string, label: string}} option
 * @returns {HTMLLIElement}
 */
function createOption(name, option) {
  const item = document.createElement('li');
  const label = document.createElement('label');
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.name = name;
  input.value = option.code;
  label.append(input, ' ' + option.label);
  item.append(label);
  return item;
}

/**
 * Fills the option lists of all filters.
 * @param {HTMLFormElement} form - #filters form
 * @param {import('./api.js').Card[]} cards
 */
function fillOptions(form, cards) {
  const lang = getLanguage();
  for (const filter of FILTERS) {
    const list = form.querySelector('#filter-' + filter.name + ' ul');
    for (const option of collectOptions(cards, filter, lang)) {
      list.append(createOption(filter.name, option));
    }
  }
}

/**
 * Fills the options, wires up the menus and enables the buttons.
 * Call it once, after the cards are in the page.
 * @param {HTMLFormElement} form - #filters form
 * @param {CardItem[]} items
 * @param {function(CardItem[]): void} onChange - receives the matching cards whenever filters are applied
 */
export function setupFilters(form, items, onChange) {
  fillOptions(form, items.map((item) => item.card));

  let applied = {};
  for (const filter of FILTERS) {
    applied[filter.name] = [];
  }

  const menuButtons = form.querySelectorAll('button[aria-controls]');

  // Original button texts, restored when a filter is cleared.
  const baseLabels = new Map();
  for (const button of menuButtons) {
    baseLabels.set(button, button.textContent.trim());
  }

  /**
   * Reads the currently checked boxes.
   * @returns {Object<string, string[]>} selected values per filter
   */
  function readSelection() {
    const selection = {};
    for (const filter of FILTERS) {
      const checked = form.querySelectorAll('input[name="' + filter.name + '"]:checked');
      selection[filter.name] = [...checked].map((input) => input.value);
    }
    return selection;
  }

  /**
   * Resets a menu's boxes to the applied selection, discarding unapplied changes.
   * @param {HTMLElement} menu - menu fieldset
   */
  function restoreBoxes(menu) {
    for (const input of menu.querySelectorAll('input')) {
      input.checked = applied[input.name].includes(input.value);
    }
  }

  /**
   * Closes a menu, if open, discarding unapplied changes.
   * @param {HTMLButtonElement} button
   */
  function closeMenu(button) {
    if (button.getAttribute('aria-expanded') !== 'true') {
      return;
    }
    const menu = form.querySelector('#' + button.getAttribute('aria-controls'));
    menu.hidden = true;
    button.setAttribute('aria-expanded', 'false');
    restoreBoxes(menu);
  }

  /** Closes every menu. */
  function closeAllMenus() {
    for (const button of menuButtons) {
      closeMenu(button);
    }
  }

  /**
   * Toggles a menu, closing the others.
   * @param {HTMLButtonElement} button
   */
  function toggleMenu(button) {
    const wasOpen = button.getAttribute('aria-expanded') === 'true';
    closeAllMenus();
    if (!wasOpen) {
      form.querySelector('#' + button.getAttribute('aria-controls')).hidden = false;
      button.setAttribute('aria-expanded', 'true');
    }
  }

  /**
   * Updates the button texts: "School: Mage" for one choice, "School (2)" for more.
   * Active buttons get data-selected, used by the styles.
   */
  function updateChips() {
    for (const button of menuButtons) {
      const name = button.getAttribute('aria-controls').replace('filter-', '');
      const chosen = applied[name];
      const baseLabel = baseLabels.get(button);

      if (chosen.length === 0) {
        button.textContent = baseLabel;
        button.removeAttribute('data-selected');
        continue;
      }

      if (chosen.length === 1) {
        const input = form.querySelector('input[name="' + name + '"][value="' + chosen[0] + '"]');
        button.textContent = baseLabel + ': ' + input.parentElement.textContent.trim();
      } else {
        button.textContent = baseLabel + ' (' + chosen.length + ')';
      }
      button.setAttribute('data-selected', '');
    }
  }

  /**
   * Applies the checked boxes: OR within a filter, AND between filters.
   */
  function applyFilters() {
    applied = readSelection();

    const matching = items.filter((item) => {
      return FILTERS.every((filter) => {
        const chosen = applied[filter.name];
        return chosen.length === 0 || chosen.includes(getCode(item.card, filter));
      });
    });

    onChange(matching);
    updateChips();
  }

  form.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) {
      return;
    }

    if (button.hasAttribute('aria-controls')) {
      toggleMenu(button);
    } else if (button.type === 'reset' && button.closest('fieldset')) {
      // A menu's reset button must not trigger the native reset, which clears every filter.
      event.preventDefault();
      for (const input of button.closest('fieldset').querySelectorAll('input')) {
        input.checked = false;
      }
      applyFilters();
    }
  });

  // "reset" fires before the boxes are cleared, so apply on the next tick.
  form.addEventListener('reset', () => {
    closeAllMenus();
    setTimeout(applyFilters, 0);
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const menu = event.submitter.closest('fieldset');
    applyFilters();
    closeAllMenus();
    form.querySelector('[aria-controls="' + menu.id + '"]').focus();
  });

  form.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') {
      return;
    }
    for (const button of menuButtons) {
      if (button.getAttribute('aria-expanded') === 'true') {
        closeMenu(button);
        button.focus();
      }
    }
  });

  // Clicks inside the form are handled above.
  document.addEventListener('click', (event) => {
    if (!form.contains(event.target)) {
      closeAllMenus();
    }
  });

  // Close a menu when focus leaves its <li>, so it doesn't stay open over the cards.
  // relatedTarget is null when clicking non-focusable parts of the panel: keep it open.
  form.addEventListener('focusout', (event) => {
    if (!event.relatedTarget) {
      return;
    }
    for (const button of menuButtons) {
      if (!button.parentElement.contains(event.relatedTarget)) {
        closeMenu(button);
      }
    }
  });

  // The form is in the HTML with disabled buttons from the start, to avoid layout shift.
  for (const button of form.querySelectorAll('button[disabled]')) {
    button.disabled = false;
  }
}
