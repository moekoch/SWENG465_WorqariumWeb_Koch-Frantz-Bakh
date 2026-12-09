import { api } from './api.js'

// Coins a finished game pays. The server decides the real amount (and caps it per
// day); these numbers are only for telling people what to expect.
export const GAME_REWARDS = { win: 30, draw: 15, loss: 5 }
export const DAILY_GAME_REWARD_CAP = 600

// Anything that changes the coin balance announces it on window so the header,
// the shop and the reward toast can update without reloading.
export const REWARD_EVENT = 'worqarium:reward'
export const WALLET_EVENT = 'worqarium:wallet'

export function announceReward(reward) {
  window.dispatchEvent(new CustomEvent(REWARD_EVENT, { detail: reward }))
  if (Number.isFinite(reward?.points)) announceBalance(reward.points)
}

export function announceBalance(points) {
  window.dispatchEvent(new CustomEvent(WALLET_EVENT, { detail: { points } }))
}

// Tell the server how a game against a bot ended: outcome is "win", "loss" or "draw".
// (Matches between two people are recorded by the server itself, which then sends
// `wallet:reward` over the live connection.) Resolves to the reward, or null.
export async function reportGameResult(game, outcome) {
  try {
    const saved = await api('/api/games/results', { method: 'POST', body: { game, outcome } })
    if (saved?.reward) {
      announceReward({ game, outcome, ...saved.reward })
      return saved.reward
    }
    // an older server records the game but doesn't pay: refresh the balance anyway
    const me = await api('/api/users/me')
    if (Number.isFinite(me?.points)) announceBalance(me.points)
    return null
  } catch {
    return null // offline, or results coming in too fast
  }
}
