// language.js: lingua della pagina, letta in un solo punto.
// La usano tutti gli script che scrivono testi (menu, "Torna su", Glossario, pagina Carte).

/**
 * Legge la lingua della pagina dall'attributo lang di <html>.
 * @returns {'it'|'en'} 'en' se la pagina è in inglese, altrimenti 'it'
 */
export function getLanguage() {
  if (document.documentElement.lang === 'en') {
    return 'en';
  }
  return 'it';
}
