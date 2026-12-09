import GameCard from './GameCard'
import './CardImage.scss'

/**
 * Shows a card in whatever format it comes from the backend:
 *   - complete ready-made image (string, or object with "image") → shows it as before
 *   - otherwise, object with the values (atk, def, echo...) → draws it in layers with <GameCard>
 * This way the pages work both with the old data and with the new data.
 * className: a class that gives the sizes (width and height). For positions (absolute, rotate...)
 * wrap it in a <div>.
 *
 * @param {object} props - the component props
 * @param {object|string} props.card
 * @param {string} [props.className='']
 * @param {boolean} [props.eager=false] - the big card of the page: its images are downloaded first (see GameCard)
 * @returns {JSX.Element}
 */
export default function CardImage({ card, className = '', eager = false }) {
  if (card && typeof card === 'object' && !card.image && card.atk !== undefined) {
    return <GameCard card={card} className={className} eager={eager} />
  }
  const src = typeof card === 'string' ? card : card?.image
  const alt = typeof card === 'object' ? (card?.name ?? '') : ''
  return <img src={src} alt={alt} loading={eager ? 'eager' : 'lazy'} decoding="async" className={`card-image__image ${className}`} />
}
