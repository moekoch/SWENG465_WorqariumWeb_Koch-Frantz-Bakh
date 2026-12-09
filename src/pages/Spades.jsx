import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"
import { environmentStyle } from "../environmentImages.js"
import { getFishImage } from "../fishImages.js"
import { legalCards } from "../spadesRules.js"
import { useSession } from "../sessionContext.js"
import CoinIcon from "../components/CoinIcon.jsx"
import AmbientLight from "../components/AmbientLight.jsx"
import { useGameReward } from "../games/useGameReward.js"
import "./GameRoom.css"
import "./Spades.css"
import "../components/cards/CardTable.css"

const cardImages = import.meta.glob("../assets/cards/*.png", {
  eager: true,
  import: "default",
  query: "?url",
})

const SUITS = ["C", "D", "H", "S"]
const SUIT_NAMES = { C: "Clubs", D: "Diamonds", H: "Hearts", S: "Spades" }
const SUIT_SYMBOLS = { C: "♣", D: "♦", H: "♥", S: "♠" }
const RANKS = ["2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K", "A"]
const PLAYERS = ["You", "Left Opponent", "Partner", "Right Opponent"]
const EMPTY_HAND = []
const DIFFICULTIES = [
  { key: "easy", label: "Easy", blurb: "Relaxed play and straightforward bids." },
  { key: "medium", label: "Medium", blurb: "A balanced challenge for your team." },
  { key: "hard", label: "Hard", blurb: "Sharper bids and more thoughtful card play." },
]
const RULES = [
  {
    title: "Teams and bidding",
    body: "You and your partner play against the two opponents. Each player bids how many tricks they expect to take. A bid of zero is Nil: try not to win any tricks.",
  },
  {
    title: "Playing tricks",
    body: "The player to the dealer’s left leads. Follow the suit led if you can. The highest card of the led suit wins unless a Spade is played; the highest Spade wins. Spades cannot be led until they are broken, unless you only have Spades.",
  },
  {
    title: "Scoring",
    body: "Make your team’s contract to score 10 points per bid trick, plus one point for each overtrick. Every 10 bags costs 100 points. Missing the contract costs 10 points per bid trick. Nil is worth 100 points if successful and costs 100 if you take a trick.",
  },
  {
    title: "Winning",
    body: "The first team to reach 500 points wins. If both teams cross 500 in the same hand, the higher score wins.",
  },
]

function PlayerName({ name, image, className = "" }) {
  return (
    <span className={`spades-player-name ${className}`}>
      <img src={image} alt="" aria-hidden="true" />
      <span>{name}</span>
    </span>
  )
}

function shuffle(cards) {
  const shuffled = [...cards]
  for (let index = shuffled.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1))
    ;[shuffled[index], shuffled[swapIndex]] = [shuffled[swapIndex], shuffled[index]]
  }
  return shuffled
}

function createDeck() {
  return shuffle(
    SUITS.flatMap((suit) =>
      RANKS.map((rank) => ({
        code: `${rank}${suit}`,
        rank,
        suit,
        value: RANKS.indexOf(rank),
      })),
    ),
  )
}

function createRound({ difficulty, scores = [0, 0], bags = [0, 0], round = 1, dealer = 0 }) {
  const deck = createDeck()
  const players = PLAYERS.map((name, index) => ({
    name,
    team: index % 2 === 0 ? 0 : 1,
    hand: deck.slice(index * 13, (index + 1) * 13).sort(
      (first, second) =>
        SUITS.indexOf(first.suit) - SUITS.indexOf(second.suit) ||
        second.value - first.value,
    ),
    bid: null,
    tricks: 0,
  }))

  return {
    difficulty,
    scores,
    bags,
    round,
    dealer,
    players,
    phase: "bidding",
    turn: (dealer + 1) % 4,
    bidSelection: 3,
    trick: [],
    trickNumber: 0,
    leadSuit: null,
    spadesBroken: false,
    message: "Place your bid.",
    roundSummary: "",
  }
}

function createGame(difficulty) {
  return createRound({ difficulty })
}

function winningPlay(trick) {
  if (trick.length === 0) return null
  const leadSuit = trick[0].card.suit
  return trick.reduce((winner, play) => {
    const card = play.card
    const best = winner.card
    if (card.suit === best.suit) return card.value > best.value ? play : winner
    if (card.suit === "S") return play
    if (best.suit === "S") return winner
    return card.suit === leadSuit ? play : winner
  })
}

function applyBid(game, playerIndex, bid) {
  const players = game.players.map((player, index) =>
    index === playerIndex ? { ...player, bid } : player,
  )
  const nextTurn = (playerIndex + 1) % 4
  const allBid = players.every((player) => player.bid !== null)
  return {
    ...game,
    players,
    phase: allBid ? "playing" : "bidding",
    turn: allBid ? (game.dealer + 1) % 4 : nextTurn,
    message: allBid
      ? "All bids are in. The player to the dealer’s left leads."
      : players[nextTurn].name === "You"
        ? "Your bid is in. Prepare to play."
        : `${players[nextTurn].name} is choosing a bid.`,
  }
}

function chooseBotBid(game, playerIndex) {
  const hand = game.players[playerIndex].hand
  const spades = hand.filter((card) => card.suit === "S")
  let estimate = hand.reduce((total, card) => {
    if (card.rank === "A") return total + 1
    if (card.rank === "K" && hand.some((other) => other.suit === card.suit && other.rank === "A")) {
      return total + 0.6
    }
    if (card.rank === "K") return total + 0.8
    if (card.rank === "Q" && hand.filter((other) => other.suit === card.suit).length >= 3) {
      return total + 0.55
    }
    return total
  }, 0)
  estimate += Math.max(0, spades.length - 2) * 0.35
  if (game.difficulty === "easy") estimate += Math.random() < 0.35 ? 1 : 0
  if (game.difficulty === "hard") estimate += Math.max(0, spades.length - 3) * 0.2
  return Math.max(0, Math.min(13, Math.round(estimate)))
}

function chooseBotCard(game, playerIndex) {
  const hand = game.players[playerIndex].hand
  const options = legalCards(hand, game.trick, game.spadesBroken)
  if (game.difficulty === "easy") {
    return options[Math.floor(Math.random() * options.length)]
  }

  const currentWinner = winningPlay(game.trick)
  const partnerWinning = currentWinner?.player % 2 === playerIndex % 2
  const sorted = [...options].sort((first, second) => first.value - second.value)
  if (game.trick.length === 0) return sorted[0]
  if (partnerWinning) return sorted[0]

  const winningOptions = sorted.filter((card) =>
    winningPlay([...game.trick, { player: playerIndex, card }])?.player === playerIndex,
  )
  return winningOptions[0] ?? sorted[0]
}

function playCard(game, playerIndex, card) {
  const players = game.players.map((player, index) =>
    index === playerIndex
      ? { ...player, hand: player.hand.filter((handCard) => handCard.code !== card.code) }
      : player,
  )
  const trick = [...game.trick, { player: playerIndex, card }]
  const spadesBroken = game.spadesBroken || card.suit === "S"
  const nextTurn = (playerIndex + 1) % 4
  return {
    ...game,
    players,
    trick,
    turn: nextTurn,
    leadSuit: trick[0].card.suit,
    spadesBroken,
    message:
      trick.length === 4
        ? "Trick complete. Counting the winner…"
        : `${players[nextTurn].name} to play.`,
  }
}

function finishTrick(game) {
  const winner = winningPlay(game.trick)
  const players = game.players.map((player, index) =>
    index === winner.player ? { ...player, tricks: player.tricks + 1 } : player,
  )
  const trickNumber = game.trickNumber + 1
  if (trickNumber < 13) {
    return {
      ...game,
      players,
      trick: [],
      trickNumber,
      turn: winner.player,
      leadSuit: null,
      message: `${players[winner.player].name} won the trick and leads next.`,
    }
  }

  const nextScores = [...game.scores]
  const nextBags = [...game.bags]
  const summaries = [0, 1].map((team) => {
    const members = players.filter((player) => player.team === team)
    const contract = members.reduce((sum, player) => sum + (player.bid > 0 ? player.bid : 0), 0)
    const tricks = members.reduce((sum, player) => sum + player.tricks, 0)
    const nilScore = members.reduce((sum, player) => {
      if (player.bid !== 0) return sum
      return sum + (player.tricks === 0 ? 100 : -100)
    }, 0)
    let contractScore = 0
    let bagsWon = 0
    if (contract > 0) {
      if (tricks >= contract) {
        bagsWon = tricks - contract
        contractScore = contract * 10 + bagsWon
      } else {
        contractScore = -contract * 10
      }
    }
    nextBags[team] += bagsWon
    if (nextBags[team] >= 10) {
      contractScore -= Math.floor(nextBags[team] / 10) * 100
      nextBags[team] %= 10
    }
    nextScores[team] += contractScore + nilScore
    return {
      team,
      contract,
      tricks,
      contractScore,
      nilScore,
      bagsWon,
      total: contractScore + nilScore,
    }
  })

  const summary = summaries
    .map(
      (result) =>
        `${result.team === 0 ? "Your team" : "Opponents"}: ${result.tricks} tricks, ` +
        `${result.total >= 0 ? "+" : ""}${result.total} points`,
    )
    .join(" · ")
  const gameOver = nextScores.some((score) => score >= 500) && nextScores[0] !== nextScores[1]
  const winningTeam = nextScores[0] > nextScores[1] ? 0 : 1

  return {
    ...game,
    players,
    phase: "roundOver",
    trick: game.trick,
    trickNumber,
    scores: nextScores,
    bags: nextBags,
    roundSummary: summary,
    message: gameOver
      ? `${winningTeam === 0 ? "Your team" : "The opponents"} reached 500 points and won!`
      : "Hand complete. Review the score, then deal the next hand.",
  }
}

function Spades() {
  const navigate = useNavigate()
  const { self } = useSession()
  const [game, setGame] = useState(null)
  const [selectedCard, setSelectedCard] = useState(null)
  const [rulesOpen, setRulesOpen] = useState(false)
  // counts games so each finished game is reported (and paid) once
  const [gameNumber, setGameNumber] = useState(0)
  const playerAvatars = [
    getFishImage(self?.avatarKey),
    getFishImage("orangeClownfish"),
    getFishImage("schoolingBannerfish"),
    getFishImage("moorishIdol"),
  ]

  useEffect(() => {
    if (!game) return undefined

    if (game.phase === "playing" && game.trick.length === 4) {
      const timeout = window.setTimeout(
        () => setGame((current) => current?.trick.length === 4 ? finishTrick(current) : current),
        1100,
      )
      return () => window.clearTimeout(timeout)
    }

    if (
      (game.phase === "bidding" && game.turn !== 0) ||
      (game.phase === "playing" && game.turn !== 0)
    ) {
      const timeout = window.setTimeout(() => {
        setGame((current) => {
          if (!current) return current
          if (current.phase === "bidding" && current.turn !== 0) {
            return applyBid(current, current.turn, chooseBotBid(current, current.turn))
          }
          if (current.phase === "playing" && current.turn !== 0 && current.trick.length < 4) {
            const card = chooseBotCard(current, current.turn)
            return playCard(current, current.turn, card)
          }
          return current
        })
      }, game.phase === "bidding" ? 650 : 550)
      return () => window.clearTimeout(timeout)
    }

    return undefined
  }, [game])

  const hand = game?.players[0].hand ?? EMPTY_HAND
  const playable = useMemo(
    () =>
      game?.phase === "playing" && game.turn === 0 && game.trick.length < 4
        ? legalCards(hand, game.trick, game.spadesBroken)
        : [],
    [game, hand],
  )
  const playableCodes = new Set(playable.map((card) => card.code))
  const gameOver =
    game?.phase === "roundOver" &&
    game.scores.some((score) => score >= 500) &&
    game.scores[0] !== game.scores[1]
  const { reward, pending: rewardPending } = useGameReward(
    "spades",
    gameNumber,
    gameOver ? (game.scores[0] > game.scores[1] ? "win" : "loss") : null,
  )

  const submitBid = () => {
    setGame((current) =>
      current?.phase === "bidding" && current.turn === 0
        ? applyBid(current, 0, current.bidSelection)
        : current,
    )
  }

  const confirmCard = () => {
    if (!selectedCard) return
    setGame((current) => {
      if (!current || current.phase !== "playing" || current.turn !== 0) return current
      const card = current.players[0].hand.find((item) => item.code === selectedCard)
      if (!card || !legalCards(current.players[0].hand, current.trick, current.spadesBroken)
        .some((item) => item.code === selectedCard)) return current
      return playCard(current, 0, card)
    })
    setSelectedCard(null)
  }

  const nextHand = () => {
    if (!game) return
    setSelectedCard(null)
    setGame(
      createRound({
        difficulty: game.difficulty,
        scores: game.scores,
        bags: game.bags,
        round: game.round + 1,
        dealer: (game.dealer + 1) % 4,
      }),
    )
  }

  const startNewGame = () => {
    setGame(createGame(game?.difficulty ?? "medium"))
    setGameNumber((value) => value + 1)
    setSelectedCard(null)
  }

  const topLabel = game?.players[2].name
  const trickCards = game?.trick ?? []

  return (
    <main
      className="scene game-room environment env-games spades-scene"
      style={environmentStyle("gamesBackground")}
    >
      <AmbientLight room="games" rays={false} />
      <button className="game-back" type="button" onClick={() => navigate("/games")}>
        ← Games room
      </button>
      <div className="game-table spades-table">
        <div className="spades-heading">
          <h1>Spades</h1>
          <button className="btn-secondary spades-rules-button" type="button" onClick={() => setRulesOpen(true)}>
            Rules
          </button>
        </div>
        <p className="game-message" aria-live="polite">
          {game?.message ?? "Choose a difficulty to start a game with your partner and two opponents."}
        </p>

        {!game && (
          <section className="spades-setup game-seat" aria-labelledby="spades-difficulty-heading">
            <h2 id="spades-difficulty-heading">Choose difficulty</h2>
            <p>Your partner and both opponents will be bots.</p>
            <div className="spades-difficulties">
              {DIFFICULTIES.map((difficulty) => (
                <button
                  className={`spades-difficulty spades-difficulty-${difficulty.key}`}
                  key={difficulty.key}
                  type="button"
                  onClick={() => {
                    setGame(createGame(difficulty.key))
                    setGameNumber((value) => value + 1)
                  }}
                >
                  <strong>{difficulty.label}</strong>
                  <span>{difficulty.blurb}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {game && (
          <>
            <section className="spades-scoreboard" aria-label="Score">
              <div className="spades-score-team">
                <span>Your team</span>
                <strong>{game.scores[0]}</strong>
                <small>{game.bags[0]} bags</small>
              </div>
              <div className="spades-score-middle">
                <span>Hand {game.round}</span>
                <small>First to 500</small>
              </div>
              <div className="spades-score-team">
                <span>Opponents</span>
                <strong>{game.scores[1]}</strong>
                <small>{game.bags[1]} bags</small>
              </div>
            </section>

            <section className="spades-board" aria-label="Spades table">
              <div className="spades-seat spades-seat-top">
                <strong className="spades-seat-name">
                  <PlayerName name={topLabel} image={playerAvatars[2]} />
                </strong>
                <span>{game.players[2].bid === null ? "Waiting to bid" : `Bid ${game.players[2].bid} · ${game.players[2].tricks} tricks`}</span>
                <span className="spades-card-count">{game.players[2].hand.length} cards</span>
              </div>
              <div className="spades-seat spades-seat-left">
                <strong className="spades-seat-name">
                  <PlayerName name={game.players[1].name} image={playerAvatars[1]} />
                </strong>
                <span>{game.players[1].bid === null ? "Waiting to bid" : `Bid ${game.players[1].bid} · ${game.players[1].tricks} tricks`}</span>
                <span className="spades-card-count">{game.players[1].hand.length} cards</span>
              </div>
              <div className="spades-trick" aria-label="Current trick">
                {Array.from({ length: 4 }, (_, playerIndex) => {
                  const played = trickCards.find((play) => play.player === playerIndex)
                  return (
                    <div className={`spades-trick-slot spades-trick-slot-${playerIndex}`} key={playerIndex}>
                      {played ? (
                        <>
                          <img
                            src={cardImages[`../assets/cards/${played.card.code}.png`]}
                            alt={`${played.card.rank} of ${SUIT_NAMES[played.card.suit]}, played by ${PLAYERS[playerIndex]}`}
                          />
                          <small>{PLAYERS[playerIndex]}</small>
                        </>
                      ) : (
                        <span>{PLAYERS[playerIndex]}</span>
                      )}
                    </div>
                  )
                })}
              </div>
              <div className="spades-seat spades-seat-right">
                <strong className="spades-seat-name">
                  <PlayerName name={game.players[3].name} image={playerAvatars[3]} />
                </strong>
                <span>{game.players[3].bid === null ? "Waiting to bid" : `Bid ${game.players[3].bid} · ${game.players[3].tricks} tricks`}</span>
                <span className="spades-card-count">{game.players[3].hand.length} cards</span>
              </div>
              <div className="spades-seat spades-seat-bottom">
                <strong className="spades-seat-name">
                  <PlayerName name="You" image={playerAvatars[0]} />
                </strong>
                <span>{game.players[0].bid === null ? "Your bid" : `Bid ${game.players[0].bid} · ${game.players[0].tricks} tricks`}</span>
              </div>
            </section>

            {game.phase === "bidding" && game.turn === 0 && (
              <section className="spades-action-panel" aria-label="Place your bid">
                <span className="spades-action-label">How many tricks will you take?</span>
                <div className="spades-bid-controls">
                  <button
                    className="btn-secondary"
                    type="button"
                    aria-label="Lower bid"
                    disabled={game.bidSelection <= 0}
                    onClick={() => setGame((current) => ({
                      ...current,
                      bidSelection: Math.max(0, current.bidSelection - 1),
                    }))}
                  >
                    −
                  </button>
                  <strong className="spades-bid-value">{game.bidSelection}</strong>
                  <button
                    className="btn-secondary"
                    type="button"
                    aria-label="Raise bid"
                    disabled={game.bidSelection >= 13}
                    onClick={() => setGame((current) => ({
                      ...current,
                      bidSelection: Math.min(13, current.bidSelection + 1),
                    }))}
                  >
                    +
                  </button>
                  <button className="btn-primary" type="button" onClick={submitBid}>
                    Confirm bid
                  </button>
                </div>
                <small>Choose 0 for Nil.</small>
              </section>
            )}

            {game.phase === "playing" && game.turn === 0 && (
              <section className="spades-action-panel" aria-label="Your turn">
                <span className="spades-action-label">
                  {selectedCard
                    ? `Play ${selectedCard.slice(0, -1)}${SUIT_SYMBOLS[selectedCard.slice(-1)]}?`
                    : `Your turn · Trick ${game.trickNumber + 1} of 13`}
                </span>
                <div className="spades-play-controls">
                  {selectedCard && (
                    <>
                      <button className="btn-secondary" type="button" onClick={() => setSelectedCard(null)}>
                        Cancel
                      </button>
                      <button className="btn-primary" type="button" onClick={confirmCard}>
                        Play card
                      </button>
                    </>
                  )}
                  {game.trick.length === 0 && !game.spadesBroken && (
                    <small>Spades have not been broken.</small>
                  )}
                </div>
              </section>
            )}

            <section className="spades-hand-section" aria-label="Your hand">
              <h2>Your hand</h2>
              <div className="spades-hand">
                {hand.map((card) => {
                  const canPlay = playableCodes.has(card.code)
                  return (
                    <button
                      className={`spades-hand-card${canPlay ? " is-playable" : ""}${selectedCard === card.code ? " is-selected" : ""}`}
                      key={card.code}
                      type="button"
                      disabled={!canPlay}
                      onClick={() => setSelectedCard((current) => current === card.code ? null : card.code)}
                      aria-label={`${canPlay ? "Select" : "Cannot play"} ${card.rank} of ${SUIT_NAMES[card.suit]}`}
                      aria-pressed={selectedCard === card.code}
                      title={`${card.rank}${SUIT_SYMBOLS[card.suit]}`}
                    >
                      <img src={cardImages[`../assets/cards/${card.code}.png`]} alt="" />
                    </button>
                  )
                })}
              </div>
            </section>

            {game.phase === "roundOver" && (
              <section className="spades-round-result" aria-live="polite">
                <h2>{gameOver ? (game.scores[0] > game.scores[1] ? "Your team wins!" : "The opponents win") : "Hand complete"}</h2>
                <p>{game.roundSummary}</p>
                {gameOver && (
                  <p className="cg-reward">
                    <CoinIcon size={22} />
                    {rewardPending
                      ? "Counting your coins…"
                      : reward
                        ? reward.pointsEarned > 0
                          ? `+${reward.pointsEarned} coins · ${reward.points} total`
                          : `You've earned today's ${reward.dailyCap} game coins.`
                        : "Your coins are on their way to your balance."}
                  </p>
                )}
                {gameOver ? (
                  <button className="btn-primary" type="button" onClick={startNewGame}>
                    New game
                  </button>
                ) : (
                  <button className="btn-primary" type="button" onClick={nextHand}>
                    Deal next hand
                  </button>
                )}
              </section>
            )}
          </>
        )}
      </div>

      {rulesOpen && (
        <div className="spades-modal-backdrop" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setRulesOpen(false)
        }}>
          <section
            className="spades-rules-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="spades-rules-heading"
          >
            <button
              className="spades-modal-close"
              type="button"
              aria-label="Close rules"
              onClick={() => setRulesOpen(false)}
            >
              ×
            </button>
            <h2 id="spades-rules-heading">Rules &amp; how to play</h2>
            {RULES.map((section) => (
              <div className="spades-rule" key={section.title}>
                <h3>{section.title}</h3>
                <p>{section.body}</p>
              </div>
            ))}
            <button className="btn-primary" type="button" onClick={() => setRulesOpen(false)}>
              Got it
            </button>
          </section>
        </div>
      )}
    </main>
  )
}

export default Spades
