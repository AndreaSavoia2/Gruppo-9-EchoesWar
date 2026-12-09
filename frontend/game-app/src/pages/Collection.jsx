import { useEffect, useRef, useState } from 'react'
import AppLayout from '../components/AppLayout'
import Button from '../components/Button'
import Skeleton from '../components/Skeleton'
import ErrorMessage from '../components/ErrorMessage'
import CollectionTabs from '../components/collection/CollectionTabs'
import Filter from '../components/collection/Filter'
import CollectionCard from '../components/collection/CollectionCard'
import Pagination from '../components/Pagination'
import { useLanguage } from '../i18n/LanguageContext'
import { getCollection, getCollectionFilters } from '../api/collection'
import './Collection.scss'

// The 4 filters: "key" = name used with the backend, "label" = text on the button
const FILTERS = [
  { key: 'school', label: 'filters.school' },
  { key: 'echo', label: 'filters.echo' },
  { key: 'rarity', label: 'filters.rarity' },
  { key: 'ability', label: 'filters.ability' },
]
const NO_FILTERS = { school: [], echo: [], rarity: [], ability: [] }

// Cards in one page: 3 rows of 4 on desktop, 6 rows of 2 on mobile (as the Cards page of the website).
// The backend cannot filter the collection, so we download all the cards and make the pages here:
// this way the filters work on the whole collection.
const PAGE_SIZE = 12
const FIRST_ROW = 4 // cards visible without scrolling: their images are not lazy

/**
 * /collection — the owned cards, with the filters
 *
 * @returns {JSX.Element}
 */
export default function Collection() {
  const { t } = useLanguage()
  const [filters, setFilters] = useState(NO_FILTERS)
  const [openFilter, setOpenFilter] = useState(null) // e.g. 'school', or null

  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  /** Downloads the cards that match the filters */
  async function loadCards() {
    try {
      setData(await getCollection(filters))
      setError(null)
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }

  // [filters] = again every time the filters change
  useEffect(() => {
    loadCards()
  }, [filters])

  // Current page, from 1. New filters = back to the first page (in apply and resetAll).
  const [page, setPage] = useState(1)
  const listTop = useRef(null) // the list: after a page change we go back to its top

  const pageCount = Math.ceil((data?.cardList.length ?? 0) / PAGE_SIZE)
  const pageCards = data?.cardList.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE) ?? []

  /**
   * Shows another page and goes back to the top of the list.
   * @param {number} newPage - from 1
   * @returns {void}
   */
  function changePage(newPage) {
    setPage(newPage)
    listTop.current?.scrollIntoView({ block: 'start' })
  }

  // The possible values of every filter (they never change, so only once)
  const [options, setOptions] = useState(null)
  useEffect(() => {
    getCollectionFilters().then(setOptions).catch(() => setOptions(null))
  }, [])

  const activeFilters = Object.values(filters).some((values) => values.length > 0)

  // Esc key = close the menu of the open filter
  useEffect(() => {
    if (!openFilter) return
    const onKey = (event) => event.key === 'Escape' && setOpenFilter(null)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [openFilter])

  /** Applies the values chosen in one filter. */
  function apply(key, values) {
    setFilters({ ...filters, [key]: values })
    setPage(1)
    setOpenFilter(null)
  }

  /** Removes all the filters. */
  function resetAll() {
    setFilters(NO_FILTERS)
    setPage(1)
  }

  return (
    <AppLayout activePage="collection" mobileBackground={null} desktopBackground="/images/collection-background.webp">
      <div className="collection__column">
        {/* Header: on mobile with the library image behind */}
        <div className="collection__column-2">
          <div aria-hidden="true" className="collection__box">
            <img src="/images/collection-background.webp" alt="" className="collection__image" />
            <div className="collection__box-2" />
          </div>
          <h1 className="collection__title">{t('collection.collection')}</h1>
          {data ? (
            <p className="collection__text">{t('collection.cardsInYourCollection', { total: data.total })}</p>
          ) : (
            <Skeleton className="collection__skeleton" />
          )}
        </div>

        <div className="collection__column-3">
          <CollectionTabs active="cards" />

          {/* Filters: above the dark veil only while a menu is open */}
          <div className={`collection__row ${openFilter ? 'collection__row--open' : ''}`}>
            {FILTERS.map(({ key, label }) => (
              <Filter
                key={key}
                label={t(label)}
                options={options?.[key]}
                chosen={filters[key]}
                isOpen={openFilter === key}
                onOpen={() => setOpenFilter(key)}
                onClose={() => setOpenFilter(null)}
                onApply={(values) => apply(key, values)}
              />
            ))}
          </div>
        </div>

        {/* Dark veil behind the open menu: tap it to close */}
        {openFilter && (
          <button
            type="button"
            aria-label={t('collection.closeTheMenu')}
            onClick={() => setOpenFilter(null)}
            className="collection__button"
          />
        )}

        {activeFilters && data && (
          <div className="collection__row-2">
            <p>{t('collection.cardsFound', { foundCards: data.foundCards })}</p>
            <button type="button" onClick={resetAll} className="collection__button-2">
              <span aria-hidden="true">✕</span>{t('collection.resetFilters')}</button>
          </div>
        )}

        {loading && (
          <div className="collection__grid">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <Skeleton key={n} className="collection__skeleton-2" />
            ))}
          </div>
        )}
        {error && <ErrorMessage />}

        {data?.cardList.length > 0 && (
          <>
            <ul ref={listTop} className="collection__list">
              {/* The first row on desktop (4 cards, 2 rows on mobile) is visible at once: not lazy */}
              {pageCards.map((card, i) => (
                <li key={card.id}>
                  <CollectionCard card={card} eager={i < FIRST_ROW} />
                </li>
              ))}
            </ul>
            <Pagination page={page} pageCount={pageCount} onChange={changePage} />
          </>
        )}

        {data?.cardList.length === 0 && <NoResults onReset={resetAll} activeFilters={activeFilters} />}
      </div>
    </AppLayout>
  )
}

/**
 * No card found
 *
 * @param {object} props - the component props
 * @param {Function} props.onReset
 * @param {boolean} props.activeFilters
 * @returns {JSX.Element}
 */
function NoResults({ onReset, activeFilters }) {
  const { t } = useLanguage()
  return (
    <div className="collection__no-results">
      <span aria-hidden="true" className="collection__no-results-label">
        🔍
      </span>
      <h2 className="collection__no-results-heading">{t('collection.noCardsFound')}</h2>
      <p>
        {activeFilters
          ? t('collection.noCardOfYour')
          : t('collection.yourCollectionIsStill')}
      </p>
      {activeFilters && (
        <Button variant="secondary" onClick={onReset}>{t('collection.resetFilters')}</Button>
      )}
    </div>
  )
}
