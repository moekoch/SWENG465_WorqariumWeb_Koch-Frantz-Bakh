import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { IoBrush, IoCheckmark, IoClose, IoColorPalette, IoLockClosedOutline, IoPeopleOutline, IoStorefrontOutline } from 'react-icons/io5'
import { api } from '../api.js'
import AmbientLight from '../components/AmbientLight.jsx'
import CoinIcon from '../components/CoinIcon.jsx'
import SwimmingFish from '../components/SwimmingFish.jsx'
import { environmentStyle } from '../environmentImages.js'
import { FISH_TINTS, NATURAL, fishTintName, normalizeFishColor } from '../fishColors.js'
import { DEFAULT_FISH_KEY, FISH_IMAGES, getFishImage, getFishName } from '../fishImages.js'
import { WALLET_EVENT } from '../gameResults.js'
import { getItemImage, getItemScale } from '../itemImages.js'
import { useSession } from '../sessionContext.js'
import { useShell } from '../shellContext.js'
import './Tank.css'

// browser storage keys (the first two are what the old Avatar page used)
const FISH_KEY_STORAGE = 'selectedAvatar'
const FISH_COLOR_STORAGE = 'selectedAvatarColor'
const LAYOUT_STORAGE = 'tankLayout'

// decor stands on the floor of tankBackground.png (2000 x 900): y is where its base touches the ground
const FLOOR = { minX: 0.04, maxX: 0.96, minY: 0.68, maxY: 0.97 }
// where new pieces land, so they don't all pile on one spot
const DROP_SPOTS = [
  { x: 0.52, y: 0.86 }, { x: 0.64, y: 0.74 }, { x: 0.78, y: 0.82 }, { x: 0.42, y: 0.94 },
  { x: 0.68, y: 0.94 }, { x: 0.88, y: 0.92 }, { x: 0.5, y: 0.72 }, { x: 0.28, y: 0.94 },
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
  const [fishColor, setFishColor] = useState(() => normalizeFishColor(localStorage.getItem(FISH_COLOR_STORAGE)))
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
  const fishButtonRef = useRef(null)
  const fishEditorRef = useRef(null)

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
        if (saved.fishColor && saved.fishColor !== NATURAL) setFishColor(normalizeFishColor(saved.fishColor))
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
      y: clamp((event.clientY - rect.top) / rect.height, 0.28, 0.92),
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

  // the fish editor takes keyboard focus when it opens and hands it back to its button when it closes
  const editorWasOpenRef = useRef(false)
  useEffect(() => {
    if (isEditingFish) fishEditorRef.current?.focus()
    else if (editorWasOpenRef.current) fishButtonRef.current?.focus()
    editorWasOpenRef.current = isEditingFish
  }, [isEditingFish])

  // Escape closes the fish editor, then decorating
  useEffect(() => {
    if (!isEditingFish && !isDecorating) return undefined
    const onKey = (event) => {
      if (event.key !== 'Escape') return
      if (isEditingFish) setIsEditingFish(false)
      else setIsDecorating(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [isEditingFish, isDecorating])

  const placedItems = ownedItems.filter((item) => layout[item._id])
  const fishChoices = Object.keys(FISH_IMAGES)
  const toggleDecorating = () => {
    setIsDecorating((on) => !on)
    setIsEditingFish(false)
    setSelectedItemId(null)
  }
  const toggleFishEditor = () => {
    setIsEditingFish((open) => !open)
    setIsDecorating(false)
    setSelectedItemId(null)
  }

  return (
    <div className="tank-page">
      {/* the room fills the page (like the Map), with its controls on top of it */}
      <section className="tank-stage" aria-labelledby="tank-heading">
        <h1 id="tank-heading" className="visually-hidden">Your Tank</h1>
        <p className="visually-hidden" role="status" aria-live="polite">{announcement}</p>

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
            // pieces saved in the old, taller room are set down on this floor
            const position = onFloor(layout[item._id])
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

        {/* controls: coins (to the store) on the left, fish / decorate / friends on the right */}
        <div className="tank-bar">
          <Link to="/shop" className="tank-chip tank-coins">
            <CoinIcon size={18} /> {points === null ? '…' : points}
            <span className="visually-hidden">{points === null ? 'Loading coins. ' : ' coins. Visit the '}</span>
            <IoStorefrontOutline aria-hidden="true" />
            <span className="tank-chip-label">Store</span>
          </Link>
          <div className="tank-bar-buttons">
            <button ref={fishButtonRef} type="button" className="tank-chip tank-chip-ink" aria-expanded={isEditingFish} aria-controls={isEditingFish ? 'fish-editor' : undefined} aria-label="Customize your fish" onClick={toggleFishEditor}>
              <IoColorPalette aria-hidden="true" /> <span className="tank-chip-label">Fish</span>
            </button>
            <button type="button" className={`tank-chip tank-chip-ink${isDecorating ? ' is-on' : ''}`} onClick={toggleDecorating}>
              {isDecorating ? <IoCheckmark aria-hidden="true" /> : <IoBrush aria-hidden="true" />}
              <span className="tank-chip-label">{isDecorating ? 'Done' : 'Decorate'}</span>
              <span className="visually-hidden">{isDecorating ? ' decorating' : ' your tank'}</span>
            </button>
            <button type="button" className="tank-chip tank-chip-ink" onClick={() => setFriendsOpen(true)} aria-label="Invite friends">
              <IoPeopleOutline aria-hidden="true" /> <span className="tank-chip-label">Invite</span>
            </button>
          </div>
        </div>

        {/* decor tray: everything you own, one click to place it or put it away */}
        {isDecorating && (
          <div className="tank-tray" role="group" aria-label="Your decor">
            <p className="tank-tray-hint">
              {loadError
                || (ownedItems.length === 0
                  ? <>No decor yet. <Link to="/shop">Russ has some in the store</Link>.</>
                  : 'Click a piece to place it or put it away. Drag it, or use the arrow keys, to move it.')}
            </p>
            {ownedItems.length > 0 && (
              <ul className="tank-tray-row">
                {ownedItems.map((item) => {
                  const placed = Boolean(layout[item._id])
                  return (
                    <li key={item._id}>
                      <button
                        type="button"
                        className="tank-tray-item"
                        aria-pressed={placed}
                        aria-label={`${placed ? 'Put away' : 'Place'} ${item.name}`}
                        title={item.name}
                        onClick={() => togglePlaced(item._id)}
                      >
                        <img src={getItemImage(item.imageKey)} alt="" draggable="false" />
                        {placed && <IoCheckmark className="tank-tray-check" aria-hidden="true" />}
                      </button>
                    </li>
                  )
                })}
              </ul>
            )}
          </div>
        )}

        {/* fish editor: a small panel over the corner of the room (your fish in the room shows the change) */}
        {isEditingFish && (
          <div id="fish-editor" ref={fishEditorRef} tabIndex={-1} className="fish-editor" role="dialog" aria-labelledby="fish-editor-title">
            <header className="fish-editor-top">
              <h2 id="fish-editor-title">Your fish</h2>
              <button type="button" className="fish-editor-close" onClick={() => setIsEditingFish(false)} aria-label="Close">
                <IoClose aria-hidden="true" />
              </button>
            </header>
            <p className="fish-editor-text">This is the fish everyone sees on the map and in the library.</p>

            <h3 id="fish-editor-fish">Fish <span>{getFishName(fishKey)}</span></h3>
            <div className="fish-editor-fish" role="group" aria-labelledby="fish-editor-fish">
              {fishChoices.map((key) => {
                const owned = ownsFish(key)
                return (
                  <button
                    key={key}
                    type="button"
                    className={`fish-choice${owned ? '' : ' is-locked'}`}
                    aria-pressed={fishKey === key}
                    aria-label={owned ? getFishName(key) : `${getFishName(key)} (in the store)`}
                    title={getFishName(key)}
                    onClick={() => (owned ? setPickedFishKey(key) : setFishError(`Find the ${getFishName(key)} in the store first.`))}
                  >
                    <img src={getFishImage(key)} alt="" />
                    {!owned && <IoLockClosedOutline className="fish-lock" aria-hidden="true" />}
                  </button>
                )
              })}
            </div>

            <h3 id="fish-editor-color">Color <span>{fishTintName(fishColor)}</span></h3>
            <div className="fish-editor-colors" role="group" aria-labelledby="fish-editor-color">
              {FISH_TINTS.map(([color, name]) => (
                <button
                  key={color}
                  type="button"
                  className={`color-choice${color === '#4a5a6c' || color === '#5c8df0' || color === '#4fae7c' || color === '#9a7cf2' ? ' is-dark' : ''}`}
                  style={{ '--tile-color': color }}
                  aria-pressed={fishColor === color}
                  aria-label={color === NATURAL ? 'Natural, no tint' : name}
                  title={name}
                  onClick={() => setFishColor(color)}
                >
                  {fishColor === color && <IoCheckmark aria-hidden="true" />}
                </button>
              ))}
            </div>

            {fishError && <p className="tank-error" role="alert">{fishError} {fishError.includes('store') && <Link to="/shop">Visit the store</Link>}</p>}
            <button type="button" className="tank-save" onClick={saveFish}>
              Save fish
            </button>
          </div>
        )}

        {/* whose tank this is, and a nudge when it is still bare */}
        <p className="tank-caption">
          {!isDecorating && !loadError && placedItems.length === 0
            ? (ownedItems.length > 0 ? 'Your tank is waiting. Choose Decorate to place your decor.' : 'Find decor in the store, then place it here.')
            : `${self ? `${self.username.toUpperCase()}'S TANK` : 'YOUR TANK'} · FRIENDS ONLY`}
        </p>
      </section>
    </div>
  )
}

export default Tank
