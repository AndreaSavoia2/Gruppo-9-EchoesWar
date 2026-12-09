import { apiGet, apiPost } from './client'
import { getPacks } from './packs'
import { translate } from '../i18n/translate'
import { localized } from '../utils/language'

/**
 * The shop products, the packs to open and the progress towards the legendary.
 * CONNECTED:
 *   GET /private/packs                     → [{ id, code, nameIt, descriptionIt, price, ... }]
 *                                            (price in credits; if it is missing the price is not shown)
 *   GET /private/packs/purchases/unopened  → packs bought and not opened yet
 * @returns {Promise<object>}
 */
export async function getShop() {
  const [bundles, packs] = await Promise.all([apiGet('/private/packs'), getPacks()])
  return {
    products: (bundles ?? []).map((p) => ({
      id: p.id,
      name: localized(p.nameIt, p.nameEn),
      image: '/images/pack.webp',
      description: localized(p.descriptionIt, p.descriptionEn),
      detail: null,
      // The price comes only from the backend (it can change): null = not sent, the Shop hides it
      price: typeof p.price === 'number' ? p.price : null,
    })),
    // Fixed text from the game rules (the backend does not send it)
    creditRules: translate('api.creditRules'),
    packsToOpen: packs.availableItems,
    legendary: packs.legendary,
  }
}

/**
 * Buys a pack.
 * CONNECTED: POST /private/packs/{id}/purchases → { purchaseId, remainingBalance, ... }
 * (the top bar reloads the new credits)
 * @param {number} productId - id of the pack
 * @returns {Promise<object>}
 */
export function buy(productId) {
  return apiPost(`/private/packs/${productId}/purchases`)
}
