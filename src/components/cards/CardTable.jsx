import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router-dom'
import { IoArrowBack, IoHelpCircleOutline, IoRefresh } from 'react-icons/io5'
import AmbientLight from '../AmbientLight.jsx'
import CoinIcon from '../CoinIcon.jsx'
import { environmentStyle } from '../../environmentImages.js'
import './CardTable.css'

// The frame every card game shares: header (back, title, rules, new game), a score
// strip, the live message line, the felt table, an action bar and the end-of-game
// dialog. Games only supply what goes on the table.
export function CardTable({ title, subtitle, scores = [], message, rules, onNewGame, actions, children, gameOver, className = '' }) {
  const navigate = useNavigate()
  const rulesRef = useRef(null)

  return (
    <div className={`card-game environment env-games ${className}`} style={environmentStyle('gamesBackground')}>
      <AmbientLight room="games" rays={false} />
      <div className="cg-frame">
        <header className="cg-header">
          <button type="button" className="cg-icon-button" onClick={() => navigate('/games')}>
            <IoArrowBack aria-hidden="true" /> <span>Games room</span>
          </button>
          <div className="cg-title">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <div className="cg-header-actions">
            {rules && (
              <button type="button" className="cg-icon-button" onClick={() => rulesRef.current?.showModal()} aria-haspopup="dialog">
                <IoHelpCircleOutline aria-hidden="true" /> <span>How to play</span>
              </button>
            )}
            {onNewGame && (
              <button type="button" className="cg-icon-button" onClick={onNewGame}>
                <IoRefresh aria-hidden="true" /> <span>New game</span>
              </button>
            )}
          </div>
        </header>

        {scores.length > 0 && (
          <ul className="cg-scores" aria-label="Score">
            {scores.map((score) => (
              <li key={score.label} className={`cg-score${score.highlight ? ' is-highlight' : ''}`}>
                <span>{score.label}</span>
                <strong>{score.value}</strong>
              </li>
            ))}
          </ul>
        )}

        {/* everything that happens is read out here */}
        <p className="cg-message" role="status" aria-live="polite">
          {message}
        </p>

        <section className="cg-table" aria-label={`${title} table`}>
          {children}
        </section>

        {actions && <div className="cg-actions">{actions}</div>}

        <p className="cg-footnote">Friendly rounds only. No wagers. Every finished round earns coins.</p>
      </div>

      {rules && (
        <dialog ref={rulesRef} className="dialog cg-rules" aria-labelledby="cg-rules-title">
          <h2 id="cg-rules-title">How to play {title}</h2>
          <div className="cg-rules-body">{rules}</div>
          <div className="dialog-actions">
            <button type="button" className="btn-primary" onClick={() => rulesRef.current?.close()} autoFocus>
              Got it
            </button>
          </div>
        </dialog>
      )}

      {gameOver && <GameOverDialog {...gameOver} />}
    </div>
  )
}

// end of round: result, coins earned, play again / back to the games room
export function GameOverDialog({ heading, detail, outcome, reward, rewardPending, onPlayAgain }) {
  const navigate = useNavigate()
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.open && dialog.close()
  }, [])

  return (
    <dialog ref={ref} className={`dialog cg-game-over is-${outcome}`} aria-labelledby="cg-game-over-title" onCancel={(event) => event.preventDefault()}>
      <h2 id="cg-game-over-title">{heading}</h2>
      {detail && <p>{detail}</p>}
      <p className="cg-reward" aria-live="polite">
        <CoinIcon size={22} />
        {rewardPending
          ? 'Counting your coins…'
          : reward
            ? reward.pointsEarned > 0
              ? `+${reward.pointsEarned} coins · ${reward.points} total`
              : `You've earned today's ${reward.dailyCap} game coins. Come back tomorrow!`
            : 'Your coins are on their way to your balance.'}
      </p>
      <div className="dialog-actions">
        <button type="button" className="btn-secondary" onClick={() => navigate('/games')}>
          Games room
        </button>
        <button type="button" className="btn-primary" onClick={onPlayAgain} autoFocus>
          Play again
        </button>
      </div>
    </dialog>
  )
}

// a labelled row of cards (a player's hand, the dealer's hand, ...)
export function Seat({ label, detail, avatar, active = false, children, className = '' }) {
  return (
    <section className={`cg-seat${active ? ' is-active' : ''} ${className}`} aria-label={label}>
      <header className="cg-seat-header">
        {avatar && <span className="cg-avatar">{avatar}</span>}
        <h2>{label}</h2>
        {detail && <span className="cg-seat-detail">{detail}</span>}
        {active && <span className="cg-turn-chip">Your turn</span>}
      </header>
      <div className="cg-hand">{children}</div>
    </section>
  )
}
