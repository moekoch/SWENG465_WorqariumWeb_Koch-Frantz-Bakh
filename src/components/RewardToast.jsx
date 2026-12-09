import { useEffect, useState } from 'react'
import { REWARD_EVENT } from '../gameResults.js'
import CoinIcon from './CoinIcon.jsx'
import './RewardToast.css'

const OUTCOME_TEXT = { win: 'You won', draw: 'A tie', loss: 'Good game' }
const GAME_NAMES = { 'go-fish': 'Go-Fish', blackjack: 'Blackjack', spades: 'Spades' }

// "+30 coins" pops up (and is read out) whenever a game pays out.
function RewardToast() {
  const [toast, setToast] = useState(null)

  useEffect(() => {
    let timeoutId
    const onReward = (event) => {
      const reward = event.detail
      clearTimeout(timeoutId)
      setToast({ ...reward, key: Date.now() })
      timeoutId = setTimeout(() => setToast(null), 4200)
    }
    window.addEventListener(REWARD_EVENT, onReward)
    return () => {
      window.removeEventListener(REWARD_EVENT, onReward)
      clearTimeout(timeoutId)
    }
  }, [])

  return (
    <div className="reward-toast-region" role="status" aria-live="polite">
      {toast && (
        <div key={toast.key} className="reward-toast">
          <CoinIcon size={28} />
          <div>
            <strong>
              {toast.pointsEarned > 0 ? `+${toast.pointsEarned} coins` : 'Daily coin limit reached'}
            </strong>
            <span>
              {OUTCOME_TEXT[toast.outcome] ?? 'Round over'}
              {GAME_NAMES[toast.game] ? ` · ${GAME_NAMES[toast.game]}` : ''}
              {Number.isFinite(toast.points) ? ` · ${toast.points} coins total` : ''}
            </span>
          </div>
        </div>
      )}
    </div>
  )
}

export default RewardToast
