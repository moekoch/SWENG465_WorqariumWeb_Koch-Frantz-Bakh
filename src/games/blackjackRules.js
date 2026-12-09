// Blackjack against the Shark dealer, as pure functions (see blackjackRules.test.js).
//
// Rules: one deck, dealer stands on all 17s, blackjack (an Ace and a ten-card in the
// first two) beats any other 21. You may hit, stand, or double down on your first
// two cards (take exactly one more card, then the dealer plays). Ties are a push.
import { shuffledDeck } from './cards.js'

export function cardValue(card) {
  if (card.rank === 'A') return 11
  if (['J', 'Q', 'K'].includes(card.rank)) return 10
  return Number(card.rank)
}

// best total, counting Aces as 1 when 11 would bust
export function handTotal(hand) {
  let total = 0
  let aces = 0
  for (const card of hand) {
    total += cardValue(card)
    if (card.rank === 'A') aces += 1
  }
  while (total > 21 && aces > 0) {
    total -= 10
    aces -= 1
  }
  return total
}

// a "soft" hand counts an Ace as 11 (e.g. A + 6 = soft 17)
export function isSoft(hand) {
  let total = 0
  let aces = 0
  for (const card of hand) {
    total += cardValue(card)
    if (card.rank === 'A') aces += 1
  }
  while (total > 21 && aces > 0) {
    total -= 10
    aces -= 1
  }
  return aces > 0
}

export const isBlackjack = (hand) => hand.length === 2 && handTotal(hand) === 21

// what to show next to a hand: "Soft 17", "21", "Bust (24)", "Blackjack"
export function describeHand(hand) {
  const total = handTotal(hand)
  if (isBlackjack(hand)) return 'Blackjack'
  if (total > 21) return `Bust (${total})`
  return isSoft(hand) && total < 21 ? `Soft ${total}` : String(total)
}

function settle(game, dealerHand, deck) {
  const player = handTotal(game.playerHand)
  const dealer = handTotal(dealerHand)
  const playerBJ = isBlackjack(game.playerHand)
  const dealerBJ = isBlackjack(dealerHand)
  let outcome
  let message
  if (player > 21) [outcome, message] = ['loss', `Bust at ${player}. The dealer wins.`]
  else if (playerBJ && !dealerBJ) [outcome, message] = ['win', 'Blackjack! You win.']
  else if (dealerBJ && !playerBJ) [outcome, message] = ['loss', 'The dealer has Blackjack.']
  else if (dealer > 21) [outcome, message] = ['win', `The dealer busts at ${dealer}. You win!`]
  else if (player > dealer) [outcome, message] = ['win', `${player} beats ${dealer}. You win!`]
  else if (player < dealer) [outcome, message] = ['loss', `The dealer's ${dealer} beats your ${player}.`]
  else [outcome, message] = ['draw', `Push: you both have ${player}.`]
  return { ...game, deck, dealerHand, phase: 'finished', outcome, message }
}

export function createGame(random) {
  const deck = shuffledDeck(random)
  // deal like a table: player, dealer, player, dealer
  const playerHand = [deck[0], deck[2]]
  const dealerHand = [deck[1], deck[3]]
  const game = { deck: deck.slice(4), playerHand, dealerHand, phase: 'player', doubled: false, outcome: null, message: 'Your turn: hit, stand, or double down.' }
  // a natural on either side ends the hand straight away
  if (isBlackjack(playerHand) || isBlackjack(dealerHand)) return settle(game, dealerHand, game.deck)
  return game
}

export const canDouble = (game) => game.phase === 'player' && game.playerHand.length === 2 && !game.doubled

// dealer draws to 17 (stands on soft 17 too)
function dealerPlays(game) {
  const deck = [...game.deck]
  const dealerHand = [...game.dealerHand]
  while (handTotal(dealerHand) < 17 && deck.length > 0) dealerHand.push(deck.shift())
  return settle(game, dealerHand, deck)
}

export function hit(game) {
  if (game.phase !== 'player' || game.deck.length === 0) return game
  const [card, ...deck] = game.deck
  const next = { ...game, deck, playerHand: [...game.playerHand, card], message: 'Hit or stand?' }
  const total = handTotal(next.playerHand)
  if (total > 21) return settle(next, game.dealerHand, deck)
  if (total === 21) return dealerPlays(next) // nothing better to do than stand
  return next
}

export const stand = (game) => (game.phase === 'player' ? dealerPlays(game) : game)

export function doubleDown(game) {
  if (!canDouble(game) || game.deck.length === 0) return game
  const [card, ...deck] = game.deck
  const next = { ...game, deck, doubled: true, playerHand: [...game.playerHand, card] }
  if (handTotal(next.playerHand) > 21) return settle(next, game.dealerHand, deck)
  return dealerPlays(next)
}
