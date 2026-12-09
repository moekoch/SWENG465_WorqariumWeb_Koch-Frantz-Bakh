import { useEffect, useReducer } from 'react'
import { IoPause, IoPlay, IoRefresh } from 'react-icons/io5'
import AmbientLight from '../components/AmbientLight.jsx'
import { environmentStyle } from '../environmentImages.js'
import { useSession } from '../sessionContext.js'
import { loadSettings } from '../settings.js'
import SwimmingFish from '../components/SwimmingFish.jsx'
import './Library.css'

// focus length comes from Settings (25 by default), then 5 minutes drift, repeating
const DRIFT_MINUTES = 5
const buildPhases = (focusMinutes) => ({
  focus: { label: 'Focus', seconds: focusMinutes * 60, next: 'drift' },
  drift: { label: 'Drift', seconds: DRIFT_MINUTES * 60, next: 'focus' },
})

const buildInitialTimer = (focusMinutes) => ({
  phase: 'focus',
  remaining: focusMinutes * 60,
  running: false,
  focusMinutes,
})

function timerReducer(state, action) {
  const phases = buildPhases(state.focusMinutes)
  switch (action) {
    case 'toggle':
      return { ...state, running: !state.running }
    case 'reset':
      return buildInitialTimer(state.focusMinutes)
    case 'tick': {
      if (state.remaining > 1) return { ...state, remaining: state.remaining - 1 }
      // phase finished: roll into the next one
      const nextPhase = phases[state.phase].next
      return { ...state, phase: nextPhase, remaining: phases[nextPhase].seconds, running: true }
    }
    default:
      return state
  }
}

const formatClock = (totalSeconds) => {
  const minutes = String(Math.floor(totalSeconds / 60)).padStart(2, '0')
  const seconds = String(totalSeconds % 60).padStart(2, '0')
  return `${minutes}:${seconds}`
}

// quiet co-working room with a shared-style focus timer
function Library() {
  const { self, players, chatBubbles, move } = useSession()
  const everyone = self ? [self, ...Object.values(players)] : Object.values(players)

  // click room to swim
  const handleRoomClick = (event) => {
    if (!self) return
    const rect = event.currentTarget.getBoundingClientRect()
    move(
      Math.min(0.96, Math.max(0.04, (event.clientX - rect.left) / rect.width)),
      Math.min(0.95, Math.max(0.3, (event.clientY - rect.top) / rect.height)),
    )
  }

  const [timer, dispatch] = useReducer(timerReducer, loadSettings().focusMinutes, buildInitialTimer)

  // count down once a second while running
  useEffect(() => {
    if (!timer.running) return undefined
    const intervalId = setInterval(() => dispatch('tick'), 1000)
    return () => clearInterval(intervalId)
  }, [timer.running])

  const phase = buildPhases(timer.focusMinutes)[timer.phase]

  return (
    <div className="library-page">
      {/* the room fills the page (like the Map), with the focus timer along its top */}
      <section className="library-stage" aria-labelledby="library-heading">
        <h1 id="library-heading" className="visually-hidden">The Kelp Library</h1>
        {/* said once when the timer starts, pauses or rolls into the next phase (not every second) */}
        <p className="visually-hidden" role="status" aria-live="polite">
          {timer.running ? `${phase.label} time, ${Math.round(phase.seconds / 60)} minutes.` : ''}
        </p>

        <div className="library-room environment env-library" style={environmentStyle('libraryBackground')} onClick={handleRoomClick}>
          <AmbientLight room="library" />

          {/* load user's fish */}
          {everyone.map((player) => (
            <SwimmingFish
              key={player.id}
              player={player}
              isSelf={player.id === self?.id}
              tint={player.avatarColor}
              chatText={chatBubbles[player.id]?.text}
            />
          ))}
        </div>

        {/* focus timer: one compact bar, so the bookcases and reading floor stay in view */}
        <div className="focus-panel">
          <div className="focus-clock" role="timer" aria-label={`${phase.label} together, ${Math.ceil(timer.remaining / 60)} minutes left`}>
            <span className="focus-clock-label">{phase.label.toUpperCase()} TOGETHER</span>
            <span className="focus-clock-time">{formatClock(timer.remaining)}</span>
          </div>
          <p className="focus-text">
            <strong>Find your flow.</strong>
            <span>{everyone.length} fish here · {timer.focusMinutes} min focus, {DRIFT_MINUTES} min drift · Chat stays quiet</span>
          </p>
          <button type="button" className="focus-button focus-button-primary" onClick={() => dispatch('toggle')}>
            {timer.running ? <IoPause aria-hidden="true" /> : <IoPlay aria-hidden="true" />}
            {timer.running ? 'Pause' : 'Join focus'}
          </button>
          <button type="button" className="focus-button focus-button-icon" onClick={() => dispatch('reset')} aria-label="Reset the focus timer" title="Reset">
            <IoRefresh aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  )
}

export default Library
