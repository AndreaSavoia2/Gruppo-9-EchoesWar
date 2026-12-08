// Backend calls only: no DOM code here.

// Public endpoint: no login required.
const CATALOG_URL = 'http://localhost:8080/api/v1/public/catalogs';

// Backend maximum: a larger pageSize returns 400.
const PAGE_SIZE = 10;

/**
 * A card as returned by the backend.
 * Effect fields are empty when the card has no effect.
 * @typedef {Object} Card
 * @property {number} id
 * @property {string} code
 * @property {string} nameIt - Italian name
 * @property {string} nameEn - English name
 * @property {string} descriptionIt
 * @property {string} descriptionEn
 * @property {number} attack
 * @property {number} defense
 * @property {number} cost
 * @property {string} illustrationUrl - artwork (layer 1)
 * @property {string} frameUrl - rarity frame (layer 2)
 * @property {string} frameMaskUrl - mask for the color layer (layer 3)
 * @property {number} echoesId
 * @property {string} echoesCode
 * @property {string} echoesColor - color of the Echo
 * @property {string} echoesNameIt
 * @property {string} echoesNameEn
 * @property {string} echoesIconDeskUrl
 * @property {string} echoesIconMobileUrl
 * @property {number} schoolId
 * @property {string} schoolCode
 * @property {string} schoolNameIt
 * @property {string} schoolNameEn
 * @property {string} schoolIconDeskUrl
 * @property {string} schoolIconMobileUrl
 * @property {number} tierLevel
 * @property {string} tierCode
 * @property {string} tierNameIt
 * @property {string} tierNameEn
 * @property {string} effectCode
 * @property {string} effectNameIt
 * @property {string} effectNameEn
 * @property {string} effectDescriptionIt
 * @property {string} effectDescriptionEn
 */

/**
 * One catalog page (the "data" field of the backend response).
 * @typedef {Object} CatalogPage
 * @property {Card[]} content - cards on this page
 * @property {number} totalPages - total number of pages
 * @property {number} totalElements - total number of cards
 * @property {number} currentPage - page number (0-based)
 */

/**
 * Fetches a single catalog page and validates the response.
 * @param {number} pageNumber - page to fetch (0-based)
 * @returns {Promise<CatalogPage>} the fetched page
 * @throws {Error} if the network fails, the HTTP status is not 2xx or the response is invalid
 */
async function fetchPage(pageNumber) {
  // sortBy only keeps pagination stable (no repeated or skipped cards), even on EN pages:
  // the per-language alphabetical order is applied by sortByName() in cards.js.
  const url =
    CATALOG_URL +
    '?pageNumber=' + pageNumber +
    '&pageSize=' + PAGE_SIZE +
    '&sortBy=nameIt' +
    '&direction=ASC';

  let response;
  try {
    response = await fetch(url);
  } catch (error) {
    // fetch rejects only when the request itself fails (network, backend down, CORS)
    throw new Error('Impossibile contattare il server delle carte.');
  }

  if (!response.ok) {
    throw new Error('Il server ha risposto con errore ' + response.status + '.');
  }

  let json;
  try {
    json = await response.json();
  } catch (error) {
    throw new Error('La risposta del server non è un JSON valido.');
  }

  const data = json.data;
  if (!data || !Array.isArray(data.content) || typeof data.totalPages !== 'number') {
    throw new Error('La risposta del server non ha il formato atteso.');
  }

  return data;
}

/**
 * Fetches every card in the catalog: the first page gives the page count,
 * then the remaining pages are requested in parallel.
 * @returns {Promise<Card[]>} all cards, in page order
 * @throws {Error} if any request fails or returns an invalid response
 */
export async function fetchAllCards() {
  const firstPage = await fetchPage(0);

  const pageNumbers = [];
  for (let pageNumber = 1; pageNumber < firstPage.totalPages; pageNumber++) {
    pageNumbers.push(pageNumber);
  }

  const otherPages = await Promise.all(pageNumbers.map((pageNumber) => fetchPage(pageNumber)));

  return [firstPage, ...otherPages].flatMap((page) => page.content);
}
