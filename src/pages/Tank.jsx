import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { IoArrowForward, IoLockClosedOutline } from 'react-icons/io5'
import { api } from '../api.js'
import AmbientLight from '../components/AmbientLight.jsx'
import CoinIcon from '../components/CoinIcon.jsx'
import SwimmingFish from '../components/SwimmingFish.jsx'
import { environmentStyle } from '../environmentImages.js'
import { DEFAULT_FISH_KEY, FISH_IMAGES, getFishImage, getFishName } from '../fishImages.js'
import { WALLET_EVENT } from '../gameResults.js'
import { getItemImage, getItemScale } from '../itemImages.js'
import { useSession } from '../sessionContext.js'
import { useShell } from '../shellContext.js'
import './Tank.css'

// fish tint choices (same palette the old avatar editor had), with names for screen readers
const AVATAR_COLORS = [
  ['#ffffff', 'Natural'], ['#e60000', 'Red'], ['#ff8c32', 'Orange'], ['#fff000', 'Yellow'],
  ['#00e84a', 'Green'], ['#00740f', 'Forest'], ['#009f89', 'Teal'], ['#00aaff', 'Sky blue'], ['#063cff', 'Blue'],
  ['#7400ff', 'Violet'], ['#d000ff', 'Purple'], ['#ff00a8', 'Pink'], ['#451c00', 'Brown'],
  ['#888888', 'Grey'], ['#111111', 'Black'],
]

// browser storage keys (the first two are what the old Avatar page used)
const FISH_KEY_STORAGE = 'selectedAvatar'
const FISH_COLOR_STORAGE = 'selectedAvatarColor'
const LAYOUT_STORAGE = 'tankLayout'

// decor stands on the floor: y is where its base touches the ground
const FLOOR = { minX: 0.05, maxX: 0.95, minY: 0.56, maxY: 0.97 }
// where new pieces land, so they don't all pile on one spot
const DROP_SPOTS = [
  { x: 0.5, y: 0.8 }, { x: 0.22, y: 0.74 }, { x: 0.78, y: 0.74 }, { x: 0.36, y: 0.9 },
  { x: 0.64, y: 0.9 }, { x: 0.12, y: 0.9 }, { x: 0.88, y: 0.9 }, { x: 0.5, y: 0.66 },
]
const NUDGE = 0.02

function readSavedLayout() {
  try {
    return JSON.parse(localStorage.getItem(LAYOUT_STORAGE)) ?? {}
  } catch {
    return {}
  }
}
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const onFloor = ({ x, y }) => ({ x: clamp(x, FLOOR.minX, FLOOR.maxX), y: clamp(y, FLOOR.minY, FLOOR.maxY) })

// Your own place, like the Club Penguin igloo: swim around, decorate with
// things you own, change your fish, and invite friends over.
function Tank() {
  const { self, chatBubbles } = useSession()
  const { setFriendsOpen } = useShell()

  // the fish picked in the editor (null = whatever the user is wearing)
  const [pickedFishKey, setPickedFishKey] = useState(null)
  const [fishColor, setFishColor] = useState(() => localStorage.getItem(FISH_COLOR_STORAGE) ?? AVATAR_COLORS[0][0])
  const savedFishKey = localStorage.getItem(FISH_KEY_STORAGE)
  const wornFishKey = self?.avatarKey in FISH_IMAGES ? self.avatarKey : savedFishKey in FISH_IMAGES ? savedFishKey : DEFAULT_FISH_KEY
  const fishKey = pickedFishKey ?? wornFishKey

  const [fishPosition, setFishPosition] = useState({ x: 0.5, y: 0.7 })
  const [isDecorating, setIsDecorating] = useState(false)
  const [isEditingFish, setIsEditingFish] = useState(false)

  // shop data: owned decor, which fish are owned, coins
  const [ownedItems, setOwnedItems] = useState([])
  const [avatars, setAvatars] = useState([])
  const [ownedAvatarIds, setOwnedAvatarIds] = useState([])
  const [points, setPoints] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [fishError, setFishError] = useState('')
  const [layout, setLayout] = useState(readSavedLayout)
  const [announcement, setAnnouncement] = useState('')

  const [draggingItemId, setDraggingItemId] = useState(null)
  const [selectedItemId, setSelectedItemId] = useState(null)
  const roomRef = useRef(null)

  useEffect(() => {
    let cancelled = false
    Promise.all([api('/api/items'), api('/api/users/me'), api('/api/avatars')])
      .then(([allItems, me, fish]) => {
        if (cancelled) return
        const ownedIds = me.ownedItemIds ?? []
        setOwnedItems(allItems.filter((item) => item.price === 0 || ownedIds.includes(item._id)))
        setAvatars(fish)
        setOwnedAvatarIds(me.ownedAvatarIds ?? [])
        setPoints(me.points)
      })
      .catch(() => {
        if (!cancelled) setLoadError('Could not load your decor.')
      })
    return () => {
      cancelled = true
    }
  }, [])

  // coins change when a game pays out
  useEffect(() => {
    const onWallet = (event) => setPoints(event.detail.points)
    window.addEventListener(WALLET_EVENT, onWallet)
    return () => window.removeEventListener(WALLET_EVENT, onWallet)
  }, [])

  // pull the saved tank from the server (it may have been set up on another device)
  const serverLoadedRef = useRef(false)
  useEffect(() => {
    let cancelled = false
    api('/api/users/me/tank')
      .then((saved) => {
        if (cancelled) return
        if (saved.fishColor && saved.fishColor !== '#ffffff') setFishColor(saved.fishColor)
        if (Object.keys(saved.layout ?? {}).length > 0) setLayout(saved.layout)
      })
      .catch(() => {})
      .finally(() => {
        serverLoadedRef.current = true
      })
    return () => {
      cancelled = true
    }
  }, [])

  // remember decor positions here, and on the server a moment after the last change
  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_STORAGE, JSON.stringify(layout))
    } catch {
      // storage blocked: the server copy still works
    }
    if (!serverLoadedRef.current || ownedItems.length === 0) return undefined
    const ownedIds = new Set(ownedItems.map((item) => item._id))
    const layoutForServer = Object.fromEntries(Object.entries(layout).filter(([itemId]) => ownedIds.has(itemId)))
    const timeoutId = setTimeout(() => {
      api('/api/users/me/tank', { method: 'PATCH', body: { layout: layoutForServer } }).catch(() => {})
    }, 600)
    return () => clearTimeout(timeoutId)
  }, [layout, ownedItems])

  const itemName = (itemId) => ownedItems.find((item) => item._id === itemId)?.name ?? 'Decor'

  const handleRoomClick = (event) => {
    if (isDecorating) {
      setSelectedItemId(null)
      return
    }
    const rect = event.currentTarget.getBoundingClientRect()
    setFishPosition({
      x: clamp((event.clientX - rect.left) / rect.width, 0.06, 0.94),
      y: clamp((event.clientY - rect.top) / rect.height, 0.3, 0.92),
    })
  }

  // put a piece in the room (on a free spot), or take it back to the inventory
  const togglePlaced = (itemId) => {
    const placing = !layout[itemId]
    setLayout((prev) => {
      const next = { ...prev }
      if (next[itemId]) {
        delete next[itemId]
        return next
      }
      const taken = Object.values(prev)
      const spot = DROP_SPOTS.find((s) => !taken.some((t) => Math.hypot(t.x - s.x, t.y - s.y) < 0.08)) ?? DROP_SPOTS[0]
      next[itemId] = spot
      return next
    })
    if (placing) {
      setIsDecorating(true)
      setSelectedItemId(itemId)
    } else if (selectedItemId === itemId) {
      setSelectedItemId(null)
    }
    setAnnouncement(placing ? `${itemName(itemId)} placed in your tank. Use the arrow keys to move it.` : `${itemName(itemId)} put away.`)
  }

  // drag decor with mouse, pen or touch
  const handleDecorPointerDown = (event, itemId) => {
    if (!isDecorating) return
    event.preventDefault()
    event.stopPropagation()
    event.currentTarget.setPointerCapture(event.pointerId)
    setDraggingItemId(itemId)
    setSelectedItemId(itemId)
  }
  const handleDecorPointerMove = (event, itemId) => {
    if (draggingItemId !== itemId) return
    const rect = roomRef.current.getBoundingClientRect()
    setLayout((prev) => ({
      ...prev,
      [itemId]: onFloor({ x: (event.clientX - rect.left) / rect.width, y: (event.clientY - rect.top) / rect.height }),
    }))
  }
  const handleDecorPointerUp = () => setDraggingItemId(null)

  // ...or with the keyboard: arrows move, Delete puts it away
  const handleDecorKeyDown = (event, itemId) => {
    const moves = { ArrowLeft: [-NUDGE, 0], ArrowRight: [NUDGE, 0], ArrowUp: [0, -NUDGE], ArrowDown: [0, NUDGE] }
    if (moves[event.key]) {
      event.preventDefault()
      const [dx, dy] = moves[event.key].map((value) => value * (event.shiftKey ? 3 : 1))
      setLayout((prev) => ({ ...prev, [itemId]: onFloor({ x: prev[itemId].x + dx, y: prev[itemId].y + dy }) }))
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault()
      togglePlaced(itemId)
    }
  }

  // save fish choice (only fish the user owns can be worn)
  const ownsFish = (key) => {
    const avatar = avatars.find((entry) => entry.imageKey === key)
    return !avatar || avatar.price === 0 || ownedAvatarIds.includes(avatar._id)
  }
  const saveFish = async () => {
    setFishError('')
    try {
      const match = avatars.find((avatar) => avatar.imageKey === fishKey)
      if (match) await api('/api/users/me/avatar', { method: 'PATCH', body: { avatarId: match._id } })
    } catch (error) {
      setFishError(error.message)
      return
    }
    try {
      localStorage.setItem(FISH_KEY_STORAGE, fishKey)
      localStorage.setItem(FISH_COLOR_STORAGE, fishColor)
    } catch {
      // storage blocked
    }
    api('/api/users/me/tank', { method: 'PATCH', body: { fishKey, fishColor } }).catch(() => {})
    setIsEditingFish(false)
    setAnnouncement(`Saved. You're a ${getFishName(fishKey)} now.`)
  }

  const placedItems = ownedItems.filter((item) => layout[item._id])
  const fishChoices = Object.keys(FISH_IMAGES)

  return (
    <div className="tank-page">
      <section className="tank-room-card" aria-labelledby="tank-heading">
        <p className="visually-hidden" role="status" aria-live="polite">{announcement}</p>
        <header className="tank-room-header">
          <h1 id="tank-heading">Your Tank</h1>
          <p>A corner of the aquarium that feels like you.</p>
        </header>

        <div
          ref={roomRef}
          className={`tank-room environment env-tank${isDecorating ? ' is-decorating' : ''}`}
          style={environmentStyle('tankBackground')}
          onClick={handleRoomClick}
          role="group"
          aria-label={isDecorating ? 'Your tank, decorating. Select a piece, then use the arrow keys to move it.' : 'Your tank'}
        >
          <AmbientLight room="tank" />

          {placedItems.map((item) => {
            const position = layout[item._id]
            const common = {
              className: `tank-decor${draggingItemId === item._id ? ' is-dragging' : ''}${selectedItemId === item._id ? ' is-selected' : ''}`,
              style: {
                left: `${position.x * 100}%`,
                top: `${position.y * 100}%`,
                zIndex: Math.round(position.y * 100),
                '--decor-scale': getItemScale(item.imageKey),
              },
            }
            return isDecorating ? (
              <button
                key={item._id}
                type="button"
                {...common}
                aria-label={`${item.name}. Arrow keys move it, Shift moves further, Delete puts it away.`}
                onClick={(event) => {
                  event.stopPropagation()
                  setSelectedItemId(item._id)
                }}
                onFocus={() => setSelectedItemId(item._id)}
                onKeyDown={(event) => handleDecorKeyDown(event, item._id)}
                onPointerDown={(event) => handleDecorPointerDown(event, item._id)}
                onPointerMove={(event) => handleDecorPointerMove(event, item._id)}
                onPointerUp={handleDecorPointerUp}
                onPointerCancel={handleDecorPointerUp}
              >
                <img src={getItemImage(item.imageKey)} alt="" draggable="false" />
              </button>
            ) : (
              <img key={item._id} {...common} src={getItemImage(item.imageKey)} alt={item.name} draggable="false" />
            )
          })}

          <SwimmingFish
            player={{ id: 'tank-self', username: self?.username ?? 'You', avatarKey: fishKey, x: fishPosition.x, y: fishPosition.y }}
            isSelf
            tint={fishColor}
            chatText={self ? chatBubbles[self.id]?.text : undefined}
          />
        </div>

        <footer className="tank-room-footer">
          <span>{self ? `${self.username.toUpperCase()}'S TANK` : 'YOUR TANK'} · FRIENDS ONLY</span>
          {isDecorating && <span className="tank-hint">Drag pieces to move them, or select one and use the arrow keys.</span>}
        </footer>
      </section>

      <aside className="tank-side">
        <section className="tank-card">
          <h2>Make it yours</h2>
          <p className="tank-card-text">Plant a corner. Set the light. Invite a little company.</p>

          <button
            type="button"
            className="tank-button tank-button-primary"
            aria-pressed={isDecorating}
            onClick={() => {
              setIsDecorating((on) => !on)
              setSelectedItemId(null)
            }}
          >
            {isDecorating ? 'Done decorating' : 'Edit your tank'} <IoArrowForward aria-hidden="true" />
          </button>
          <button type="button" className="tank-button" aria-expanded={isEditingFish} onClick={() => setIsEditingFish((open) => !open)}>
            Customize your fish <IoArrowForward aria-hidden="true" />
          </button>
          <button type="button" className="tank-button" onClick={() => setFriendsOpen(true)}>
            Invite friends <IoArrowForward aria-hidden="true" />
          </button>

          {isEditingFish && (
            <div className="fish-editor">
              <h3 id="fish-editor-fish">Fish</h3>
              <div className="fish-editor-fish" role="radiogroup" aria-labelledby="fish-editor-fish">
                {fishChoices.map((key) => {
                  const owned = ownsFish(key)
                  return (
                    <button
                      key={key}
                      type="button"
                      role="radio"
                      className={`fish-choice${owned ? '' : ' is-locked'}`}
                      aria-checked={fishKey === key}
                      aria-label={owned ? getFishName(key) : `${getFishName(key)} (in the store)`}
                      onClick={() => (owned ? setPickedFishKey(key) : setFishError(`Find the ${getFishName(key)} in the store first.`))}
                    >
                      <img src={getFishImage(key)} alt="" />
                      {!owned && <IoLockClosedOutline className="fish-lock" aria-hidden="true" />}
                    </button>
                  )
                })}
              </div>
              <h3 id="fish-editor-color">Color</h3>
              <div className="fish-editor-colors" role="radiogroup" aria-labelledby="fish-editor-color">
                {AVATAR_COLORS.map(([color, name]) => (
                  <button
                    key={color}
                    type="button"
                    role="radio"
                    className="color-choice"
                    style={{ '--tile-color': color }}
                    aria-checked={fishColor === color}
                    aria-label={name}
                    title={name}
                    onClick={() => setFishColor(color)}
                  />
                ))}
              </div>
              {fishError && <p className="tank-error" role="alert">{fishError} {fishError.includes('store') && <Link to="/shop">Visit the store</Link>}</p>}
              <button type="button" className="tank-button tank-button-primary" onClick={saveFish}>
                Save fish
              </button>
            </div>
          )}
        </section>

        <section className="tank-card" aria-labelledby="decor-heading">
          <h3 id="decor-heading">Your space</h3>
          {loadError && <p className="tank-card-text">{loadError}</p>}
          {!loadError && ownedItems.length === 0 && (
            <p className="tank-card-text">
              Nothing to place yet. <Link to="/shop">Find something in the store</Link>.
            </p>
          )}
          <ul className="decor-list">
            {ownedItems.map((item) => (
              <li key={item._id} className={`decor-row${layout[item._id] ? ' is-placed' : ''}`}>
                <img src={getItemImage(item.imageKey)} alt="" />
                <span>{item.name}</span>
                <button type="button" className="decor-toggle" onClick={() => togglePlaced(item._id)} aria-label={`${layout[item._id] ? 'Put away' : 'Place'} ${item.name}`}>
                  {layout[item._id] ? 'Put away' : 'Place'}
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="tank-card tank-store-card">
          <div>
            <h3>Your fish, your style.</h3>
            <p className="tank-card-text">Accessories, colorations &amp; fish types.</p>
            <p className="tank-coins">
              <CoinIcon size={18} /> {points === null ? '…' : `${points} coins`}
            </p>
          </div>
          <Link to="/shop" className="tank-button tank-button-primary tank-store-link">
            Visit shop →
          </Link>
        </section>
      </aside>
    </div>
  )
}

export default Tank
