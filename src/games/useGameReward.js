import { useEffect, useState } from 'react'
import { reportGameResult } from '../gameResults.js'

// Report a finished game against a bot once, and hand back the coins it paid.
// `round` changes every new deal, so each round is reported exactly once.
export function useGameReward(game, round, outcome) {
  const [state, setState] = useState({ round: null, reward: null, pending: false })

  useEffect(() => {
    if (!outcome) return undefined
    let cancelled = false
    setState({ round, reward: null, pending: true }) // eslint-disable-line react-hooks/set-state-in-effect
    reportGameResult(game, outcome).then((reward) => {
      if (!cancelled) setState({ round, reward, pending: false })
    })
    return () => {
      cancelled = true
    }
  }, [game, round, outcome])

  // results from an earlier round don't count for this one
  return state.round === round ? state : { reward: null, pending: Boolean(outcome) }
}
