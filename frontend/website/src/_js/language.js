// Single source of the page language for every script that writes text.

/**
 * Reads the page language from the lang attribute of <html>.
 * @returns {'it'|'en'} 'en' if lang is exactly "en", otherwise 'it'
 */
export function getLanguage() {
  if (document.documentElement.lang === 'en') {
    return 'en';
  }
  return 'it';
}
