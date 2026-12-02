export function legalCards(hand, trick, spadesBroken) {
  if (trick.length === 0) {
    const nonSpades = hand.filter((card) => card.suit !== "S")
    return spadesBroken || nonSpades.length === 0 ? hand : nonSpades
  }

  const leadSuit = trick[0].card.suit
  const followingSuit = hand.filter((card) => card.suit === leadSuit)
  return followingSuit.length > 0 ? followingSuit : hand
}
