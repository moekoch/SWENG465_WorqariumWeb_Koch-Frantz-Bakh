import { createContext, useContext } from 'react'

// friends, friend requests, and what you can do with them (see FriendsProvider.jsx)
export const FriendsContext = createContext(null)

export function useFriendsStore() {
  const store = useContext(FriendsContext)
  if (!store) throw new Error('useFriendsStore must be used inside <FriendsProvider>')
  return store
}

// just the list of accepted friends, online ones first
export const useFriends = () => useFriendsStore().friends
