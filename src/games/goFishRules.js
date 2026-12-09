// Go-Fish against the Shark, as pure functions (see goFishRules.test.js).
//
// Rules (the common "books of four" version):
// - Each player is dealt 7 cards. On your turn ask for a rank you already hold.
// - If the other player has any, they hand over all of them and you ask again.
// - Otherwise "Go Fish": draw one card. If it is the rank you asked for, ask again;
//   if not, the turn passes.
// - Four of a kind is a book and is laid down straight away.
// - A player with no cards draws one when it's their turn (if the deck has any).
// - The game ends when all 13 books are made. Most books wins.
import { RANKS, rankName, rankPlural, shuffledDeck } from './cards.js'

const HAND_SIZE = 7
const TOTAL_BOOKS = RANKS.length

// lay down any four-of-a-kinds: returns { hand, books }
export function collectBooks(hand, books) {
  const counts = {}
  for (const card of hand) counts[card.rank] = (counts[card.rank] ?? 0) + 1
  const completed = Object.keys(counts).filter((rank) => counts[rank] === 4)
  return { hand: hand.filter((card) => !completed.includes(card.rank)), books: [...books, ...completed] }
}

export function createGame(random) {
  const deck = shuffledDeck(random)
  const player = collectBooks(deck.splice(0, HAND_SIZE), [])
  const shark = collectBooks(deck.splice(0, HAND_SIZE), [])
  return refill({
    deck,
    playerHand: player.hand,
    sharkHand: shark.hand,
    playerBooks: player.books,
    sharkBooks: shark.books,
    // ranks the player has asked for: the Shark remembers them (it's a smart shark)
    playerAsked: [],
    turn: 'player',
    message: 'Your turn: pick a card to ask the Shark for that rank.',
    log: [],
    gameOver: false,
    winner: null,
  })
}

// whoever is up with an empty hand draws a card (and anyone empty at game start)
function refill(game) {
  let next = game
  for (const who of ['player', 'shark']) {
    const handKey = `${who}Hand`
    const booksKey = `${who}Books`
    if (next[handKey].length === 0 && next.deck.length > 0) {
      const [card, ...deck] = next.deck
      const collected = collectBooks([card], next[booksKey])
      next = { ...next, deck, [handKey]: collected.hand, [booksKey]: collected.books }
    }
  }
  return next
}

const withLog = (game, line) => ({ ...game, message: line, log: [...game.log, line].slice(-6) })

// end the game once every book is made (or nobody can play any more)
export function finishIfNeeded(game) {
  const next = refill(game)
  const booksMade = next.playerBooks.length + next.sharkBooks.length
  const stuck = next.deck.length === 0 && (next.playerHand.length === 0 || next.sharkHand.length === 0)
  if (booksMade < TOTAL_BOOKS && !stuck) return next

  const mine = next.playerBooks.length
  const theirs = next.sharkBooks.length
  const winner = mine > theirs ? 'player' : mine < theirs ? 'shark' : 'draw'
  const message =
    winner === 'player'
      ? `You win, ${mine} books to ${theirs}!`
      : winner === 'shark'
        ? `The Shark wins, ${theirs} books to ${mine}.`
        : `It's a tie at ${mine} books each.`
  return { ...withLog(next, message), gameOver: true, turn: 'finished', winner }
}

export const outcomeOf = (game) => (game.winner === 'player' ? 'win' : game.winner === 'shark' ? 'loss' : 'draw')

// the ranks you are allowed to ask for (ones you hold), in order
export const askableRanks = (game) => RANKS.filter((rank) => game.playerHand.some((card) => card.rank === rank))

// the player asks the Shark for a rank
export function askForRank(game, rank) {
  if (game.gameOver || game.turn !== 'player') return game
  if (!game.playerHand.some((card) => card.rank === rank)) return game // must hold the rank

  const playerAsked = game.playerAsked.includes(rank) ? game.playerAsked : [...game.playerAsked, rank]
  const matches = game.sharkHand.filter((card) => card.rank === rank)

  if (matches.length > 0) {
    const player = collectBooks([...game.playerHand, ...matches], game.playerBooks)
    const madeBook = player.books.length > game.playerBooks.length
    return finishIfNeeded(
      withLog(
        {
          ...game,
          playerHand: player.hand,
          playerBooks: player.books,
          sharkHand: game.sharkHand.filter((card) => card.rank !== rank),
          // the player now holds them all: nothing left for the Shark to remember
          playerAsked: playerAsked.filter((asked) => !madeBook || asked !== rank),
        },
        `The Shark had ${matches.length} ${matches.length === 1 ? rankName(rank) : rankPlural(rank)}!${madeBook ? ` You made a book of ${rankPlural(rank)}.` : ''} Ask again.`,
      ),
    )
  }

  if (game.deck.length === 0) {
    return finishIfNeeded(withLog({ ...game, playerAsked, turn: 'shark' }, `Go Fish! The deck is empty. The Shark's turn.`))
  }

  const [drawn, ...deck] = game.deck
  const player = collectBooks([...game.playerHand, drawn], game.playerBooks)
  const lucky = drawn.rank === rank
  return finishIfNeeded(
    withLog(
      { ...game, deck, playerHand: player.hand, playerBooks: player.books, playerAsked, turn: lucky ? 'player' : 'shark' },
      lucky
        ? `Go Fish! You drew the ${rankName(rank)} you asked for. Ask again.`
        : `Go Fish! You drew a ${rankName(drawn.rank)}. The Shark's turn.`,
    ),
  )
}

// which rank the Shark asks for: one the player has asked for (and so probably
// still holds), else the rank it holds most of, else anything
export function chooseSharkRank(game, random = Math.random) {
  const held = [...new Set(game.sharkHand.map((card) => card.rank))]
  if (held.length === 0) return null
  const remembered = held.filter((rank) => game.playerAsked.includes(rank))
  if (remembered.length > 0) return remembered[Math.floor(random() * remembered.length)]
  const count = (rank) => game.sharkHand.filter((card) => card.rank === rank).length
  const most = Math.max(...held.map(count))
  const best = held.filter((rank) => count(rank) === most)
  return best[Math.floor(random() * best.length)]
}

// one ask by the Shark
export function playSharkTurn(game, random) {
  if (game.gameOver || game.turn !== 'shark') return game
  if (game.sharkHand.length === 0) {
    return finishIfNeeded(withLog({ ...game, turn: 'player' }, 'The Shark has no cards to ask with. Your turn.'))
  }

  const rank = chooseSharkRank(game, random)
  const matches = game.playerHand.filter((card) => card.rank === rank)

  if (matches.length > 0) {
    const shark = collectBooks([...game.sharkHand, ...matches], game.sharkBooks)
    return finishIfNeeded(
      withLog(
        {
          ...game,
          sharkHand: shark.hand,
          sharkBooks: shark.books,
          playerHand: game.playerHand.filter((card) => card.rank !== rank),
          playerAsked: game.playerAsked.filter((asked) => asked !== rank),
        },
        `The Shark asked for ${rankPlural(rank)} and took your ${matches.length}. It asks again.`,
      ),
    )
  }

  if (game.deck.length === 0) {
    return finishIfNeeded(withLog({ ...game, turn: 'player' }, `The Shark asked for ${rankPlural(rank)}: Go Fish, but the deck is empty. Your turn.`))
  }

  const [drawn, ...deck] = game.deck
  const shark = collectBooks([...game.sharkHand, drawn], game.sharkBooks)
  const lucky = drawn.rank === rank
  return finishIfNeeded(
    withLog(
      { ...game, deck, sharkHand: shark.hand, sharkBooks: shark.books, turn: lucky ? 'shark' : 'player' },
      lucky
        ? `The Shark asked for ${rankPlural(rank)}, went fishing and drew one. It asks again.`
        : `The Shark asked for ${rankPlural(rank)}. Go Fish! Your turn.`,
    ),
  )
}
