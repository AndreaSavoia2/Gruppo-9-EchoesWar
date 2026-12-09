// App language.
// For now there are two languages: Italian and English.
// The choice is saved only in the browser (localStorage): the backend has no "language" field yet.

import it from '../i18n/it'
import en from '../i18n/en'

/** The available languages: code (for the lang attribute) and name in the language itself. */
export const LANGUAGES = [
  { code: 'it', originalName: 'Italiano' },
  { code: 'en', originalName: 'English' },
]

const STORAGE_KEY = 'echoeswar_language' // name of the "drawer" in localStorage

/**
 * Finds a language from its code. The code is cleaned first: " EN " → "en".
 * @param {string|null} code - e.g. "it", "en", "EN"
 * @returns {{ code: string, originalName: string } | undefined} undefined if it is not "it" or "en"
 */
function find(code) {
  const clean = String(code ?? '').trim().toLowerCase()
  return LANGUAGES.find((language) => language.code === clean)
}

/**
 * The language at the start of the app, chosen ONCE in this order:
 *   1. "?lang=en" in the address (the static website passes it in its "Accedi" / "Log in" links)
 *   2. the language saved in the browser (last choice, from the link or from Profile → Language)
 *   3. Italian
 * A value that is missing, empty or not "it"/"en" is skipped.
 * The result is always saved, so it stays after the login and after a reload
 * (when "?lang=" is no longer in the address).
 * @returns {{ code: string, originalName: string }}
 */
function startLanguage() {
  let saved = null
  try {
    saved = localStorage.getItem(STORAGE_KEY)
  } catch {
    // localStorage not available (e.g. some private browsing modes)
  }
  const language = find(new URLSearchParams(window.location.search).get('lang')) ?? find(saved) ?? LANGUAGES[0]
  remember(language.code)
  return language
}

/**
 * Saves the language code in the browser.
 * @param {string} code - "it" or "en"
 * @returns {void}
 */
function remember(code) {
  try {
    localStorage.setItem(STORAGE_KEY, code)
  } catch {
    // nothing to do: the choice is valid while the page stays open
  }
}

// The language in use. It is decided once at the start; after that only saveLanguage() changes it
let current = startLanguage()

/**
 * The language in use.
 * @returns {{ code: string, originalName: string }}
 */
export function chosenLanguage() {
  return current
}

/**
 * Changes the language: the only place where it is written.
 * Saves it in the browser and applies it to the page.
 * @param {string} code - "it" or "en"
 * @returns {boolean} false if the code is not a language of the app (nothing changes)
 */
export function saveLanguage(code) {
  const language = find(code)
  if (!language) return false
  current = language
  remember(language.code)
  applyLanguage()
  return true
}

/**
 * A text from the backend in the language in use. The backend sends both versions
 * (e.g. nameIt / nameEn): if the English one is missing or empty, the Italian one is used,
 * so an empty text never appears.
 *   localized('Guardia', 'Guard') → "Guard" in English, "Guardia" in Italian
 *   localized('Guardia', '')      → "Guardia" in both languages
 * @param {string} italian
 * @param {string|null|undefined} english
 * @returns {string}
 */
export function localized(italian, english) {
  const hasEnglish = typeof english === 'string' && english.trim() !== ''
  return current.code === 'en' && hasEnglish ? english : italian
}

/**
 * Writes the language into the page:
 * - the lang attribute (<html lang="it">): screen readers need it to read with the right pronunciation;
 * - the meta description (the text search engines show under the title).
 *   index.html has the Italian one: with ?lang=en it becomes the English one.
 * @returns {void}
 */
export function applyLanguage() {
  document.documentElement.lang = current.code
  const description = document.querySelector('meta[name="description"]')
  if (description) description.content = (current.code === 'en' ? en : it)['meta.description']
}
