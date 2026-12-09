import { describe, expect, it } from 'vitest'
import { canDouble, createGame, describeHand, doubleDown, handTotal, hit, isSoft, stand } from './blackjackRules.js'

const c = (code) => ({ code, rank: code.slice(0, -1), suit: code.slice(-1) })
const hand = (...codes) => codes.map(c)
const game = (player, dealer, deck = []) => ({ deck: hand(...deck), playerHand: hand(...player), dealerHand: hand(...dealer), phase: 'player', doubled: false, outcome: null, message: '' })

function seeded(seed) {
  let value = seed
  return () => ((value = (value * 16807) % 2147483647) - 1) / 2147483646
}

describe('Blackjack rules', () => {
  it('counts Aces as 1 or 11', () => {
    expect(handTotal(hand('AS', 'KD'))).toBe(21)
    expect(handTotal(hand('AS', 'AD', '9C'))).toBe(21)
    expect(handTotal(hand('AS', 'AD', 'AC', 'AH'))).toBe(14)
    expect(isSoft(hand('AS', '6D'))).toBe(true)
    expect(isSoft(hand('AS', '6D', '10C'))).toBe(false)
    expect(describeHand(hand('AS', '6D'))).toBe('Soft 17')
    expect(describeHand(hand('KS', 'QD', '5C'))).toBe('Bust (25)')
  })

  it('busting loses straight away, before the dealer plays', () => {
    const next = hit(game(['10S', '6D'], ['9C', '7H'], ['KD']))
    expect(next.phase).toBe('finished')
    expect(next.outcome).toBe('loss')
    expect(next.dealerHand).toHaveLength(2)
  })

  it('dealer draws to 17 and stands on soft 17', () => {
    const next = stand(game(['10S', '8D'], ['10C', '4H'], ['2D', '5S', '9C']))
    expect(handTotal(next.dealerHand)).toBe(21) // 14 + 2 + 5
    const soft = stand(game(['10S', '8D'], ['AC', '6H'], ['5D']))
    expect(soft.dealerHand).toHaveLength(2)
    expect(soft.outcome).toBe('win') // 18 beats soft 17
  })

  it('pushes on a tie and pays a dealer bust', () => {
    expect(stand(game(['10S', '8D'], ['9C', '9H'])).outcome).toBe('draw')
    expect(stand(game(['10S', '2D'], ['10C', '6H'], ['KD'])).outcome).toBe('win')
  })

  it('blackjack beats a three-card 21', () => {
    const next = stand(game(['7S', '7D', '7C'], ['AC', 'KH']))
    expect(next.outcome).toBe('loss')
  })

  it('double down takes exactly one card and only on the first two', () => {
    const start = game(['5S', '6D'], ['10C', '7H'], ['10D', '2C'])
    expect(canDouble(start)).toBe(true)
    const next = doubleDown(start)
    expect(next.playerHand).toHaveLength(3)
    expect(next.doubled).toBe(true)
    expect(next.outcome).toBe('win')
    expect(canDouble(game(['2S', '3D', '4C'], ['10C', '7H']))).toBe(false)
  })

  it('every dealt game is valid and finishes', () => {
    for (let seed = 1; seed <= 200; seed += 1) {
      const random = seeded(seed)
      let g = createGame(random)
      expect(g.playerHand.length + g.dealerHand.length + g.deck.length).toBe(52)
      while (g.phase === 'player') g = handTotal(g.playerHand) < 16 ? hit(g) : stand(g)
      expect(['win', 'loss', 'draw']).toContain(g.outcome)
      if (g.outcome !== 'loss' || handTotal(g.playerHand) <= 21) {
        const dealer = handTotal(g.dealerHand)
        expect(dealer >= 17 || g.dealerHand.length === 2).toBe(true)
      }
    }
  })
})
