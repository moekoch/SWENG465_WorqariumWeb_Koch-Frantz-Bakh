import { api } from './api.js'

// tell the server how a game against a bot ended: outcome is "win", "loss" or "draw".
// (Matches between two people are recorded by the server itself.) Fails quietly if offline.
export function reportGameResult(game, outcome) {
  return api('/api/games/results', { method: 'POST', body: { game, outcome } }).catch(() => {})
}
