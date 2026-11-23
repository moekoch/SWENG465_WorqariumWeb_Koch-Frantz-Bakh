import { useEffect, useRef, useState } from 'react'
import { IoClose } from 'react-icons/io5'
import { getFishImage } from '../fishImages.js'
import { useFriendsStore } from '../friendsContext.js'

// right-side drawer: add a friend, answer requests, and see who is online (online first)
function FriendsPanel({ open, onClose }) {
  const { friends, requests, loaded, addFriend, acceptRequest, declineRequest, removeFriend } = useFriendsStore()
  const onlineCount = friends.filter((friend) => friend.online).length
  const closeButtonRef = useRef(null)

  // add-a-friend form and what the server answered
  const [usernameToAdd, setUsernameToAdd] = useState('')
  const [addNote, setAddNote] = useState({ text: '', isError: false })

  // the friend whose "Remove" button is waiting for a second click
  const [confirmingRemoveId, setConfirmingRemoveId] = useState(null)

  // Escape closes, and focus moves into the panel when it opens
  useEffect(() => {
    if (!open) return undefined
    closeButtonRef.current?.focus()
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open, onClose])

  const handleAdd = async (event) => {
    // stop the browser from reloading the page
    event.preventDefault()
    const username = usernameToAdd.trim()
    if (!username) return

    const result = await addFriend(username)
    if (result.ok) {
      setUsernameToAdd('')
      setAddNote({
        text: result.result.status === 'accepted' ? `You and ${result.result.username} are now friends!` : 'Friend request sent.',
        isError: false,
      })
    } else {
      setAddNote({ text: result.error, isError: true })
    }
  }

  const handleRemove = async (friend) => {
    // first click asks "Sure?", second click removes
    if (confirmingRemoveId !== friend.id) {
      setConfirmingRemoveId(friend.id)
      return
    }
    setConfirmingRemoveId(null)
    await removeFriend(friend.id)
  }

  return (
    <>
      {/* click outside to close */}
      <div className={`friends-backdrop${open ? ' is-open' : ''}`} onClick={onClose} aria-hidden="true" />

      <aside
        className={`friends-panel${open ? ' is-open' : ''}`}
        aria-label="Friends"
        aria-hidden={!open}
        inert={!open}
      >
        <header className="friends-panel-header">
          <div>
            <h2>Friends</h2>
            <p>
              {onlineCount} of {friends.length} online
            </p>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="friends-close"
            onClick={onClose}
            aria-label="Close friends"
          >
            <IoClose size={22} aria-hidden="true" />
          </button>
        </header>

        {/* add a friend by username */}
        <form className="friends-add" onSubmit={handleAdd}>
          <label htmlFor="friend-username" className="friends-add-label">Add a friend</label>
          <div className="friends-add-row">
            <input
              id="friend-username"
              type="text"
              placeholder="Their username"
              autoComplete="off"
              maxLength={20}
              value={usernameToAdd}
              onChange={(event) => {
                setUsernameToAdd(event.target.value)
                setAddNote({ text: '', isError: false })
              }}
            />
            <button type="submit" className="friends-add-button" disabled={!usernameToAdd.trim()}>
              Add
            </button>
          </div>
          <p className={`friends-add-note${addNote.isError ? ' is-error' : ''}`} role="status" aria-live="polite">
            {addNote.text}
          </p>
        </form>

        {/* requests waiting for an answer */}
        {requests.length > 0 && (
          <section className="friends-requests" aria-label="Friend requests">
            <h3>Friend requests ({requests.length})</h3>
            <ul>
              {requests.map((request) => (
                <li key={request.id} className="friend-request">
                  <span className="friend-avatar">
                    <img src={getFishImage(request.avatarKey)} alt="" />
                  </span>
                  <span className="friend-name">{request.username}</span>
                  <span className="friend-request-actions">
                    <button type="button" className="friend-action is-primary" onClick={() => acceptRequest(request.id)}>
                      Accept
                    </button>
                    <button type="button" className="friend-action" onClick={() => declineRequest(request.id)}>
                      Decline
                    </button>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <ul className="friends-list">
          {friends.map((friend) => (
            <li key={friend.id} className="friend-row">
              {/* round bubble frame around the fish */}
              <span className="friend-avatar">
                <img src={getFishImage(friend.avatarKey)} alt="" />
              </span>
              <span className="friend-name">{friend.username}</span>
              <span className={`friend-status${friend.online ? ' is-online' : ''}`}>
                <span className="friend-status-dot" aria-hidden="true" />
                {friend.online ? 'Online' : 'Offline'}
              </span>
              <button
                type="button"
                className="friend-remove"
                onClick={() => handleRemove(friend)}
                onBlur={() => setConfirmingRemoveId(null)}
              >
                {confirmingRemoveId === friend.id ? 'Sure?' : 'Remove'}
              </button>
            </li>
          ))}
          {loaded && friends.length === 0 && <li className="friend-empty">No friends yet. Add someone above!</li>}
        </ul>
      </aside>
    </>
  )
}

export default FriendsPanel
