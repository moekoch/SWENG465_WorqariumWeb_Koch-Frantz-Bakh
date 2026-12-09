import { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import shark from "../assets/fish/shark.png"
import { connectSocket } from "../socket.js"
import { environmentStyle } from "../environmentImages.js"
import { getFishImage } from "../fishImages.js"
import "./GameRoom.css"
import "./Blackjack.css"

const cardImages = import.meta.glob("../assets/cards/*.png", {
  eager: true,
  import: "default",
  query: "?url",
})

const cardBack = cardImages["../assets/cards/gray_back.png"]

function cardCode(card) {
  if (typeof card.code === "string") return card.code
  const suit = { Clubs: "C", Diamonds: "D", Hearts: "H", Spades: "S" }[card.suit] ?? card.suit
  return `${card.rank ?? ""}${suit ?? ""}`
}

function cardRank(card) {
  return card.rank ?? cardCode(card).slice(0, -1)
}

function cardImage(card) {
  return cardImages[`../assets/cards/${cardCode(card)}.png`] ?? cardBack
}

function getScore(hand) {
  let score = 0
  let aces = 0

  for (const card of hand) {
    const rank = cardRank(card)
    if (rank === "A") {
      score += 11
      aces += 1
    } else {
      score += ["J", "Q", "K"].includes(rank) ? 10 : Number(rank)
    }
  }

  while (score > 21 && aces > 0) {
    score -= 10
    aces -= 1
  }

  return score
}

function normalizeGameState(payload) {
  if (!payload || typeof payload !== "object") return null

  const players = Array.isArray(payload.players) ? payload.players : []
  const selfId = payload.selfId
  const ownPlayer = players.find((player) => player.id === selfId)
  const opponent =
    payload.opponent ?? players.find((player) => player.id !== selfId)
  const hand = payload.hand ?? ownPlayer?.hand
  const dealerHand = payload.dealerHand ?? payload.dealer?.hand
  const status = payload.status ?? payload.phase

  if (
    !Array.isArray(hand) ||
    !Array.isArray(dealerHand) ||
    !opponent ||
    !["playing", "finished"].includes(status)
  ) {
    return null
  }

  return {
    ...payload,
    selfId,
    hand,
    dealerHand,
    opponent,
    status,
    isYourTurn:
      typeof payload.isYourTurn === "boolean"
        ? payload.isYourTurn
        : selfId != null && payload.turnUserId === selfId,
  }
}

function PlayingCards({ cards, hideSecondCard = false, rowClassName = "", ariaLabel }) {
  return (
    <div className={`blackjack-card-row ${rowClassName}`.trim()} aria-label={ariaLabel}>
      {cards.map((card, index) => (
        <img
          className="game-card blackjack-card"
          key={card.id ?? card.code ?? `${cardCode(card)}-${index}`}
          src={hideSecondCard && index === 1 ? cardBack : cardImage(card)}
          alt={
            hideSecondCard && index === 1
              ? "Face-down card"
              : `${cardRank(card)} playing card`
          }
        />
      ))}
    </div>
  )
}

function BlackjackX() {
  const navigate = useNavigate()
  const [connected, setConnected] = useState(false)
  const [game, setGame] = useState(null)
  const [isQueued, setIsQueued] = useState(false)
  const [availablePlayers, setAvailablePlayers] = useState([])
  const [error, setError] = useState("")
  const socketRef = useRef(null)

  useEffect(() => {
    const socket = connectSocket()
    socketRef.current = socket

    const handleConnect = () => {
      setConnected(true)
      setError("")
    }
    const handleDisconnect = () => {
      setConnected(false)
      setIsQueued(false)
      setAvailablePlayers([])
      setError("Connection lost. Rejoin the Blackjack lobby when you reconnect.")
    }
    const handleConnectError = () => {
      setConnected(false)
      setError("Could not connect to the game server. Check that it is running and try again.")
    }
    const handleState = (payload) => {
      const nextGame = normalizeGameState(payload)
      if (!nextGame) {
        setError("The server sent an invalid Blackjack game state.")
        return
      }

      setGame(nextGame)
      setIsQueued(false)
      setAvailablePlayers([])
      setError("")
    }
    const handleLobby = (players) => {
      setIsQueued(true)
      setAvailablePlayers(Array.isArray(players) ? players : [])
      setError("")
    }
    const handleError = (payload) => {
      setError(
        typeof payload === "string"
          ? payload
          : payload?.message ?? "The Blackjack request failed.",
      )
    }

    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("connect_error", handleConnectError)
    socket.on("blackjack:state", handleState)
    socket.on("blackjack:lobby", handleLobby)
    socket.on("blackjack:error", handleError)
    if (socket.connected) handleConnect()

    return () => {
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("connect_error", handleConnectError)
      socket.off("blackjack:state", handleState)
      socket.off("blackjack:lobby", handleLobby)
      socket.off("blackjack:error", handleError)
      socket.emit("blackjack:leave")
      if (socketRef.current === socket) socketRef.current = null
    }
  }, [])

  const findOpponent = () => {
    const socket = socketRef.current
    if (!socket?.connected) {
      setError("Connect to the game server before joining a Blackjack lobby.")
      return
    }

    setError("")
    setAvailablePlayers([])
    setIsQueued(true)
    socket.emit("blackjack:queue:join", (response) => {
      if (!response?.ok) {
        setIsQueued(false)
        setError(response?.message ?? "Could not join the Blackjack queue.")
      }
    })
  }

  const selectOpponent = (playerId) => {
    setError("")
    socketRef.current?.emit("blackjack:player:select", { playerId }, (response) => {
      if (!response?.ok) {
        setAvailablePlayers((players) =>
          players.filter((player) => player.id !== playerId),
        )
        setError("That player is no longer available. Choose someone else.")
      }
    })
  }

  const makeMove = (action) => {
    if (!game?.isYourTurn || game.status !== "playing") return
    socketRef.current?.emit(`blackjack:${action}`)
  }

  const isYourTurn = game?.status === "playing" && game.isYourTurn
  const opponentCardCount =
    game?.opponent?.cardCount ?? game?.opponent?.hand?.length ?? 0

  return (
    <main
      className="scene game-room environment env-games blackjack-scene"
      style={environmentStyle("gamesBackground")}
    >
      <button
        className="game-back"
        type="button"
        onClick={() => navigate("/games")}
      >
        ← Games room
      </button>

      <div className="game-table blackjack-table blackjack-multiplayer-table">
        <h1>Blackjack · Challenge</h1>
        <p className="game-message" aria-live="polite">
          {game?.message ??
            (connected
              ? isQueued
                ? availablePlayers.length
                  ? "Choose an available player to start a Blackjack game."
                  : "You’re in the lobby. Waiting for another player to join…"
                : "Find another player who is ready for Blackjack."
              : "Connecting to the game server…")}
        </p>

        {error && (
          <p className="game-error blackjackx-error" role="alert">
            {error}
          </p>
        )}

        {!game && (
          <section className="blackjackx-lobby" aria-labelledby="blackjackx-lobby-title">
            <h2 id="blackjackx-lobby-title">Play against another user</h2>
            <p>
              {connected
                ? isQueued
                  ? availablePlayers.length
                    ? "Choose an available player to start a game."
                    : "You’re in the lobby. Waiting for another player to join…"
                  : "Find another player for a live Blackjack game."
                : "Connecting to the game server…"}
            </p>
            {!isQueued && (
              <button
                className="btn-primary"
                type="button"
                onClick={findOpponent}
                disabled={!connected}
              >
                Find a player
              </button>
            )}
            {availablePlayers.map((player) => (
              <button
                className="blackjackx-player-choice"
                key={player.id}
                type="button"
                onClick={() => selectOpponent(player.id)}
              >
                <span className="blackjackx-choice-avatar" aria-hidden="true">
                  <img src={getFishImage(player.avatarKey)} alt="" />
                </span>
                <span>Play with {player.username}</span>
              </button>
            ))}
          </section>
        )}

        {game && (
          <>
            <section
              className="game-seat blackjackx-seat blackjackx-opponent"
              aria-label={`${game.opponent.username ?? "Opponent"}'s hand`}
            >
              <div className="game-avatar blackjackx-avatar" aria-hidden="true">
                <img src={getFishImage(game.opponent.avatarKey)} alt="" />
              </div>
              <div className="blackjackx-hand-heading">
                <h2>{game.opponent.username ?? "Opponent"}</h2>
                {game.status === "finished" && Number.isFinite(game.opponent.score) && (
                  <span className="blackjackx-score">Score: {game.opponent.score}</span>
                )}
                {game.status === "playing" && (
                  <p className="blackjackx-seat-status">
                    {game.opponent.stood
                      ? "Standing"
                      : game.isYourTurn
                        ? "Your turn"
                        : "Playing"}
                  </p>
                )}
              </div>
              {game.status === "finished" && Array.isArray(game.opponent.hand) ? (
                <PlayingCards
                  cards={game.opponent.hand}
                  rowClassName="blackjackx-opponent-revealed-cards"
                  ariaLabel={`${opponentCardCount} revealed cards`}
                />
              ) : (
                <div className="blackjackx-opponent-cards" aria-label={`${opponentCardCount} cards`}>
                  {Array.from({ length: opponentCardCount }, (_, index) => (
                    <img
                      className="game-card blackjack-card"
                      key={index}
                      src={cardBack}
                      alt="Face-down card"
                    />
                  ))}
                  {opponentCardCount === 0 && <span>No cards</span>}
                </div>
              )}
            </section>

            <section
              className="game-seat blackjackx-seat blackjackx-dealer"
              aria-label="Dealer hand"
            >
              <div className="game-avatar blackjack-shark blackjackx-dealer-avatar" aria-hidden="true">
                <img className="blackjack-shark-image" src={shark} alt="" />
              </div>
              <div className="blackjackx-hand-heading">
                <h2>Dealer</h2>
                {game.status === "finished" && (
                  <span className="blackjackx-score">Score: {getScore(game.dealerHand)}</span>
                )}
              </div>
              <PlayingCards
                cards={game.dealerHand}
                hideSecondCard={game.status === "playing"}
              />
            </section>

            <section
              className={`game-seat blackjackx-seat blackjackx-player${isYourTurn ? " is-your-turn" : ""}`}
              aria-label="Your hand"
            >
              <div className="blackjackx-hand-heading">
                <h2>Your hand</h2>
                <span className="blackjackx-score">Score: {getScore(game.hand)}</span>
              </div>
              <PlayingCards cards={game.hand} />
              {isYourTurn ? (
                <div className="blackjack-actions blackjackx-actions">
                  <button
                    className="btn-primary"
                    type="button"
                    onClick={() => makeMove("hit")}
                  >
                    Hit
                  </button>
                  <button
                    className="btn-secondary"
                    type="button"
                    onClick={() => makeMove("stand")}
                  >
                    Stand
                  </button>
                </div>
              ) : game.status === "playing" ? (
                <p className="blackjackx-seat-status">
                  {game.opponent.stood
                    ? "Waiting for the dealer"
                    : "Opponent’s turn"}
                </p>
              ) : null}
            </section>

            {game.status === "finished" && (
              <section className="blackjackx-result" aria-label="Game result">
                <h2>{game.message ?? "Hand complete"}</h2>
                <button
                  className="btn-primary"
                  type="button"
                  onClick={() => {
                    setGame(null)
                    findOpponent()
                  }}
                  disabled={!connected}
                >
                  Find another player
                </button>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  )
}

export default BlackjackX
