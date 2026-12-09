import { useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { connectSocket } from "../socket.js"
import { environmentStyle } from "../environmentImages.js"
import { getFishImage } from "../fishImages.js"
import "./GameRoom.css"
import "./GoFish.css"

const cardImages = import.meta.glob("../assets/cards/*.png", {
  eager: true,
  import: "default",
  query: "?url",
})

const ranks = ["A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"]
const rankNames = {
  A: "Ace",
  J: "Jack",
  Q: "Queen",
  K: "King",
}

function formatRank(rank) {
  return rankNames[rank] ?? rank
}

function imageForCard(code) {
  return cardImages[`../assets/cards/${code}.png`]
}

function GoFishX() {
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
      setError("Connection lost. Rejoin the challenge when you reconnect.")
    }
    const handleConnectError = () => {
      setConnected(false)
      setError("Could not connect to the game server. Check that it is running and try again.")
    }
    const handleState = (nextGame) => {
      setGame({
        ...nextGame,
        youId: nextGame.selfId,
        turnPlayerId: nextGame.turnUserId,
        winner: nextGame.winnerId,
      })
      setIsQueued(false)
      setAvailablePlayers([])
      setError("")
    }
    const handleLobby = (players) => {
      setIsQueued(true)
      setAvailablePlayers(Array.isArray(players) ? players : [])
      setError("")
    }
    const handleError = ({ message }) => setError(message)

    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("connect_error", handleConnectError)
    // the shared socket is usually already connected by the time this page opens,
    // so "connect" won't fire again
    if (socket.connected) handleConnect()
    socket.on("gofish:state", handleState)
    socket.on("gofish:lobby", handleLobby)
    socket.on("gofish:error", handleError)

    return () => {
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("connect_error", handleConnectError)
      socket.off("gofish:state", handleState)
      socket.off("gofish:lobby", handleLobby)
      socket.off("gofish:error", handleError)
      // leave the game but keep the app-wide connection (map + friends use it too)
      socket.emit("gofish:leave")
    }
  }, [])

  const findOpponent = () => {
    setError("")
    setAvailablePlayers([])
    setIsQueued(true)
    socketRef.current?.emit("gofish:queue:join", (response) => {
      if (!response?.ok) {
        setIsQueued(false)
        setError(response?.message ?? "Could not join the Go Fish queue.")
      }
    })
  }

  const selectOpponent = (playerId) => {
    setError("")
    socketRef.current?.emit("gofish:player:select", { playerId }, (response) => {
      if (!response?.ok) {
        setAvailablePlayers((players) =>
          players.filter((player) => player.id !== playerId),
        )
        setError("That player is no longer available. Choose someone else.")
      }
    })
  }

  const askForRank = (rank) => {
    socketRef.current?.emit("gofish:ask", { rank })
  }

  const startAnotherGame = () => {
    setGame(null)
    findOpponent()
  }

  const myTurn = game?.status === "playing" && game.isYourTurn

  const sortedHand = useMemo(
    () =>
      [...(game?.hand ?? [])].sort(
        (first, second) => ranks.indexOf(first.rank) - ranks.indexOf(second.rank),
      ),
    [game?.hand],
  )

  return (
    <main
      className="scene game-room environment env-games go-fish-scene"
      style={environmentStyle("gamesBackground")}
    >
      <button
        className="game-back"
        type="button"
        onClick={() => navigate("/games")}
      >
        ← Games room
      </button>
      <div className="game-table go-fish-table">
        <h1>Go Fish · Challenge</h1>
        <p className="game-message" aria-live="polite">
          {game?.message ?? "Challenge another player to a live Go Fish game."}
        </p>

        {error && (
          <p className="game-error" role="alert">
            {error}
          </p>
        )}

        {!game && (
          <section className="go-fish-lobby" aria-labelledby="challenge-heading">
            <h2 id="challenge-heading">Play against another user</h2>
            <p>
              {connected
                ? isQueued
                  ? availablePlayers.length > 0
                    ? "Choose an available player to start a game."
                    : "You’re in the lobby. Waiting for another player to join…"
                  : "Find another player who is ready for a game."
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
                className="go-fish-player-choice"
                key={player.id}
                type="button"
                onClick={() => selectOpponent(player.id)}
              >
                <span className="go-fish-player-choice-avatar" aria-hidden="true">
                  <img src={getFishImage(player.avatarKey)} alt="" />
                </span>
                <span>Play with {player.username}</span>
              </button>
            ))}
          </section>
        )}

        {game && (
          <>
            <section className="game-seat go-fish-opponent" aria-label="Opponent's hand">
              {game.opponent && (
                <div className="game-avatar go-fish-shark" aria-hidden="true">
                  <img
                    className="go-fish-shark-image"
                    src={getFishImage(game.opponent.avatarKey)}
                    alt=""
                  />
                </div>
              )}
              <div className="go-fish-opponent-content">
                <h2>
                  {game.opponent?.username ??
                    (game.status === "waiting" ? "Waiting for a player" : "Opponent")}
                  {game.opponent && ` · ${game.opponent.cardCount} cards`}
                </h2>
                {game.opponent ? (
                  <>
                    <div className="go-fish-card-row">
                      {Array.from({ length: game.opponent.cardCount }, (_, index) => (
                        <img
                          className="game-card go-fish-card-back"
                          key={index}
                          src={cardImages["../assets/cards/gray_back.png"]}
                          alt="Face-down card"
                        />
                      ))}
                      {game.opponent.cardCount === 0 && <span>No cards</span>}
                    </div>
                    <p className="game-chip go-fish-books">
                      Books: {game.opponent.books}
                    </p>
                  </>
                ) : (
                  <p>Looking for another player…</p>
                )}
              </div>
              <div className="go-fish-deck" aria-label="Cards remaining">
                {game.deckCount > 0 ? (
                  <img src={cardImages["../assets/cards/gray_back.png"]} alt="" />
                ) : (
                  <span>Deck empty</span>
                )}
                <span>{game.deckCount} cards left</span>
              </div>
            </section>

            {game.status === "playing" && (
              <section
                className={`game-seat go-fish-player${myTurn ? " is-your-turn" : ""}`}
                aria-label="Your hand"
              >
                <h2>
                  Your hand · {game.hand.length} cards
                  {myTurn ? " · Your turn" : " · Opponent's turn"}
                </h2>
                <div className="go-fish-player-hand">
                  {sortedHand.map((card) => (
                    <button
                      className="game-card-button go-fish-player-card"
                      key={card.code}
                      type="button"
                      disabled={!myTurn}
                      onClick={() => askForRank(card.rank)}
                      aria-label={`Ask for ${formatRank(card.rank)}s`}
                      title={`Ask for ${formatRank(card.rank)}s`}
                    >
                      <img
                        className="game-card"
                        src={imageForCard(card.code)}
                        alt={`${formatRank(card.rank)} playing card`}
                      />
                    </button>
                  ))}
                  {game.hand.length === 0 && <span>No cards in your hand</span>}
                </div>
                <p className="game-chip go-fish-books">Your books: {game.books.length}</p>
              </section>
            )}

            {game.status === "finished" && (
              <section className="game-over-card">
                <h2>{game.winner === game.youId ? "You win!" : "Challenge complete"}</h2>
                <p>
                  You collected {game.books.length} books. {game.opponent?.username}{" "}
                  collected {game.opponent?.books ?? 0}.
                </p>
                <button
                  className="btn-primary go-fish-restart"
                  type="button"
                  onClick={startAnotherGame}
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

export default GoFishX
