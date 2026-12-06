import { useLanguage } from '../i18n/LanguageContext'
import './Pagination.scss'

/**
 * Page buttons under a list: "‹  Pagina 2 di 5  ›" (same look as the Cards page of the website).
 * It shows nothing when there is only one page.
 *
 * @param {object} props - the component props
 * @param {number} props.page - the current page, from 1
 * @param {number} props.pageCount - how many pages there are
 * @param {Function} props.onChange - called with the new page number
 * @returns {JSX.Element|null}
 */
export default function Pagination({ page, pageCount, onChange }) {
  const { t } = useLanguage()
  if (pageCount <= 1) return null
  return (
    <nav aria-label={t('pagination.label')} className="pagination">
      <button
        type="button"
        onClick={() => onChange(page - 1)}
        disabled={page === 1}
        className="pagination__button pagination__button--previous"
      >
        <span className="visually-hidden">{t('pagination.previous')}</span>
      </button>
      {/* role="status": the screen reader reads the new page after a click */}
      <p role="status" className="pagination__status">{t('pagination.status', { page, pageCount })}</p>
      <button
        type="button"
        onClick={() => onChange(page + 1)}
        disabled={page === pageCount}
        className="pagination__button pagination__button--next"
      >
        <span className="visually-hidden">{t('pagination.next')}</span>
      </button>
    </nav>
  )
}
