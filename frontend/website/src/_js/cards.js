// cards.js: script della pagina Carte
// Scarica le carte (api.js), costruisce ogni carta (card.js), riempie #card-list,
// collega i filtri (filters.js), la paginazione (pagination.js) e il dettaglio (card-detail.js).

import { fetchAllCards } from './api.js';
import { createCard, createLabel, pickText } from './card.js';
import { getLanguage } from './language.js';
import { setupDetail } from './card-detail.js';
import { setupFilters } from './filters.js';
import { setupPagination } from './pagination.js';
import { watchCardTexts } from './fit-text.js';

// Messaggi di stato (caricamento, errore e bottone per riprovare) nelle due lingue.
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
 * Gli elementi della pagina Carte.
 * @typedef {Object} PageElements
 * @property {HTMLElement} title - il titolo #gallery-title (tabindex="-1": riceve il focus da "Riprova")
 * @property {HTMLElement} list - la lista #card-list
 * @property {HTMLElement} status - il contenitore #cards-status (messaggio di caricamento)
 * @property {HTMLElement} error - il contenitore #cards-error (errore e bottone "Riprova")
 * @property {HTMLElement} noResults - il messaggio .no-results
 * @property {HTMLFormElement} filters - il form #filters
 * @property {HTMLElement} pagination - il <nav id="pagination">
 * @property {function(import('./api.js').Card): void} openDetail - apre il dettaglio di una carta
 */

/**
 * Mostra un messaggio in uno dei due contenitori, togliendo quello che c'era prima.
 * I contenitori sono già nell'HTML, vuoti, con il loro ruolo: gli screen reader li "ascoltano"
 * fin dall'inizio, quindi annunciano il testo appena cambia. #cards-status (role="status")
 * viene letto con calma, #cards-error (role="alert") subito. Il focus non si sposta.
 * @param {HTMLElement} container - #cards-status oppure #cards-error
 * @param {string} text - il testo da mostrare
 */
function showMessage(container, text) {
  const message = document.createElement('p');
  message.textContent = text;
  container.replaceChildren(message);
}

/**
 * Ordina le carte per nome, in ordine alfabetico nella lingua della pagina.
 * Serve perché il backend le manda ordinate per nome italiano anche alla pagina EN.
 * localeCompare confronta i nomi con le regole della lingua (maiuscole e lettere accentate comprese).
 * @param {import('./api.js').Card[]} cards - le carte arrivate dal backend
 * @param {'it'|'en'} lang - la lingua della pagina
 * @returns {import('./api.js').Card[]} una nuova lista ordinata (quella ricevuta non cambia)
 */
function sortByName(cards, lang) {
  return [...cards].sort((cardA, cardB) => {
    // se un nome manca usiamo '' (la carta finisce in cima) invece di far fallire l'ordinamento
    const nameA = pickText(cardA, 'name', lang) ?? '';
    const nameB = pickText(cardB, 'name', lang) ?? '';
    return nameA.localeCompare(nameB, lang);
  });
}

/**
 * Inserisce nella lista un <li> per ogni carta: la carta (solo disegno) e, sopra, un bottone
 * trasparente che la copre tutta e apre il dettaglio. Il bottone ha come etichetta accessibile
 * tutti i dati della carta (la carta disegnata è aria-hidden).
 * @param {import('./api.js').Card[]} cards - le carte da mostrare
 * @param {HTMLElement} list - la lista #card-list
 * @param {function(import('./api.js').Card): void} openDetail - apre il dettaglio di una carta
 * @returns {import('./filters.js').CardItem[]} ogni carta con il suo <li> (serve a filtri e paginazione)
 */
function showCards(cards, list, openDetail) {
  const lang = getLanguage();
  const items = [];
  for (const card of cards) {
    const element = document.createElement('li');
    const cardElement = createCard(card);
    const button = document.createElement('button');
    button.type = 'button';
    button.setAttribute('aria-haspopup', 'dialog');
    button.setAttribute('aria-label', createLabel(card, lang));
    button.addEventListener('click', () => {
      openDetail(card);
    });
    element.append(cardElement, button);
    list.append(element);
    // i testi lunghi si riducono per entrare nei loro riquadri (serve la carta già nella pagina)
    watchCardTexts(cardElement);
    items.push({ card, element });
  }
  return items;
}

/**
 * Scarica le carte e le mostra. Gestisce lo stato di caricamento,
 * l'errore (API che non risponde, con il bottone per riprovare) e la lista vuota (.no-results).
 * Filtri e paginazione compaiono solo se le carte sono arrivate (e ce n'è almeno una).
 * Si può richiamare più volte: ogni chiamata riparte da zero.
 * @param {PageElements} page - gli elementi della pagina
 * @param {{loading: string, error: string, retry: string}} messages - i testi nella lingua della pagina
 * @returns {Promise<void>}
 */
async function loadCards(page, messages) {
  // durante il caricamento: messaggio visibile, lista "occupata", filtri e paginazione nascosti
  page.error.replaceChildren();
  showMessage(page.status, messages.loading);
  page.list.setAttribute('aria-busy', 'true');
  page.noResults.hidden = true;
  page.filters.hidden = true;
  page.pagination.hidden = true;

  let cards;
  try {
    cards = await fetchAllCards();
  } catch (error) {
    // i dettagli tecnici restano in console: all'utente basta sapere cosa fare
    console.error('Errore nel caricamento delle carte:', error.message);
    page.list.setAttribute('aria-busy', 'false');

    // il caricamento è finito (male): via il suo messaggio, al suo posto l'errore
    page.status.replaceChildren();
    showMessage(page.error, messages.error);
    const retryButton = document.createElement('button');
    retryButton.type = 'button';
    retryButton.textContent = messages.retry;
    retryButton.addEventListener('click', () => {
      // il bottone sta per sparire (loadCards svuota #cards-error): prima spostiamo il focus
      // sul titolo della galleria, che resta, così tastiera e screen reader non ripartono da inizio pagina
      page.title.focus();
      loadCards(page, messages);
    });
    page.error.append(retryButton);
    return;
  }

  // caricamento finito: svuotiamo il messaggio (il contenitore resta, pronto per un'altra volta)
  page.status.replaceChildren();
  page.list.setAttribute('aria-busy', 'false');

  // nessuna carta: mostriamo il messaggio .no-results (nell'HTML è nascosto con hidden)
  if (cards.length === 0) {
    page.noResults.hidden = false;
    return;
  }

  // le carte sono nella pagina: la paginazione ne mostra 12 alla volta, i filtri
  // (che mostrano il form) le restringono e la paginazione riparte dalla prima pagina
  const sortedCards = sortByName(cards, getLanguage());
  const items = showCards(sortedCards, page.list, page.openDetail);
  const pagination = setupPagination(page.pagination, items, page.noResults, page.list);
  pagination.update(items);
  setupFilters(page.filters, items, pagination.update);
}

/**
 * Prepara la pagina: trova gli elementi, sceglie la lingua e avvia il caricamento.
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
