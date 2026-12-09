import { describe, expect, it } from 'vitest'
import { askForRank, askableRanks, chooseSharkRank, collectBooks, createGame, outcomeOf, playSharkTurn } from './goFishRules.js'

const c = (code) => ({ code, rank: code.slice(0, -1), suit: code.slice(-1) })
const hand = (...codes) => codes.map(c)
const base = (over = {}) => ({
  deck: [], playerHand: [], sharkHand: [], playerBooks: [], sharkBooks: [], playerAsked: [],
  turn: 'player', message: '', log: [], gameOver: false, winner: null, ...over,
})
const allCards = (g) => g.deck.length + g.playerHand.length + g.sharkHand.length + 4 * (g.playerBooks.length + g.sharkBooks.length)

// seeded random so games are repeatable
function seeded(seed) {
  let value = seed
  return () => ((value = (value * 16807) % 2147483647) - 1) / 2147483646
}

describe('Go-Fish rules', () => {
  it('deals 7 cards each and keeps all 52 cards in play', () => {
    const game = createGame(seeded(3))
    expect(allCards(game)).toBe(52)
    expect(game.turn).toBe('player')
  })

  it('lays down four of a kind as a book', () => {
    const { hand: left, books } = collectBooks(hand('7S', '7H', '7D', '7C', 'KS'), [])
    expect(books).toEqual(['7'])
    expect(left.map((x) => x.code)).toEqual(['KS'])
  })

  it('only lets you ask for ranks you hold', () => {
    const game = base({ playerHand: hand('3S', '9H'), sharkHand: hand('5D'), deck: hand('2C') })
    expect(askableRanks(game)).toEqual(['3', '9'])
    expect(askForRank(game, '5')).toBe(game)
  })

  it('takes all matching cards and keeps the turn', () => {
    const game = base({ playerHand: hand('3S', '9H'), sharkHand: hand('3D', '3C', 'KD'), deck: hand('2C', '4C') })
    const next = askForRank(game, '3')
    expect(next.playerHand.map((x) => x.code).sort()).toEqual(['3C', '3D', '3S', '9H'])
    expect(next.sharkHand.map((x) => x.code)).toEqual(['KD'])
    expect(next.turn).toBe('player')
  })

  it('goes fishing on a miss and passes the turn (unless you draw the rank)', () => {
    const miss = askForRank(base({ playerHand: hand('3S'), sharkHand: hand('KD'), deck: hand('8C', '2C') }), '3')
    expect(miss.turn).toBe('shark')
    expect(miss.playerHand).toHaveLength(2)
    const lucky = askForRank(base({ playerHand: hand('3S'), sharkHand: hand('KD'), deck: hand('3C', '2C') }), '3')
    expect(lucky.turn).toBe('player')
  })

  it('the Shark asks for ranks you asked for first', () => {
    const game = base({ turn: 'shark', sharkHand: hand('4S', '9S', '9H'), playerAsked: ['4'] })
    expect(chooseSharkRank(game, () => 0)).toBe('4')
    expect(chooseSharkRank({ ...game, playerAsked: [] }, () => 0)).toBe('9') // holds most nines
  })

  it('the Shark takes your cards and asks again', () => {
    const game = base({ turn: 'shark', sharkHand: hand('4S'), playerHand: hand('4H', 'JD'), playerAsked: ['4'], deck: hand('2C') })
    const next = playSharkTurn(game, () => 0)
    expect(next.sharkHand.map((x) => x.code).sort()).toEqual(['4H', '4S'])
    expect(next.turn).toBe('shark')
  })

  it('ends when all 13 books are made and picks the winner', () => {
    const ranks = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q']
    const game = base({ playerBooks: ranks.slice(0, 7), sharkBooks: ranks.slice(7), playerHand: hand('KS', 'KH'), sharkHand: hand('KD', 'KC') })
    const done = askForRank(game, 'K')
    expect(done.gameOver).toBe(true)
    expect(done.playerBooks).toHaveLength(8)
    expect(outcomeOf(done)).toBe('win')
  })

  it('always finishes a full game with every card accounted for', () => {
    for (let seed = 1; seed <= 60; seed += 1) {
      const random = seeded(seed)
      let game = createGame(random)
      for (let step = 0; step < 500 && !game.gameOver; step += 1) {
        game = game.turn === 'player' ? askForRank(game, askableRanks(game)[Math.floor(random() * askableRanks(game).length)]) : playSharkTurn(game, random)
        expect(allCards(game)).toBe(52)
      }
      expect(game.gameOver).toBe(true)
      expect(game.playerBooks.length + game.sharkBooks.length).toBe(13)
    }
  })
})
