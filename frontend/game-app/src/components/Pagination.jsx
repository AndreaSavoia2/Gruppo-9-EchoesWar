import { useEffect, useRef } from 'react'
import { useLanguage } from '../i18n/LanguageContext'
import './Pagination.scss'

/**
 * Page buttons under a list: "‹  Pagina 2 di 5  ›" (same look as the Cards page of the website).
 * It shows nothing when there is only one page.
 * Keyboard: on the first or last page the pressed button becomes disabled and would lose
 * the focus, so the focus goes to the other button (as in website/src/_js/pagination.js).
 *
 * @param {object} props - the component props
 * @param {number} props.page - the current page, from 1
 * @param {number} props.pageCount - how many pages there are
 * @param {Function} props.onChange - called with the new page number
 * @returns {JSX.Element|null}
 */
export default function Pagination({ page, pageCount, onChange }) {
  const { t } = useLanguage()
  const previousButton = useRef(null)
  const nextButton = useRef(null)
  const pressed = useRef(null) // the button pressed last: 'previous' or 'next'

  // After the page change: if the pressed button is now disabled, focus the other one.
  // preventScroll: the list has already scrolled to its top, the focus must not move it.
  useEffect(() => {
    if (pressed.current === 'previous' && page === 1) nextButton.current?.focus({ preventScroll: true })
    if (pressed.current === 'next' && page === pageCount) previousButton.current?.focus({ preventScroll: true })
    pressed.current = null
  }, [page, pageCount])

  /**
   * Remembers which button was pressed, then changes the page.
   * @param {'previous'|'next'} button
   * @param {number} newPage
   * @returns {void}
   */
  function go(button, newPage) {
    pressed.current = button
    onChange(newPage)
  }

  if (pageCount <= 1) return null
  return (
    <nav aria-label={t('pagination.label')} className="pagination">
      <button
        type="button"
        ref={previousButton}
        onClick={() => go('previous', page - 1)}
        disabled={page === 1}
        className="pagination__button pagination__button--previous"
      >
        <span className="visually-hidden">{t('pagination.previous')}</span>
      </button>
      {/* role="status": the screen reader reads the new page after a click */}
      <p role="status" className="pagination__status">{t('pagination.status', { page, pageCount })}</p>
      <button
        type="button"
        ref={nextButton}
        onClick={() => go('next', page + 1)}
        disabled={page === pageCount}
        className="pagination__button pagination__button--next"
      >
        <span className="visually-hidden">{t('pagination.next')}</span>
      </button>
    </nav>
  )
}
