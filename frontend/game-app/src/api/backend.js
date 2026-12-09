import { apiGet } from './client'
import { localized } from '../utils/language'

// "Translators" from the Spring backend format to the format used by the pages.
// This way, if the backend renames a field, it only needs fixing HERE.

/** Rarity by level (backend "tiers" table: 1 Common, 2 Rare, 3 Legendary). */
export const RARITY_BY_LEVEL = { 1: 'Comune', 2: 'Rara', 3: 'Leggendaria' }

/** Echo ids in the backend ("factions" table). Needed to create a deck. */
export const ECHO_IDS = { Dominio: 1, Sapienza: 2, Oblio: 3, Inganno: 4 }

/** Italian names used by the backend (needed for the filters). */
export const ECHO_NAMES = ['Dominio', 'Sapienza', 'Oblio', 'Inganno']
export const SCHOOL_NAMES = ['Guerriero', 'Mago', 'Ladro']
export const RARITY_NAMES = ['Comune', 'Rara', 'Leggendaria']

/**
 * Turns a backend card (CardResponse) into the page format.
 * @param {object} c - card as it comes from the backend
 * @returns {object} card ready for <GameCard> and for the pages
 */
export function cardFromBackend(c) {
  // Texts in the chosen language (the backend sends Italian and English): localized() picks them.
  // echo, school, rarity and ability stay in Italian: they are used by filters and colours,
  // the pages translate them on screen with label().
  return {
    id: c.id,
    code: c.code,
    name: localized(c.nameIt, c.nameEn),
    description: localized(c.descriptionIt, c.descriptionEn),
    atk: c.attack,
    def: c.defense,
    cost: c.cost,
    points: c.cost, // in a deck, "points" are the sum of the costs (max 98)
    echo: c.echoesNameIt,
    school: c.schoolNameIt,
    rarity: RARITY_BY_LEVEL[c.tierLevel] ?? 'Comune',
    amount: c.quantity ?? 0,
    // Images: links sent by the backend (the card is drawn in layers, see GameCard.jsx)
    illustration: c.illustrationUrl ?? c.artUrl ?? null, // null → placeholder
    frame: c.frameUrl ?? c.frameImageUrl ?? null, // frame of the rarity
    frameMask: c.frameMaskUrl ?? null, // parts of the frame to colour with the Echo colour
    echoColor: c.echoesColor ?? null, // e.g. "#1765B5"
    echoIcon: c.echoesIconMobileUrl ?? null,
    schoolIcon: c.schoolIconMobileUrl ?? null,
    // Effect of the card (name + rule text), null if the card has no effect
    effect: c.effectNameIt ? { name: localized(c.effectNameIt, c.effectNameEn), text: localized(c.effectDescriptionIt, c.effectDescriptionEn) ?? '' } : null,
    ability: c.effectNameIt ?? null, // used by the "Abilità" filter
  }
}

/**
 * Downloads ALL the pages of a paginated backend list and joins them.
 * The backend answers { content, totalPages, totalElements, currentPage }
 * and gives at most 10 items per page.
 * The first page says how many pages there are: the others are then asked all together
 * (in parallel), not one after the other. With 5 pages: 2 waits instead of 5.
 * @param {string} path - e.g. "/private/collections"
 * @param {string} [order] - sorting parameters, e.g. "sortBy=card.id&direction=ASC"
 * @returns {Promise<{ items: object[], total: number }>}
 */
// Items per page asked to the backend: 10 is its maximum today (@Max(10) in the controllers).
// If the backend allows bigger pages, raising this number means fewer requests.
const PAGE_SIZE = 10

export async function allPages(path, order = '') {
  const pageUrl = (page) => `${path}?pageNumber=${page}&pageSize=${PAGE_SIZE}${order ? `&${order}` : ''}`
  const first = await apiGet(pageUrl(0))
  // At most 100 pages (= 1000 items): a safety brake
  const pageCount = Math.min(first?.totalPages ?? 0, 100)
  const others = await Promise.all(
    Array.from({ length: Math.max(pageCount - 1, 0) }, (_, i) => apiGet(pageUrl(i + 1))),
  )
  // Promise.all keeps the order of the pages: the items stay in the order of the backend
  const items = [first, ...others].flatMap((data) => data?.content ?? [])
  return { items, total: first?.totalElements ?? items.length }
}
