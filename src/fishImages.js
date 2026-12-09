// maps an avatar's imageKey to the fish art bundled in the app.
// Every fish is drawn facing RIGHT (SwimmingFish flips it when it swims left).
// Art sources live in /art-src (fish.py), so new species stay in the same style.
import blueTang from './assets/fish/blueTang.png'
import linedButterflyfish from './assets/fish/linedButterflyfish.png'
import moorishIdol from './assets/fish/moorishIdol.png'
import orangeClownfish from './assets/fish/orangeClownfish.png'
import schoolingBannerfish from './assets/fish/schoolingBannerfish.png'
import shark from './assets/fish/shark.png'
import threadfinButterflyfish from './assets/fish/threadfinButterflyfish.png'

export const FISH_IMAGES = {
  blueTang,
  orangeClownfish,
  moorishIdol,
  schoolingBannerfish,
  linedButterflyfish,
  threadfinButterflyfish,
  // pufferfish and bettaFish have names below but no art in assets/fish yet;
  // until it is added they fall back to the default fish (see getFishImage)
}

// friendly names for screen readers and labels (the server sends names too)
export const FISH_NAMES = {
  blueTang: 'Blue tang',
  orangeClownfish: 'Clownfish',
  moorishIdol: 'Moorish idol',
  schoolingBannerfish: 'Bannerfish',
  linedButterflyfish: 'Lined butterflyfish',
  threadfinButterflyfish: 'Threadfin butterflyfish',
  pufferfish: 'Pufferfish',
  bettaFish: 'Betta',
}

// the card-game dealer
export const SHARK_IMAGE = shark

// shown if server sends key this app doesn't have image for
export const DEFAULT_FISH_KEY = 'blueTang'

export const getFishImage = (key) => FISH_IMAGES[key] ?? FISH_IMAGES[DEFAULT_FISH_KEY]
export const getFishName = (key) => FISH_NAMES[key] ?? 'Fish'
