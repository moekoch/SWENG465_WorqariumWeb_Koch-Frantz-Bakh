import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import { connectSocket } from "../socket.js"
import { environmentStyle } from "../environmentImages.js"
import { getFishImage } from "../fishImages.js"
import { legalCards } from "../spadesRules.js"
import { useSession } from "../sessionContext.js"
import "./GameRoom.css"
import "./Spades.css"

const cardImages = import.meta.glob("../assets/cards/*.png", {
  eager: true,
  import: "default",
  query: "?url",
})

const CARD_BACK = cardImages["../assets/cards/gray_back.png"]
const SUIT_NAMES = { C: "Clubs", D: "Diamonds", H: "Hearts", S: "Spades" }
const SUIT_SYMBOLS = { C: "♣", D: "♦", H: "♥", S: "♠" }
const SUIT_CODES = {
  C: "C",
  Clubs: "C",
  D: "D",
  Diamonds: "D",
  H: "H",
  Hearts: "H",
  S: "S",
  Spades: "S",
}
const DIFFICULTIES = [
  { key: "easy", label: "Easy" },
  { key: "medium", label: "Medium" },
  { key: "hard", label: "Hard" },
]
const SEAT_POSITIONS = ["bottom", "left", "top", "right"]
const FALLBACK_FISH = ["orangeClownfish", "schoolingBannerfish", "moorishIdol", "blueTang"]

function cardCode(card) {
  if (typeof card.code === "string") return card.code
  const suit = SUIT_CODES[card.suit] ?? card.suit ?? ""
  return `${card.rank ?? ""}${suit}`
}

function cardIdentity(card) {
  return card.id ?? card.code ?? cardCode(card)
}

function imageForCard(card) {
  return cardImages[`../assets/cards/${cardCode(card)}.png`] ?? CARD_BACK
}

function getMessage(error, fallback) {
  if (typeof error === "string") return error
  return error?.message || fallback
}

function SpadesPlayerName({ name, avatarKey }) {
  return (
    <span className="spades-player-name">
      <img src={getFishImage(avatarKey)} alt="" aria-hidden="true" />
      <span>{name}</span>
    </span>
  )
}

function SpadesX() {
  const navigate = useNavigate()
  const { self } = useSession()
  const socketRef = useRef(null)
  const [connected, setConnected] = useState(false)
  const [queued, setQueued] = useState(false)
  const [availablePlayers, setAvailablePlayers] = useState([])
  const [selectedPlayerIds, setSelectedPlayerIds] = useState([])
  const [difficulty, setDifficulty] = useState("medium")
  const [connectionError, setConnectionError] = useState("")
  const [game, setGame] = useState(null)
  const [bidSelection, setBidSelection] = useState(3)
  const [selectedCardId, setSelectedCardId] = useState(null)

  const joinQueue = useCallback((socket = socketRef.current) => {
    if (!socket?.connected) {
      setConnectionError("Connect to the game server before joining a Spades lobby.")
      return
    }

    setConnectionError("")
    setQueued(true)
    setAvailablePlayers([])
    socket.timeout(8000).emit("spades:queue:join", (timeoutError, result) => {
      if (timeoutError) {
        setQueued(false)
        setConnectionError("Spades matchmaking did not respond. Check that the server supports Spades.")
        return
      }
      if (!result?.ok) {
        setQueued(false)
        setConnectionError(getMessage(result, "Could not join Spades matchmaking."))
      }
    })
  }, [])

  useEffect(() => {
    const socket = connectSocket()
    socketRef.current = socket

    const handleConnect = () => {
      setConnected(true)
      joinQueue(socket)
    }
    const handleDisconnect = () => {
      setConnected(false)
      setQueued(false)
      setAvailablePlayers([])
      setConnectionError("Connection lost. Rejoin the Spades lobby when you reconnect.")
    }
    const handleConnectError = (error) => {
      setConnected(false)
      setConnectionError(getMessage(error, "Could not connect to the Spades server."))
    }
    const handleLobby = (payload) => {
      const players = Array.isArray(payload)
        ? payload
        : Array.isArray(payload?.players)
          ? payload.players
          : []
      setQueued(true)
      setAvailablePlayers(players)
      setSelectedPlayerIds((selected) =>
        selected.filter((id) => players.some((player) => player.id === id)),
      )
      setConnectionError("")
    }
    const handleState = (nextGame) => {
      if (!nextGame || !Array.isArray(nextGame.players)) {
        setConnectionError("The server sent an invalid Spades game state.")
        return
      }
      setGame(nextGame)
      setBidSelection(nextGame.bidSelection ?? 3)
      setSelectedCardId(null)
      setQueued(false)
      setAvailablePlayers([])
      setConnectionError("")
    }
    const handleError = (error) => {
      setConnectionError(getMessage(error, "The Spades request failed."))
    }

    socket.on("connect", handleConnect)
    socket.on("disconnect", handleDisconnect)
    socket.on("connect_error", handleConnectError)
    socket.on("spades:lobby", handleLobby)
    socket.on("spades:state", handleState)
    socket.on("spades:error", handleError)
    if (socket.connected) handleConnect()

    return () => {
      socket.emit("spades:leave")
      socket.off("connect", handleConnect)
      socket.off("disconnect", handleDisconnect)
      socket.off("connect_error", handleConnectError)
      socket.off("spades:lobby", handleLobby)
      socket.off("spades:state", handleState)
      socket.off("spades:error", handleError)
      if (socketRef.current === socket) socketRef.current = null
    }
  }, [joinQueue])

  const selfSeat = game?.selfSeat ?? 0
  const ownTeam = game?.ownTeam ?? selfSeat % 2
  const playerHand = useMemo(
    () => game?.players?.[selfSeat]?.hand ?? [],
    [game?.players, selfSeat],
  )
  const playable = useMemo(() => {
    if (game?.phase !== "playing" || game.turn !== selfSeat || game.trick?.length >= 4) {
      return []
    }
    return legalCards(playerHand, game.trick ?? [], Boolean(game.spadesBroken))
  }, [game, playerHand, selfSeat])
  const playableIds = useMemo(
    () => new Set(playable.map((card) => String(cardIdentity(card)))),
    [playable],
  )
  const selectedCard = playerHand.find(
    (card) => String(cardIdentity(card)) === selectedCardId,
  )
  const matchFinished = game?.matchStatus === "finished" || Boolean(game?.gameOver)
  const gameOver = matchFinished || (game?.phase === "roundOver" && Boolean(game?.gameOver))
  const startMatch = () => {
    const socket = socketRef.current
    if (!socket?.connected) {
      setConnectionError("The Spades server connection is unavailable.")
      return
    }
    setConnectionError("")
    socket.timeout(8000).emit(
      "spades:match:start",
      { playerIds: selectedPlayerIds, difficulty },
      (timeoutError, result) => {
        if (timeoutError) {
          setConnectionError("The Spades server did not respond when starting the match.")
          return
        }
        if (!result?.ok) {
          setConnectionError(getMessage(result, "Could not start the Spades game."))
        }
      },
    )
  }

  const submitBid = () => {
    socketRef.current?.emit("spades:bid", { bid: bidSelection })
  }

  const playSelectedCard = () => {
    if (!selectedCard || !playableIds.has(String(cardIdentity(selectedCard)))) return
    socketRef.current?.emit("spades:play", {
      cardId: selectedCard.id ?? selectedCard.code ?? cardCode(selectedCard),
    })
    setSelectedCardId(null)
  }

  const turnLabel = game
    ? game.phase === "bidding"
      ? game.turn === selfSeat
        ? "Set your bid"
        : `${game.players[game.turn]?.username ?? "Another player"} is bidding`
      : game.phase === "playing"
        ? game.turn === selfSeat
          ? `Your turn · Trick ${(game.trickNumber ?? 0) + 1}`
          : `${game.players[game.turn]?.username ?? "Another player"} is playing`
        : game.phase === "roundOver"
          ? "Hand complete"
          : game.message ?? "Waiting for the next hand."
    : connected
      ? queued
        ? availablePlayers.length
          ? "Choose players to join your table."
          : "You’re in the lobby. Waiting for other players…"
        : "Choose available players or start with bots to fill the open seats."
      : "Connecting to the Spades server…"

  return (
    <div
      className="scene game-room environment env-games spades-scene"
      style={environmentStyle("gamesBackground")}
    >
      <button
        className="game-back"
        type="button"
        onClick={() => navigate("/games")}
      >
        ← Games room
      </button>

      <div className="game-table spades-table spadesx-table">
        <div className="spades-heading">
          <h1>Spades</h1>
        </div>
        <p className="game-message" aria-live="polite">
          {game?.message ?? turnLabel}
        </p>

        {connectionError && (
          <p className="game-error spadesx-error" role="alert">
            {connectionError}
          </p>
        )}

        {!game && (
          <section className="spadesx-lobby game-seat" aria-labelledby="spadesx-lobby-title">
            <h2 id="spadesx-lobby-title">Matchmaking</h2>
            <p>
              {queued
                ? availablePlayers.length
                  ? "Select at least one player, then bots will fill any remaining seats."
                  : "Searching for players. Select at least one player to start; bots will fill open seats."
                : "Choose a difficulty and select at least one player to start. Bots will fill any open seats."}
            </p>

            <fieldset className="spades-difficulties spadesx-difficulties">
              <legend>Bot difficulty</legend>
              {DIFFICULTIES.map((option) => (
                <label
                  className={`spades-difficulty spades-difficulty-${option.key} spadesx-difficulty${difficulty === option.key ? " is-selected" : ""}`}
                  key={option.key}
                >
                  <input
                    type="radio"
                    name="spades-difficulty"
                    value={option.key}
                    checked={difficulty === option.key}
                    onChange={() => setDifficulty(option.key)}
                  />
                  <strong>{option.label}</strong>
                </label>
              ))}
            </fieldset>

            {availablePlayers.length > 0 && (
              <div className="spadesx-players" aria-label="Available players">
                {availablePlayers.map((player) => {
                  const selected = selectedPlayerIds.includes(player.id)
                  const atCapacity = selectedPlayerIds.length >= 3 && !selected
                  return (
                    <button
                      className={`spadesx-player-choice${selected ? " is-selected" : ""}`}
                      key={player.id}
                      type="button"
                      disabled={atCapacity}
                      aria-pressed={selected}
                      onClick={() => setSelectedPlayerIds((current) =>
                        selected
                          ? current.filter((id) => id !== player.id)
                          : current.length < 3
                            ? [...current, player.id]
                            : current,
                      )}
                    >
                      <img src={getFishImage(player.avatarKey)} alt="" aria-hidden="true" />
                      <span>{player.username}</span>
                      <strong>{selected ? "✓" : "+"}</strong>
                    </button>
                  )
                })}
              </div>
            )}

            {selectedPlayerIds.length > 0 && (
              <p className="spadesx-bot-count">
                {selectedPlayerIds.length === 3
                  ? "No bots are needed; all seats are filled."
                  : `${3 - selectedPlayerIds.length} bot${selectedPlayerIds.length === 2 ? "" : "s"} will fill the remaining seat${selectedPlayerIds.length === 2 ? "" : "s"}.`}
              </p>
            )}
            <div className="spadesx-lobby-actions">
              <button
                className="btn-primary"
                type="button"
                disabled={!connected || selectedPlayerIds.length === 0}
                onClick={startMatch}
              >
                Start game · {1 + selectedPlayerIds.length}/4
              </button>
            </div>
          </section>
        )}

        {game && (
          <>
            <section className="spades-scoreboard" aria-label="Score">
              <div className="spades-score-team">
                <span>Your team</span>
                <strong>{game.scores?.[ownTeam] ?? 0}</strong>
                <small>{game.bags?.[ownTeam] ?? 0} bags</small>
              </div>
              <div className="spades-score-middle">
                <span>Hand {game.roundNumber ?? game.round ?? 1}</span>
                <small>First to 500</small>
              </div>
              <div className="spades-score-team">
                <span>Opponents</span>
                <strong>{game.scores?.[1 - ownTeam] ?? 0}</strong>
                <small>{game.bags?.[1 - ownTeam] ?? 0} bags</small>
              </div>
            </section>

            <section className="spades-board" aria-label="Spades table">
              {SEAT_POSITIONS.map((position, relativeSeat) => {
                const seat = (selfSeat + relativeSeat) % 4
                const player = game.players[seat]
                const name = relativeSeat === 0
                  ? "You"
                  : player?.username ?? player?.name ?? `Player ${seat + 1}`
                return (
                  <div className={`spades-seat spades-seat-${position}`} key={position}>
                    <strong className="spades-seat-name">
                      <SpadesPlayerName
                        name={name}
                        avatarKey={relativeSeat === 0
                          ? self?.avatarKey
                          : player?.avatarKey ?? FALLBACK_FISH[seat]}
                      />
                    </strong>
                    <span>
                      {player?.bid == null
                        ? relativeSeat === 0 ? "Your bid" : "Waiting to bid"
                        : `Bid ${player.bid} · ${player.tricks ?? 0} tricks`}
                    </span>
                    {relativeSeat !== 0 && (
                      <span className="spades-card-count">{player?.handCount ?? player?.hand?.length ?? 0} cards</span>
                    )}
                  </div>
                )
              })}

              <div className="spades-trick" aria-label="Current trick">
                {SEAT_POSITIONS.map((position, relativeSeat) => {
                  const seat = (selfSeat + relativeSeat) % 4
                  const play = (game.trick ?? []).find((entry) => (entry.playerIndex ?? entry.player) === seat)
                  const card = play?.card
                  return (
                    <div className={`spades-trick-slot spades-trick-slot-${relativeSeat}`} key={position}>
                      {card ? (
                        <>
                          <img
                            src={imageForCard(card)}
                            alt={`${card.rank ?? ""} of ${SUIT_NAMES[SUIT_CODES[card.suit] ?? card.suit] ?? "cards"}`}
                          />
                          <small>{game.players[seat]?.username ?? (relativeSeat === 0 ? "You" : `Player ${seat + 1}`)}</small>
                        </>
                      ) : (
                        <span>{relativeSeat === 0 ? "You" : game.players[seat]?.username ?? `Player ${seat + 1}`}</span>
                      )}
                    </div>
                  )
                })}
              </div>
            </section>

            {game.phase === "dealing" && (
              <section className="spades-action-panel spadesx-action" aria-label="Deal the cards">
                {game.dealer === selfSeat ? (
                  <button
                    className="btn-primary"
                    type="button"
                    onClick={() => socketRef.current?.emit("spades:deal")}
                  >
                    Deal
                  </button>
                ) : (
                  <span className="spades-action-label">
                    {game.players[game.dealer]?.username ?? "The dealer"} is dealing
                  </span>
                )}
              </section>
            )}

            {game.phase === "bidding" && game.turn === selfSeat && (
              <section className="spades-action-panel spadesx-action" aria-label="Place your bid">
                <span className="spades-action-label">How many tricks will you take?</span>
                <div className="spades-bid-controls">
                  <button
                    className="btn-secondary"
                    type="button"
                    aria-label="Lower bid"
                    disabled={bidSelection <= 0}
                    onClick={() => setBidSelection((current) => Math.max(0, current - 1))}
                  >
                    −
                  </button>
                  <strong className="spades-bid-value">{bidSelection}</strong>
                  <button
                    className="btn-secondary"
                    type="button"
                    aria-label="Raise bid"
                    disabled={bidSelection >= 13}
                    onClick={() => setBidSelection((current) => Math.min(13, current + 1))}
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

            {game.phase === "playing" && game.turn === selfSeat && (
              <section className="spades-action-panel spadesx-action" aria-label="Your turn">
                <span className="spades-action-label">{turnLabel}</span>
                <div className="spades-play-controls">
                  {selectedCard && (
                    <>
                      <button
                        className="btn-secondary"
                        type="button"
                        onClick={() => setSelectedCardId(null)}
                      >
                        Cancel
                      </button>
                      <button className="btn-primary" type="button" onClick={playSelectedCard}>
                        Play card
                      </button>
                    </>
                  )}
                  {game.trick?.length === 0 && !game.spadesBroken && (
                    <small>Spades have not been broken.</small>
                  )}
                </div>
              </section>
            )}

            <section className="spades-hand-section" aria-label="Your hand">
              <h2>Your hand</h2>
              <div className="spades-hand">
                {playerHand.map((card) => {
                  const identity = String(cardIdentity(card))
                  const canPlay = playableIds.has(identity)
                  return (
                    <button
                      className={`spades-hand-card${canPlay ? " is-playable" : ""}${selectedCardId === identity ? " is-selected" : ""}`}
                      key={identity}
                      type="button"
                      disabled={!canPlay}
                      onClick={() => setSelectedCardId((current) => current === identity ? null : identity)}
                      aria-label={`${canPlay ? "Select" : "Cannot play"} ${card.rank} of ${SUIT_NAMES[SUIT_CODES[card.suit] ?? card.suit] ?? "cards"}`}
                      aria-pressed={selectedCardId === identity}
                      title={`${card.rank ?? ""}${SUIT_SYMBOLS[SUIT_CODES[card.suit] ?? card.suit] ?? ""}`}
                    >
                      <img src={imageForCard(card)} alt="" />
                    </button>
                  )
                })}
              </div>
            </section>

            {(game.phase === "roundOver" || matchFinished) && (
              <section className="spades-round-result" aria-live="polite">
                <h2>{gameOver ? "Game over" : "Hand complete"}</h2>
                <p>{game.roundSummary ?? game.message}</p>
                {matchFinished ? (
                  <button className="btn-primary" type="button" onClick={() => socketRef.current?.emit("spades:rematch")}>
                    Rematch
                  </button>
                ) : (
                  <button className="btn-primary" type="button" onClick={() => socketRef.current?.emit("spades:next-hand")}>
                    Deal next hand
                  </button>
                )}
              </section>
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default SpadesX
