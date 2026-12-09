import { cardName } from '../../games/cards.js'

// card faces live in src/assets/cards as e.g. QH.png, plus gray_back.png
const CARD_IMAGES = import.meta.glob('../../assets/cards/*.png', { eager: true, import: 'default', query: '?url' })
const imageFor = (code) => CARD_IMAGES[`../../assets/cards/${code}.png`]
const CARD_BACK = imageFor('gray_back')

// One playing card. Every card game uses this so cards look and read the same.
// - faceDown: shows the back (and is announced as "Face-down card")
// - onSelect: makes it a button (e.g. ask for this rank, play this card)
// - size: 'sm' | 'md' | 'lg'
function PlayingCard({ card, faceDown = false, onSelect, disabled = false, selected = false, label, size = 'md', className = '', style }) {
  const name = faceDown || !card ? 'Face-down card' : cardName(card)
  const image = <img className="pc-image" src={faceDown || !card ? CARD_BACK : imageFor(card.code)} alt="" draggable="false" />
  const classes = `pc pc-${size}${faceDown ? ' is-face-down' : ''}${selected ? ' is-selected' : ''}${onSelect ? ' is-selectable' : ''} ${className}`

  if (onSelect) {
    return (
      <button type="button" className={classes} style={style} onClick={onSelect} disabled={disabled} aria-pressed={selected || undefined} aria-label={label ?? name} title={label ?? name}>
        {image}
      </button>
    )
  }
  return (
    <span className={classes} style={style} role="img" aria-label={label ?? name}>
      {image}
    </span>
  )
}

export default PlayingCard
