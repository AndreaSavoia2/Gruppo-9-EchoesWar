// Builds one card in layers, bottom to top (positioned by _cards.scss):
// 1. artwork  2. rarity frame  3. color tint (mask)  4. Echo and school icons  5. texts
// The card is purely visual (aria-hidden): screen readers get the data from the
// grid button label (createLabel) and from the detail panel (card-detail.js).

import { getLanguage } from './language.js';

/** @typedef {import('./api.js').Card} Card */

// Reference card size, declared as width and height of the images.
const CARD_WIDTH = 750;
const CARD_HEIGHT = 1050;

// Declared icon size: "Mobile" icons in the grid, larger "Desk" icons in the detail view.
const ICON_SIZE = 100;
const ICON_SIZE_DETAIL = 400;

export const LABELS = {
  it: {
    school: 'Scuola',
    echo: 'Eco',
    rarity: 'Rarità',
    effect: 'Effetto',
    cost: 'Costo',
    attack: 'Attacco',
    defense: 'Difesa',
    illustration: 'ILLUSTRAZIONE'
  },
  en: {
    school: 'School',
    echo: 'Echo',
    rarity: 'Rarity',
    effect: 'Effect',
    cost: 'Cost',
    attack: 'Attack',
    defense: 'Defense',
    illustration: 'ILLUSTRATION'
  }
};

/**
 * Picks the backend field for a language, e.g. pickText(card, 'name', 'en') returns card.nameEn.
 * @param {Card} card
 * @param {string} field - field name without the language suffix (e.g. 'name', 'schoolName')
 * @param {'it'|'en'} lang
 * @returns {string}
 */
export function pickText(card, field, lang) {
  if (lang === 'en') {
    return card[field + 'En'];
  }
  return card[field + 'It'];
}

/**
 * Turns a backend code into a CSS class fragment, e.g. 'DOMINION' becomes 'dominion'.
 * @param {string} code
 * @returns {string} lowercase code, with other characters replaced by hyphens
 */
function toClassName(code) {
  return String(code).toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

/**
 * Creates an element with a class and an optional text.
 * @param {string} tag
 * @param {string} className
 * @param {string|number} [text]
 * @returns {HTMLElement}
 */
export function createElement(tag, className, text) {
  const element = document.createElement(tag);
  element.className = className;
  if (text !== undefined) {
    element.textContent = text;
  }
  return element;
}

/**
 * Creates a lazy-loaded decorative image (empty alt) with declared dimensions.
 * @param {string} url
 * @param {string} className
 * @param {number} width
 * @param {number} height
 * @returns {HTMLImageElement}
 */
function createImage(url, className, width, height) {
  const image = document.createElement('img');
  image.className = className;
  image.src = url;
  image.alt = '';
  image.width = width;
  image.height = height;
  image.loading = 'lazy';
  return image;
}

/**
 * Creates the central text area: either the effect (name and text) or the description.
 * @param {Card} card
 * @param {'it'|'en'} lang
 * @returns {HTMLElement}
 */
function createBody(card, lang) {
  const body = createElement('div', 'card__body');
  const inner = createElement('div', 'card__body-inner');

  if (card.effectCode) {
    body.classList.add('card__body--effect');
    const effectName = LABELS[lang].effect + ': ' + pickText(card, 'effectName', lang);
    inner.append(createElement('strong', 'card__effect-name', effectName));
    inner.append(createElement('p', 'card__effect-text', pickText(card, 'effectDescription', lang)));
  } else {
    inner.append(createElement('p', 'card__description', pickText(card, 'description', lang)));
  }

  body.append(inner);
  return body;
}

/**
 * Builds the accessible label with the card's name, stats and effect or description.
 * @param {Card} card
 * @param {'it'|'en'} lang
 * @returns {string}
 */
export function createLabel(card, lang) {
  const labels = LABELS[lang];
  const parts = [
    pickText(card, 'name', lang),
    labels.cost + ': ' + card.cost,
    labels.school + ': ' + pickText(card, 'schoolName', lang),
    labels.echo + ': ' + pickText(card, 'echoesName', lang),
    labels.rarity + ': ' + pickText(card, 'tierName', lang),
    labels.attack + ': ' + card.attack,
    labels.defense + ': ' + card.defense
  ];

  if (card.effectCode) {
    parts.push(labels.effect + ': ' + pickText(card, 'effectName', lang) + ' - ' + pickText(card, 'effectDescription', lang));
  } else {
    parts.push(pickText(card, 'description', lang));
  }

  return parts.join('. ');
}

/**
 * Builds the card element with all its layers. It is aria-hidden: the caller provides the accessible text.
 * @param {Card} card
 * @param {boolean} [large=false] - true in the detail view, to use the "Desk" icons
 * @returns {HTMLElement} the card element, not yet attached to the page
 */
export function createCard(card, large = false) {
  const lang = getLanguage();
  const labels = LABELS[lang];
  const iconSize = large ? ICON_SIZE_DETAIL : ICON_SIZE;

  const element = createElement('div', 'card');
  element.classList.add('card--echo-' + toClassName(card.echoesCode));
  element.setAttribute('aria-hidden', 'true');

  // Oblivion is skipped: the backend's pure black would hide the frame texture,
  // so the CSS sets its color (.card--echo-oblivion).
  if (card.echoesColor && card.echoesCode !== 'OBLIVION') {
    element.style.setProperty('--card-color', card.echoesColor);
  }

  // Fallback when there is no frame: dark box with gold border and light text.
  if (!card.frameUrl) {
    element.classList.add('card--no-frame');
    element.append(createElement('span', 'card__box'));
  }

  if (card.illustrationUrl) {
    element.append(createImage(card.illustrationUrl, 'card__illustration', CARD_WIDTH, CARD_HEIGHT));
  } else {
    element.append(createElement('span', 'card__illustration card__illustration--empty', labels.illustration));
  }

  if (card.frameUrl) {
    element.append(createImage(card.frameUrl, 'card__frame', CARD_WIDTH, CARD_HEIGHT));
  }

  // The Echo color shows only where the mask (transparent webp) allows it.
  if (card.frameUrl && card.frameMaskUrl) {
    const tint = createElement('span', 'card__tint');
    tint.style.maskImage = 'url("' + card.frameMaskUrl + '")';
    element.append(tint);
  }

  // The detail view falls back to the "Mobile" icon if the "Desk" one is missing.
  const schoolIcon = (large && card.schoolIconDeskUrl) || card.schoolIconMobileUrl;
  const echoIcon = (large && card.echoesIconDeskUrl) || card.echoesIconMobileUrl;
  if (schoolIcon) {
    element.append(createImage(schoolIcon, 'card__icon card__icon--school', iconSize, iconSize));
  }
  if (echoIcon) {
    element.append(createImage(echoIcon, 'card__icon card__icon--echo', iconSize, iconSize));
  }

  element.append(createElement('span', 'card__cost', card.cost));
  element.append(createElement('span', 'card__name', pickText(card, 'name', lang)));
  element.append(createElement('span', 'card__school', labels.school + ': ' + pickText(card, 'schoolName', lang)));
  element.append(createElement('span', 'card__echo', labels.echo + ': ' + pickText(card, 'echoesName', lang)));
  element.append(createBody(card, lang));
  element.append(createElement('span', 'card__attack', card.attack));
  element.append(createElement('span', 'card__defense', card.defense));

  return element;
}
