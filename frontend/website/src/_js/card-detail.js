// Card detail view in the <dialog id="card-detail"> from the HTML. showModal() handles focus,
// Esc and the inert background. The panel shows the full text, which the grid may truncate.

import { createCard, createElement, LABELS, pickText } from './card.js';
import { getLanguage } from './language.js';
import { fitCardTexts } from './fit-text.js';

/** @typedef {import('./api.js').Card} Card */

/**
 * Appends a label/value row (dt, dd) to the panel list.
 * @param {HTMLElement} list - the <dl>
 * @param {string} label
 * @param {string|number} value
 */
function addRow(list, label, value) {
  list.append(createElement('dt', '', label));
  list.append(createElement('dd', '', String(value)));
}

/**
 * Fills the panel with the card's name, stats and effect or description.
 * @param {HTMLElement} panel - the dialog's <article>
 * @param {Card} card
 * @param {'it'|'en'} lang
 */
function fillPanel(panel, card, lang) {
  const labels = LABELS[lang];

  panel.querySelector('h2').textContent = pickText(card, 'name', lang);

  const list = panel.querySelector('dl');
  list.replaceChildren();
  addRow(list, labels.cost, card.cost);
  addRow(list, labels.school, pickText(card, 'schoolName', lang));
  addRow(list, labels.echo, pickText(card, 'echoesName', lang));
  addRow(list, labels.rarity, pickText(card, 'tierName', lang));
  addRow(list, labels.attack, card.attack);
  addRow(list, labels.defense, card.defense);

  // Remove the previous card's texts: they are not part of the static HTML.
  panel.querySelectorAll('h3, p').forEach((element) => element.remove());
  if (card.effectCode) {
    panel.append(createElement('h3', '', labels.effect + ': ' + pickText(card, 'effectName', lang)));
    panel.append(createElement('p', '', pickText(card, 'effectDescription', lang)));
  } else {
    panel.append(createElement('p', 'description', pickText(card, 'description', lang)));
  }
}

/**
 * Wires up closing the dialog (close button or backdrop click).
 * @param {HTMLDialogElement} dialog - <dialog id="card-detail">
 * @returns {function(Card): void} opens the detail view of a card
 */
export function setupDetail(dialog) {
  const closeButton = dialog.querySelector('button');
  const picture = dialog.querySelector('div');
  const panel = dialog.querySelector('article');
  const lang = getLanguage();

  closeButton.addEventListener('click', () => {
    dialog.close();
  });

  // Backdrop clicks target the dialog itself, so compare coordinates with its box.
  dialog.addEventListener('click', (event) => {
    const box = dialog.getBoundingClientRect();
    const inside = event.clientX >= box.left && event.clientX <= box.right &&
      event.clientY >= box.top && event.clientY <= box.bottom;
    if (!inside) {
      dialog.close();
    }
  });

  dialog.addEventListener('close', () => {
    picture.replaceChildren();
  });

  return function openDetail(card) {
    const cardElement = createCard(card, true);
    picture.replaceChildren(cardElement);
    fillPanel(panel, card, lang);
    dialog.showModal();
    // Must run after showModal(): the card has no width before.
    fitCardTexts(cardElement);
  };
}
