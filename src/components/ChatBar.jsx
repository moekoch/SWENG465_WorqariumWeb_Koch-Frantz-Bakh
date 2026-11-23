import { useEffect, useRef, useState } from 'react'
import { IoPaperPlaneOutline } from 'react-icons/io5'
import { api } from '../api.js'
import { useSession } from '../sessionContext.js'
import './ChatBar.css'

// longest message allowed (the server cuts to the same length)
const MAX_MESSAGE_LENGTH = 120

// what a person can report a message for: [value the server expects, label]
const REPORT_REASONS = [
  ['profanity', 'Bad language'],
  ['hate', 'Hateful words'],
  ['harassment', 'Mean or bullying'],
  ['threat', 'Threats'],
  ['privacy', 'Personal info or links'],
  ['sexual', 'Not appropriate'],
  ['spam', 'Spam'],
  ['other', 'Something else'],
]

// Room chat above the dock. Messages show as speech bubbles over fish on the map, and the
// newest one is also written here so it can be read on any page. Every message is checked by the
// server first: if it isn't allowed the person is told why, and repeated problems start a short chat break.
function ChatBar() {
  const { self, latestMessage, sendChat, connected, chatBreakUntil, moderationNotice, clearModerationNotice } = useSession()

  // what the user is typing
  const [draft, setDraft] = useState('')

  // true while waiting for the server
  const [sending, setSending] = useState(false)

  // a message under the field: { text, isError, undo? }
  const [note, setNote] = useState(null)

  // report the newest message
  const [isReportingMessage, setIsReportingMessage] = useState(false)
  const [messageReportReason, setMessageReportReason] = useState('profanity')

  // report the person who sent a chat message
  const [reportTarget, setReportTarget] = useState(null)
  const [reportReason, setReportReason] = useState('profanity')
  const [reportDetails, setReportDetails] = useState('')
  const [reportError, setReportError] = useState('')
  const [isSubmittingReport, setIsSubmittingReport] = useState(false)

  // ticks once a second while on a chat break so the field unlocks when it ends
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!chatBreakUntil) return undefined
    const intervalId = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(intervalId)
  }, [chatBreakUntil])

  const inputRef = useRef(null)
  const reportDialogRef = useRef(null)

  const isOnBreak = Boolean(chatBreakUntil) && new Date(chatBreakUntil).getTime() > now
  const breakEndsAt = isOnBreak
    ? new Date(chatBreakUntil).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
    : ''

  const handleSubmit = async (event) => {
    // stop the browser from reloading the page
    event.preventDefault()

    const message = draft.replace(/\s+/g, ' ').trim()
    if (!message || sending || isOnBreak) return

    setSending(true)
    setNote(null)
    const result = await sendChat(message)
    setSending(false)

    if (result.ok) setDraft('')
    else setNote({ text: result.error ?? 'Could not send that.', isError: true })

    // keep typing without clicking back in
    inputRef.current?.focus()
  }

  // tell the moderators about the newest message
  const handleMessageReport = async (event) => {
    event.preventDefault()
    try {
      await api('/api/reports', { method: 'POST', body: { messageId: latestMessage.messageId, reason: messageReportReason } })
      setNote({ text: 'Thanks for telling us. A moderator will take a look.', isError: false })
    } catch (error) {
      setNote({ text: error.message, isError: true })
    }
    setIsReportingMessage(false)
  }

  const openUserReport = (message) => {
    setReportTarget({ id: message.id, username: message.username })
    setReportReason('profanity')
    setReportDetails('')
    setReportError('')
    reportDialogRef.current?.showModal()
  }

  const handleUserReport = async (event) => {
    event.preventDefault()
    if (!reportTarget || isSubmittingReport) return

    setIsSubmittingReport(true)
    setReportError('')
    try {
      const details = reportDetails.trim()
      await api('/api/reports', {
        method: 'POST',
        body: {
          userId: reportTarget.id,
          reason: reportReason,
          ...(details ? { details } : {}),
        },
      })
      setNote({ text: 'Report submitted. Thank you for helping keep the community safe.', isError: false })
      reportDialogRef.current?.close()
    } catch (error) {
      const messages = {
        400: 'Please choose a valid reason and keep details to 300 characters or fewer.',
        401: 'Your session has expired. Please sign in again to report this user.',
        409: 'You already have an open report for this user.',
        429: 'You have submitted too many reports. Please wait an hour before trying again.',
      }
      setReportError(messages[error.status] ?? error.message ?? 'Could not submit the report. Please try again.')
    } finally {
      setIsSubmittingReport(false)
    }
  }

  // stop seeing someone's chat
  const handleIgnore = async () => {
    const { id, username } = latestMessage
    try {
      await api('/api/blocks', { method: 'POST', body: { userId: id } })
      setNote({ text: `You won't see messages from ${username} anymore.`, isError: false, undo: { id, username } })
    } catch (error) {
      setNote({ text: error.message, isError: true })
    }
  }

  const handleUndoIgnore = async ({ id, username }) => {
    try {
      await api(`/api/blocks/${id}`, { method: 'DELETE' })
      setNote({ text: `${username} is no longer ignored.`, isError: false })
    } catch (error) {
      setNote({ text: error.message, isError: true })
    }
  }

  // what to write in the top line
  const shownNote = note ?? (moderationNotice ? { text: moderationNotice, isError: true } : null)
  const canActOnLatest = Boolean(latestMessage && self && latestMessage.id !== self.id && latestMessage.messageId)

  return (
    <section className="chat-bar" aria-label="Room chat">
      {/* newest message (or a note), read out politely */}
      <div className="chat-top">
        <p className={`chat-latest${shownNote?.isError ? ' is-note' : ''}`} role="log" aria-live="polite">
          {shownNote?.text ??
            (isOnBreak
              ? `You're on a chat break until ${breakEndsAt}.`
              : latestMessage
                ? `${latestMessage.username}: ${latestMessage.text}`
                : 'Nobody has said anything yet. Say hello!')}
        </p>

        {shownNote?.undo && (
          <button type="button" className="chat-link" onClick={() => handleUndoIgnore(shownNote.undo)}>
            Undo
          </button>
        )}

        {!shownNote && canActOnLatest && (
          <span className="chat-actions">
            <button
              type="button"
              className="chat-link"
              onClick={() => setIsReportingMessage((open) => !open)}
              aria-expanded={isReportingMessage}
            >
              Report message
            </button>
            <button
              type="button"
              className="chat-link"
              aria-haspopup="dialog"
              aria-controls="chat-user-report-dialog"
              onClick={() => openUserReport(latestMessage)}
            >
              Report user
            </button>
            <button type="button" className="chat-link" onClick={handleIgnore}>
              Ignore {latestMessage.username}
            </button>
          </span>
        )}

        {isReportingMessage && (
          <form className="chat-report" onSubmit={handleMessageReport}>
            <label htmlFor="report-reason">What was wrong with that message?</label>
            <select id="report-reason" value={messageReportReason} onChange={(event) => setMessageReportReason(event.target.value)}>
              {REPORT_REASONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
            <button type="submit" className="chat-report-send">Send report</button>
            <button type="button" className="chat-link" onClick={() => setIsReportingMessage(false)}>Cancel</button>
          </form>
        )}

        <dialog
          ref={reportDialogRef}
          id="chat-user-report-dialog"
          className="dialog chat-user-report"
          aria-labelledby="chat-user-report-title"
          onClose={() => {
            setReportTarget(null)
            setReportDetails('')
            setReportError('')
          }}
        >
          <h2 id="chat-user-report-title">Report {reportTarget?.username ?? 'user'}</h2>
          <p>Tell moderators why this person should be reviewed.</p>
          <form className="chat-user-report-form" onSubmit={handleUserReport}>
            <label htmlFor="chat-user-report-reason">Reason for report</label>
            <select
              id="chat-user-report-reason"
              value={reportReason}
              onChange={(event) => setReportReason(event.target.value)}
            >
              {REPORT_REASONS.map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>

            <label htmlFor="chat-user-report-details">Additional details (optional)</label>
            <textarea
              id="chat-user-report-details"
              value={reportDetails}
              maxLength={300}
              rows={4}
              onChange={(event) => setReportDetails(event.target.value)}
            />
            <span className="chat-report-count">{reportDetails.length}/300</span>

            {reportError && <p className="chat-report-error" role="alert">{reportError}</p>}

            <div className="chat-user-report-actions">
              <button
                type="button"
                className="chat-user-report-cancel"
                onClick={() => reportDialogRef.current?.close()}
                disabled={isSubmittingReport}
              >
                Cancel
              </button>
              <button type="submit" className="chat-report-send" disabled={isSubmittingReport}>
                {isSubmittingReport ? 'Submitting…' : 'Submit report'}
              </button>
            </div>
          </form>
        </dialog>
      </div>

      <form className="chat-form" onSubmit={handleSubmit}>
        <label className="chat-field">
          <span>Message the room</span>
          <input
            ref={inputRef}
            type="text"
            value={draft}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={isOnBreak ? `Chat break until ${breakEndsAt}` : 'Say hello…'}
            autoComplete="off"
            disabled={isOnBreak}
            onChange={(event) => {
              setDraft(event.target.value)
              setNote(null)
              if (moderationNotice) clearModerationNotice()
            }}
          />
        </label>

        <button type="submit" className="chat-send" disabled={!draft.trim() || sending || !connected || isOnBreak}>
          <IoPaperPlaneOutline size={20} aria-hidden="true" />
          Send
        </button>
      </form>
    </section>
  )
}

export default ChatBar
