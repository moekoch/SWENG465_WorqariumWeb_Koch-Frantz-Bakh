import { useCallback, useEffect, useMemo, useState } from 'react'
import { api } from './api.js'
import { FriendsContext } from './friendsContext.js'
import { useSession } from './sessionContext.js'

// check again every minute in case a live update was missed
const REFRESH_MILLISECONDS = 60 * 1000

// online friends first, then A to Z
const byOnlineThenName = (a, b) => Number(b.online) - Number(a.online) || a.username.localeCompare(b.username)

// Holds the friends list for the whole signed-in app. The server tells us live when a friend
// comes online or goes offline, and when requests arrive.
export function FriendsProvider({ children }) {
  const { subscribe } = useSession()

  // accepted friends: { id, userId, username, avatarKey, online }
  const [friends, setFriends] = useState([])

  // friend requests other people sent me
  const [requests, setRequests] = useState([])

  // false until the first answer from the server
  const [loaded, setLoaded] = useState(false)

  // load the lists from the server
  const refresh = useCallback(async () => {
    try {
      const [accepted, pending] = await Promise.all([
        api('/api/users/me/friends'),
        api('/api/friends?status=pending&direction=incoming'),
      ])
      setFriends(accepted.sort(byOnlineThenName))
      setRequests(pending)
    } catch {
      // not signed in or the server is down: keep what we have
    } finally {
      setLoaded(true)
    }
  }, [])

  useEffect(() => {
    // first load (answers arrive later, so nothing is set while this effect runs)
    let cancelled = false
    Promise.all([api('/api/users/me/friends'), api('/api/friends?status=pending&direction=incoming')])
      .then(([accepted, pending]) => {
        if (cancelled) return
        setFriends(accepted.sort(byOnlineThenName))
        setRequests(pending)
      })
      .catch(() => {
        // not signed in or the server is down: keep what we have
      })
      .finally(() => {
        if (!cancelled) setLoaded(true)
      })

    const intervalId = setInterval(refresh, REFRESH_MILLISECONDS)

    // live changes
    const stops = [
      subscribe('friend:request', refresh),
      subscribe('friend:accepted', refresh),
      subscribe('friend:removed', refresh),
      subscribe('friend:presence', ({ userId, online }) => {
        setFriends((prev) =>
          prev.map((friend) => (friend.userId === userId ? { ...friend, online } : friend)).sort(byOnlineThenName),
        )
      }),
    ]
    return () => {
      cancelled = true
      clearInterval(intervalId)
      stops.forEach((stop) => stop())
    }
  }, [refresh, subscribe])

  // each action answers { ok: true } or { ok: false, error }
  const run = useCallback(
    async (path, options) => {
      try {
        const result = await api(path, options)
        await refresh()
        return { ok: true, result }
      } catch (error) {
        return { ok: false, error: error.message }
      }
    },
    [refresh],
  )

  const value = useMemo(
    () => ({
      friends,
      requests,
      loaded,
      refresh,
      addFriend: (username) => run('/api/friends', { method: 'POST', body: { username } }),
      acceptRequest: (id) => run(`/api/friends/${id}`, { method: 'PATCH', body: { status: 'accepted' } }),
      declineRequest: (id) => run(`/api/friends/${id}`, { method: 'DELETE' }),
      removeFriend: (id) => run(`/api/friends/${id}`, { method: 'DELETE' }),
    }),
    [friends, requests, loaded, refresh, run],
  )

  return <FriendsContext.Provider value={value}>{children}</FriendsContext.Provider>
}
