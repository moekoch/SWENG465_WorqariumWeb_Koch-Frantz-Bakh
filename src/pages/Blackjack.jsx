import { useEffect, useState } from 'react'
import { CardTable, Seat } from '../components/cards/CardTable.jsx'
import PlayingCard from '../components/cards/PlayingCard.jsx'
import { SHARK_IMAGE } from '../fishImages.js'
import { canDouble, cardValue, createGame, describeHand, doubleDown, hit, stand } from '../games/blackjackRules.js'
import { useGameReward } from '../games/useGameReward.js'

const RULES = (
  <>
    <p>Get closer to <strong>21</strong> than the Shark dealer without going over.</p>
    <ul>
      <li>Number cards count their number, J/Q/K count 10, and an Ace counts 1 or 11.</li>
      <li><strong>Hit</strong> to take a card, <strong>Stand</strong> to stop.</li>
      <li><strong>Double down</strong> on your first two cards to take exactly one more card and stand.</li>
      <li>Over 21 is a bust and loses. The dealer draws until 17 and then stands.</li>
      <li>An Ace with a 10, J, Q or K is <strong>Blackjack</strong> and beats any other 21. Ties are a push.</li>
    </ul>
    <p>Keyboard: H to hit, S to stand, D to double down, N for a new hand.</p>
  </>
)

function Blackjack() {
  const [round, setRound] = useState(1)
  const [game, setGame] = useState(() => createGame())
  const [streak, setStreak] = useState({ wins: 0, losses: 0, pushes: 0 })
  const finished = game.phase === 'finished'
  const { reward, pending } = useGameReward('blackjack', round, finished ? game.outcome : null)

  const newHand = () => {
    setGame(createGame())
    setRound((value) => value + 1)
  }

  // tally the table's record once per finished hand
  const [tallied, setTallied] = useState(0)
  if (finished && tallied !== round) {
    setTallied(round)
    setStreak((prev) => ({
      wins: prev.wins + (game.outcome === 'win'),
      losses: prev.losses + (game.outcome === 'loss'),
      pushes: prev.pushes + (game.outcome === 'draw'),
    }))
  }

  // keyboard shortcuts (ignored while typing in the chat)
  useEffect(() => {
    const onKey = (event) => {
      if (event.target.closest?.('input, textarea, select, dialog') || event.metaKey || event.ctrlKey || event.altKey) return
      const key = event.key.toLowerCase()
      if (key === 'h') setGame(hit)
      else if (key === 's') setGame(stand)
      else if (key === 'd') setGame(doubleDown)
      else if (key === 'n' && finished) newHand()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [finished])

  const hideHole = game.phase === 'player'
  const playing = game.phase === 'player'

  return (
    <CardTable
      title="Blackjack"
      subtitle="A friendly game of 21 with the Shark"
      rules={RULES}
      onNewGame={newHand}
      message={game.message}
      scores={[
        { label: 'Wins', value: streak.wins, highlight: finished && game.outcome === 'win' },
        { label: 'Losses', value: streak.losses },
        { label: 'Pushes', value: streak.pushes },
      ]}
      actions={
        <>
          <button type="button" className="btn-primary" onClick={() => setGame(hit)} disabled={!playing} aria-keyshortcuts="H">
            Hit
          </button>
          <button type="button" className="btn-secondary" onClick={() => setGame(stand)} disabled={!playing} aria-keyshortcuts="S">
            Stand
          </button>
          <button type="button" className="btn-secondary" onClick={() => setGame(doubleDown)} disabled={!canDouble(game)} aria-keyshortcuts="D">
            Double down
          </button>
        </>
      }
      gameOver={
        finished && {
          heading: game.outcome === 'win' ? 'You win!' : game.outcome === 'loss' ? 'The dealer wins' : 'Push',
          detail: `${game.message}${game.doubled ? ' (doubled down)' : ''}`,
          outcome: game.outcome,
          reward,
          rewardPending: pending,
          onPlayAgain: newHand,
        }
      }
    >
      <Seat
        label="Dealer"
        detail={hideHole ? `Showing ${cardValue(game.dealerHand[0])}` : describeHand(game.dealerHand)}
        avatar={<img src={SHARK_IMAGE} alt="" />}
      >
        {game.dealerHand.map((card, index) => (
          <PlayingCard key={card.code} card={card} faceDown={hideHole && index === 1} size="lg" />
        ))}
      </Seat>
      <Seat label="Your hand" detail={describeHand(game.playerHand)} active={playing}>
        {game.playerHand.map((card) => <PlayingCard key={card.code} card={card} size="lg" />)}
      </Seat>
    </CardTable>
  )
}

export default Blackjack
