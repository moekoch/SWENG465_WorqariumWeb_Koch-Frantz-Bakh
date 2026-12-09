import { describe, expect, it } from 'vitest'
import { cardName, createDeck, shuffle, sortByRank } from './cards.js'

describe('deck', () => {
  it('has 52 different cards, 13 of each suit', () => {
    const deck = createDeck()
    expect(deck).toHaveLength(52)
    expect(new Set(deck.map((card) => card.code)).size).toBe(52)
    for (const suit of ['S', 'H', 'D', 'C']) expect(deck.filter((card) => card.suit === suit)).toHaveLength(13)
  })
  it('shuffling keeps every card', () => {
    const shuffled = shuffle(createDeck())
    expect(sortByRank(shuffled).map((c) => c.code).sort()).toEqual(createDeck().map((c) => c.code).sort())
  })
  it('names cards for screen readers', () => {
    expect(cardName({ rank: 'Q', suit: 'H' })).toBe('Queen of Hearts')
    expect(cardName({ rank: '10', suit: 'S' })).toBe('10 of Spades')
  })
})
