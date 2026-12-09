// Fish tint choices: the same soft palette the mobile app uses, with names for
// screen readers. The tint is multiplied over the fish art, so lighter, softer
// colors keep each fish's markings readable.
export const FISH_TINTS = [
  ['#ffffff', 'Natural'],
  ['#ff8f80', 'Coral'], ['#ffad5c', 'Tangerine'], ['#ffdc5e', 'Sunbeam'],
  ['#8fe3ae', 'Seafoam'], ['#4fae7c', 'Kelp'], ['#45c4b4', 'Lagoon'],
  ['#6ccaf7', 'Sky'], ['#5c8df0', 'Deep blue'], ['#9a7cf2', 'Violet'],
  ['#cf8bee', 'Orchid'], ['#ff8cc0', 'Anemone'], ['#b08a68', 'Driftwood'],
  ['#aab5b7', 'Pebble'], ['#4a5a6c', 'Midnight'],
]
export const NATURAL = FISH_TINTS[0][0]

// colors saved with the old, harsher palette show as their nearest new swatch
const LEGACY_FISH_COLORS = {
  '#e60000': '#ff8f80', '#ff8c32': '#ffad5c', '#fff000': '#ffdc5e',
  '#00e84a': '#8fe3ae', '#00740f': '#4fae7c', '#009f89': '#45c4b4',
  '#00aaff': '#6ccaf7', '#063cff': '#5c8df0', '#7400ff': '#9a7cf2',
  '#d000ff': '#cf8bee', '#ff00a8': '#ff8cc0', '#451c00': '#b08a68',
  '#888888': '#aab5b7', '#111111': '#4a5a6c',
}

// the swatch for a saved color (an unknown color is kept as it is)
export const normalizeFishColor = (color) => {
  const key = typeof color === 'string' ? color.toLowerCase() : ''
  return LEGACY_FISH_COLORS[key] ?? (key || NATURAL)
}
export const fishTintName = (color) => FISH_TINTS.find(([c]) => c === color)?.[1] ?? 'Custom'
