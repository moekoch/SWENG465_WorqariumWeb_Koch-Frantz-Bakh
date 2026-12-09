import { Link, useNavigate } from "react-router-dom"
import { IoArrowBack, IoArrowForward, IoPeopleOutline } from "react-icons/io5"
import AmbientLight from "../components/AmbientLight.jsx"
import CoinIcon from "../components/CoinIcon.jsx"
import { environmentStyle } from "../environmentImages.js"
import { GAME_REWARDS } from "../gameResults.js"
import "./Games.css"

// One station per game. `x` is where the station stands in gamesBackground.png
// (fraction of the width), so its buttons sit right under the artwork.
const STATIONS = [
  { id: "go-fish", name: "Go-Fish", blurb: "Find your pairs", x: 0.21, solo: "/go-fish", friends: "/go-fish/challenge" },
  { id: "blackjack", name: "Blackjack", blurb: "A friendly game of 21", x: 0.5, solo: "/blackjack", friends: "/blackjack/challenge" },
  { id: "spades", name: "Spades", blurb: "Team up. Take tricks.", x: 0.79, solo: "/spades", friends: "/spades/challenge" },
]

function Games() {
  const navigate = useNavigate()

  return (
    <div className="games-page">
      <section className="games-card" aria-labelledby="games-heading">
        <header className="games-header">
          <div>
            <h1 id="games-heading">Games room</h1>
            <p>You&rsquo;re inside. Pick a station and settle into a friendly round.</p>
          </div>
          <button type="button" className="games-outside" onClick={() => navigate("/map")}>
            <IoArrowBack aria-hidden="true" /> Outside
          </button>
        </header>

        <div className="games-room environment env-games" style={environmentStyle("gamesBackground")}>
          <AmbientLight room="games" />
          <ul className="games-stations">
            {STATIONS.map((station) => (
              <li key={station.id} className="games-station" style={{ "--station-x": station.x }}>
                <Link to={station.solo} className={`games-play is-${station.id}`}>
                  Play {station.name} <IoArrowForward aria-hidden="true" />
                </Link>
                <p className="games-blurb">{station.blurb}</p>
                <Link to={station.friends} className="games-friends">
                  <IoPeopleOutline aria-hidden="true" /> Play with friends
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <footer className="games-footer">
          <span>STEADY LIGHTS · NO FLASHING · NO WAGERS</span>
          <span className="games-rewards">
            <CoinIcon size={16} /> Every round earns coins: {GAME_REWARDS.win} for a win, {GAME_REWARDS.draw} for a tie,{" "}
            {GAME_REWARDS.loss} just for playing.
          </span>
        </footer>
      </section>
    </div>
  )
}

export default Games
