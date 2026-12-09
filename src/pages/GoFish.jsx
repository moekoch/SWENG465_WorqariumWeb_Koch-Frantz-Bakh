import { useEffect, useState } from 'react'
import { CardTable, Seat } from '../components/cards/CardTable.jsx'
import PlayingCard from '../components/cards/PlayingCard.jsx'
import { SHARK_IMAGE } from '../fishImages.js'
import { rankName, rankPlural, sortByRank } from '../games/cards.js'
import { askForRank, createGame, outcomeOf, playSharkTurn } from '../games/goFishRules.js'
import { useGameReward } from '../games/useGameReward.js'

const RULES = (
  <>
    <p>Collect the most <strong>books</strong>: all four cards of one rank.</p>
    <ul>
      <li>On your turn, pick one of your cards to ask the Shark for that rank.</li>
      <li>If the Shark has any, it hands them all over and you ask again.</li>
      <li>If not, <strong>Go Fish</strong>: you draw a card. Draw the rank you asked for and you go again.</li>
      <li>Books are laid down straight away. If your hand runs out, you draw a card.</li>
      <li>When all 13 books are made, whoever has more wins.</li>
    </ul>
    <p>Keyboard: Tab to a card and press Enter to ask for its rank.</p>
  </>
)

function GoFish() {
  const [round, setRound] = useState(1)
  const [game, setGame] = useState(() => createGame())
  const outcome = game.gameOver ? outcomeOf(game) : null
  const { reward, pending } = useGameReward('go-fish', round, outcome)

  // the Shark takes its turn after a short pause so you can follow along
  useEffect(() => {
    if (game.turn !== 'shark' || game.gameOver) return undefined
    const timeoutId = window.setTimeout(() => setGame((current) => playSharkTurn(current)), 1100)
    return () => window.clearTimeout(timeoutId)
  }, [game])

  const newGame = () => {
    setGame(createGame())
    setRound((value) => value + 1)
  }

  const myTurn = game.turn === 'player' && !game.gameOver
  const hand = sortByRank(game.playerHand)
  const countOf = (rank) => game.playerHand.filter((card) => card.rank === rank).length

  return (
    <CardTable
      title="Go-Fish"
      subtitle="You vs. the Shark"
      rules={RULES}
      onNewGame={newGame}
      message={game.message}
      scores={[
        { label: 'Your books', value: game.playerBooks.length, highlight: myTurn },
        { label: 'Shark books', value: game.sharkBooks.length },
        { label: 'Deck', value: `${game.deck.length} left` },
      ]}
      gameOver={
        game.gameOver && {
          heading: outcome === 'win' ? 'You win!' : outcome === 'loss' ? 'The Shark wins' : "It's a tie",
          detail: game.message,
          outcome,
          reward,
          rewardPending: pending,
          onPlayAgain: newGame,
        }
      }
    >
      <Seat
        label="The Shark"
        detail={`${game.sharkHand.length} cards`}
        avatar={<img src={SHARK_IMAGE} alt="" />}
        active={game.turn === 'shark' && !game.gameOver}
      >
        <div className="cg-hand cg-fan">
          {game.sharkHand.map((card) => <PlayingCard key={card.code} faceDown size="sm" />)}
          {game.sharkHand.length === 0 && <span className="cg-empty">No cards</span>}
        </div>
      </Seat>

      <div className="cg-center">
        <div className="cg-pile">
          {game.deck.length > 0 ? <PlayingCard faceDown size="md" label={`Deck: ${game.deck.length} cards left`} /> : <span>Deck empty</span>}
          <span>{game.deck.length} in the pond</span>
        </div>
        <BookShelf title="Your books" books={game.playerBooks} />
        <BookShelf title="Shark's books" books={game.sharkBooks} />
      </div>

      <Seat label="Your hand" detail={`${game.playerHand.length} cards`} active={myTurn}>
        {hand.map((card) => (
          <PlayingCard
            key={card.code}
            card={card}
            size="lg"
            disabled={!myTurn}
            onSelect={() => setGame((current) => askForRank(current, card.rank))}
            label={`${rankName(card.rank)} of ${{ S: 'Spades', H: 'Hearts', D: 'Diamonds', C: 'Clubs' }[card.suit]}. Ask the Shark for ${rankPlural(card.rank)} (you have ${countOf(card.rank)})`}
          />
        ))}
        {hand.length === 0 && <span className="cg-empty">No cards in your hand</span>}
      </Seat>
    </CardTable>
  )
}

function BookShelf({ title, books }) {
  return (
    <div className="cg-pile">
      <span>{title}</span>
      <span className="cg-books" aria-label={`${title}: ${books.length ? books.map(rankPlural).join(', ') : 'none yet'}`}>
        {books.length ? books.map((rank) => <b key={rank}>{rank}</b>) : '—'}
      </span>
    </div>
  )
}

export default GoFish
