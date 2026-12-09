// A standard 52-card deck shared by every card game. Cards are plain objects
// { code: 'QH', rank: 'Q', suit: 'H' } so the rules can be tested without images.
export const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K']
export const SUITS = ['S', 'H', 'D', 'C']

const RANK_NAMES = { A: 'Ace', J: 'Jack', Q: 'Queen', K: 'King' }
const SUIT_NAMES = { S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' }
const SUIT_SYMBOLS = { S: '♠', H: '♥', D: '♦', C: '♣' }

export const rankName = (rank) => RANK_NAMES[rank] ?? rank
// "Queens", "7s"
export const rankPlural = (rank) => `${rankName(rank)}s`
// "Queen of Hearts" (what a screen reader hears for a card)
export const cardName = (card) => `${rankName(card.rank)} of ${SUIT_NAMES[card.suit]}`
export const suitSymbol = (suit) => SUIT_SYMBOLS[suit]
export const isRed = (card) => card.suit === 'H' || card.suit === 'D'

export function createDeck() {
  return SUITS.flatMap((suit) => RANKS.map((rank) => ({ code: `${rank}${suit}`, rank, suit })))
}

// Fisher-Yates shuffle; `random` can be swapped in tests for a repeatable order
export function shuffle(cards, random = Math.random) {
  const deck = [...cards]
  for (let index = deck.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1))
    ;[deck[index], deck[swapIndex]] = [deck[swapIndex], deck[index]]
  }
  return deck
}

export const shuffledDeck = (random) => shuffle(createDeck(), random)

// sort a hand by rank (then suit) for display
export const sortByRank = (cards) =>
  [...cards].sort((a, b) => RANKS.indexOf(a.rank) - RANKS.indexOf(b.rank) || SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit))
