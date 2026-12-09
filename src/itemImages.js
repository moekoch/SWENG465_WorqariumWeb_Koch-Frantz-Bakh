// maps an item's imageKey to the decor art bundled in the app.
// Each piece stands on the bottom edge of its image, so it is placed in a tank by
// its base (see Tank.jsx). Art sources live in /art-src (items.py).
import bookStack from './assets/items/bookStack.png'
import bubbleLamp from './assets/items/bubbleLamp.png'
import coralGarden from './assets/items/coralGarden.png'
import headphones from './assets/items/headphones.png'
import kelpCluster from './assets/items/kelpCluster.png'
import pearlClam from './assets/items/pearlClam.png'
import reefRug from './assets/items/reefRug.png'
import sandCastle from './assets/items/sandCastle.png'
import seagrassPlanter from './assets/items/seagrassPlanter.png'
import shellChair from './assets/items/shellChair.png'
import stoneArch from './assets/items/stoneArch.png'
import treasureChest from './assets/items/treasureChest.png'

export const ITEM_IMAGES = {
  seagrassPlanter,
  coralGarden,
  stoneArch,
  bubbleLamp,
  shellChair,
  treasureChest,
  pearlClam,
  kelpCluster,
  reefRug,
  sandCastle,
  bookStack,
  headphones,
}

// short lines shown under each item in the store (the server sends names only)
export const ITEM_BLURBS = {
  seagrassPlanter: 'A little patch of green.',
  coralGarden: 'A soft splash of color.',
  stoneArch: 'A calm hideaway.',
  bubbleLamp: 'A gentle glow.',
  shellChair: 'Somewhere to settle in.',
  treasureChest: 'Every tank needs a secret.',
  pearlClam: 'A quiet little shine.',
  kelpCluster: 'Sways with the current.',
  reefRug: 'Soft underfin.',
  sandCastle: 'Built one grain at a time.',
  bookStack: 'For slow afternoons.',
  headphones: 'Try on a calmer current.',
}

// how big each piece looks in a tank, relative to the others
export const ITEM_SCALE = {
  stoneArch: 1.25,
  kelpCluster: 1.2,
  shellChair: 1.1,
  reefRug: 1.3,
  sandCastle: 1.05,
  treasureChest: 0.9,
  pearlClam: 0.8,
  bubbleLamp: 0.95,
  bookStack: 0.65,
  headphones: 0.6,
}

// shown if server sends key this app doesn't have image for
export const DEFAULT_ITEM_KEY = 'seagrassPlanter'

export const getItemImage = (key) => ITEM_IMAGES[key] ?? ITEM_IMAGES[DEFAULT_ITEM_KEY]
export const getItemBlurb = (key) => ITEM_BLURBS[key] ?? 'A little something for your tank.'
export const getItemScale = (key) => ITEM_SCALE[key] ?? 1
