import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { api } from './api.js'
import { announceReward } from './gameResults.js'
import { connectSocket, disconnectSocket } from './socket.js'
import { SessionContext } from './sessionContext.js'
import { useLocation } from 'react-router-dom'

// library is its own room, everything else is the map (the "Glasshouse Commons")
const roomFor = (pathname) => (pathname.startsWith('/library') ? 'library' : 'main')

// how long a speech bubble stays over a fish
const CHAT_BUBBLE_MILLISECONDS = 6000

// how long to wait for the server to confirm a message
const CHAT_ACK_TIMEOUT_MILLISECONDS = 2500

// Keeps ONE live connection for the whole signed-in app so that:
//  - the map has every fish's position
//  - the Friends panel can tell who is online from any page
// (The server only allows one socket per user, so games share this same socket.)
export function SessionProvider({ children }) {
  // session/room
  const { pathname } = useLocation()
  const room = roomFor(pathname)

  // ref so connect handler always sees latest room
  const roomRef = useRef(room)
  useEffect(() => {
    roomRef.current = room
  }, [room])

  // user's fish
  const [self, setSelf] = useState(null)

  // everyone else's fish, keyed by id
  const [players, setPlayers] = useState({})

  // false until the socket connects
  const [connected, setConnected] = useState(false)

  // error message from the server or the network
  const [error, setError] = useState('')

  // speech bubbles currently showing, keyed by player id: { text, at }
  const [chatBubbles, setChatBubbles] = useState({})

  // most recent chat message anywhere in the room: { id, username, text, at }
  const [latestMessage, setLatestMessage] = useState(null)

  // when a chat break ends (ISO text), or null. Set by the server when we are muted.
  const [chatBreakUntil, setChatBreakUntil] = useState(null)

  // a notice from a moderator, shown in the chat bar
  const [moderationNotice, setModerationNotice] = useState('')

  // socket for move() so it doesn't reconnect
  const socketRef = useRef(null)

  // pages ask to hear about server events (friend requests, invites...) with subscribe(event, handler)
  const listenersRef = useRef(new Map())

  // timers that take each bubble down again, keyed by player id
  const bubbleTimersRef = useRef(new Map())

  useEffect(() => {
    const socket = connectSocket()
    socketRef.current = socket

    // the same Map for the whole life of the provider
    const bubbleTimers = bubbleTimersRef.current

    // ask to join whenever we (re)connect, and find out if we are on a chat break
    const handleConnect = () => {
      setConnected(true)
      setError('')
      socket.emit('session:join', { sessionId: roomRef.current })
      api('/api/users/me/mute')
        .then((status) => setChatBreakUntil(status.muted ? status.until : null))
        .catch(() => {
          // older server without chat moderation: nothing to show
        })
    }
    // the server told us a chat break started, ended, or sent a warning
    const handleMuted = (info) => setChatBreakUntil(info?.until ?? null)
    const handleUnmuted = () => setChatBreakUntil(null)
    const handleWarning = (info) => setModerationNotice(info?.message ?? 'Please keep chat friendly.')

    // every server event is also passed on to anyone who subscribed
    const listeners = listenersRef.current
    const handleAnyEvent = (event, ...args) => {
      listeners.get(event)?.forEach((listener) => listener(...args))
    }
    // server sends user's fish, then everyone already here
    const handleSelf = (player) => setSelf(player)
    const handleAvatar = ({ id, avatarKey }) => {
      setSelf((prev) => (prev && prev.id === id ? { ...prev, avatarKey } : prev))
      setPlayers((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], avatarKey } } : prev))
    }
    const handleColor = ({ id, avatarColor }) => {
      setSelf((prev) => (prev && prev.id === id ? { ...prev, avatarColor } : prev))
      setPlayers((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], avatarColor } } : prev))
    }
    const handlePlayers = (list) => {
      setPlayers(Object.fromEntries(list.map((p) => [p.id, p])))
    }
    // someone arrived / moved / left
    const handleJoin = (player) => setPlayers((prev) => ({ ...prev, [player.id]: player }))
    const handleMove = ({ id, x, y }) => {
      setPlayers((prev) => (prev[id] ? { ...prev, [id]: { ...prev[id], x, y } } : prev))
    }
    const handleLeave = ({ id }) => {
      setPlayers((prev) => {
        const next = { ...prev }
        delete next[id]
        return next
      })
    }
    // someone said something: show it over their fish for a few seconds
    const handleChatMessage = (message) => {
      if (!message || typeof message.text !== 'string') return
      setLatestMessage(message)
      setChatBubbles((prev) => ({ ...prev, [message.id]: message }))

      // a new message replaces that fish's old timer
      clearTimeout(bubbleTimers.get(message.id))
      bubbleTimers.set(
        message.id,
        setTimeout(() => {
          setChatBubbles((prev) => {
            const next = { ...prev }
            delete next[message.id]
            return next
          })
          bubbleTimers.delete(message.id)
        }, CHAT_BUBBLE_MILLISECONDS),
      )
    }

    // server refused something or can't be reached
    const handleSessionError = (data) => setError(data.error)
    const handleConnectError = (err) => {
      setError(err.message === 'unauthorized' ? 'unauthorized' : 'Could not reach the server.')
    }
    const handleDisconnect = (reason) => {
      setConnected(false)
      if (reason === 'io server disconnect') {
        setError('You joined from another tab or device, so this one was disconnected.')
      }
    }

    socket.on('connect', handleConnect)
    socket.on('session:self', handleSelf)
    socket.on('session:players', handlePlayers)
    socket.on('player:join', handleJoin)
    socket.on('player:move', handleMove)
    socket.on('player:leave', handleLeave)
    socket.on('player:avatar', handleAvatar)
    socket.on('player:color', handleColor)
    socket.on('chat:message', handleChatMessage)
    socket.on('moderation:muted', handleMuted)
    socket.on('moderation:unmuted', handleUnmuted)
    socket.on('moderation:warning', handleWarning)
    // a match against other people paid out (the server records those itself)
    const handleReward = (reward) => announceReward(reward)
    socket.on('wallet:reward', handleReward)

    socket.onAny(handleAnyEvent)
    socket.on('session:error', handleSessionError)
    socket.on('connect_error', handleConnectError)
    socket.on('disconnect', handleDisconnect)

    // leaving the signed-in app (logout, delete account) closes the connection
    return () => {
      socket.off('connect', handleConnect)
      socket.off('session:self', handleSelf)
      socket.off('session:players', handlePlayers)
      socket.off('player:join', handleJoin)
      socket.off('player:move', handleMove)
      socket.off('player:leave', handleLeave)
      socket.off('player:avatar', handleAvatar)
      socket.off('player:color', handleColor)
      socket.off('chat:message', handleChatMessage)
      socket.off('moderation:muted', handleMuted)
      socket.off('moderation:unmuted', handleUnmuted)
      socket.off('moderation:warning', handleWarning)
      socket.off('wallet:reward', handleReward)
      socket.offAny(handleAnyEvent)
      socket.off('session:error', handleSessionError)
      socket.off('connect_error', handleConnectError)
      socket.off('disconnect', handleDisconnect)
      socket.emit('session:leave')
      disconnectSocket()
      socketRef.current = null

      // stop bubble timers
      bubbleTimers.forEach((timer) => clearTimeout(timer))
      bubbleTimers.clear()
    }
  }, [])

  // switch rooms when page changes
  useEffect(() => {
    const socket = socketRef.current
    if (socket?.connected) {
      setPlayers({}) // drop old room's fish
      socket.emit('session:join', { sessionId: room })
    }
  }, [room])

  // move user's fish (positions are fractions 0 to 1 of the map)
  const move = useCallback((x, y) => {
    const nextX = Math.min(1, Math.max(0, x))
    const nextY = Math.min(1, Math.max(0, y))

    // show right away instead of waiting for the server
    setSelf((prev) => (prev ? { ...prev, x: nextX, y: nextY } : prev))

    // tell everyone else
    socketRef.current?.emit('move', { x: nextX, y: nextY })
  }, [])

  // hear about a server event. Returns a function that stops listening.
  const subscribe = useCallback((event, handler) => {
    const listeners = listenersRef.current
    if (!listeners.has(event)) listeners.set(event, new Set())
    listeners.get(event).add(handler)
    return () => listeners.get(event)?.delete(handler)
  }, [])

  // say something to the room. Resolves { ok: true } or { ok: false, error, code, until }.
  const sendChat = useCallback(
    (text) =>
      new Promise((resolve) => {
        const socket = socketRef.current
        if (!socket?.connected) {
          resolve({ ok: false, error: 'Not connected yet.' })
          return
        }
        // a server that doesn't know about chat never answers, so give up after a moment
        socket.timeout(CHAT_ACK_TIMEOUT_MILLISECONDS).emit('chat:send', { text }, (timeoutError, response) => {
          if (timeoutError) {
            resolve({ ok: false, error: "Chat isn't available on the server yet." })
            return
          }
          const result = response ?? { ok: true }
          // refused because of a chat break: remember when it ends
          if (result.code === 'MUTED' && result.until) setChatBreakUntil(result.until)
          resolve(result)
        })
      }),
    [],
  )

  // usernames of everyone currently in the Commons (used for "online" dots)
  const onlineUsernames = useMemo(() => {
    const names = new Set(Object.values(players).map((player) => player.username))
    if (self) names.add(self.username)
    return names
  }, [players, self])

  const clearModerationNotice = useCallback(() => setModerationNotice(''), [])

  // how many fish are in the room (including you)
  const fishCount = Object.keys(players).length + (self ? 1 : 0)

  const value = useMemo(
    () => ({
      self, players, connected, error, move, onlineUsernames,
      chatBubbles, latestMessage, sendChat, fishCount,
      chatBreakUntil, moderationNotice, clearModerationNotice, subscribe,
    }),
    [self, players, connected, error, move, onlineUsernames, chatBubbles, latestMessage, sendChat, fishCount, chatBreakUntil, moderationNotice, clearModerationNotice, subscribe],
  )

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
}
