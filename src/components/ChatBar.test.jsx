// @vitest-environment jsdom
import React from 'react'
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { api } from '../api.js'
import { useSession } from '../sessionContext.js'
import ChatBar from './ChatBar.jsx'

vi.mock('../api.js', () => ({ api: vi.fn() }))
vi.mock('../sessionContext.js', () => ({ useSession: vi.fn() }))

const otherUserMessage = {
  id: 'sender-42',
  messageId: 'message-17',
  username: 'SeaFriend',
  text: 'Hello there',
  at: '2026-01-01T00:00:00.000Z',
}

function renderChat(latestMessage = otherUserMessage) {
  useSession.mockReturnValue({
    self: { id: 'current-user', username: 'Me' },
    latestMessage,
    sendChat: vi.fn(),
    connected: true,
    chatBreakUntil: null,
    moderationNotice: '',
    clearModerationNotice: vi.fn(),
  })

  return render(React.createElement(ChatBar))
}

beforeAll(() => {
  Object.defineProperty(HTMLDialogElement.prototype, 'showModal', {
    configurable: true,
    value() {
      this.setAttribute('open', '')
    },
  })
  Object.defineProperty(HTMLDialogElement.prototype, 'close', {
    configurable: true,
    value() {
      this.removeAttribute('open')
      this.dispatchEvent(new Event('close'))
    },
  })
})

beforeEach(() => {
  vi.clearAllMocks()
})
afterEach(cleanup)

describe('chat user reports', () => {
  it('opens the report form for another user and hides it for yourself', () => {
    renderChat()

    fireEvent.click(screen.getByRole('button', { name: 'Report user' }))
    expect(screen.getByRole('dialog', { name: 'Report SeaFriend' }).open).toBe(true)

    cleanup()
    renderChat({ ...otherUserMessage, id: 'current-user' })
    expect(screen.queryByRole('button', { name: 'Report user' })).toBeNull()
  })

  it('submits the sender ID and optional details, then confirms success', async () => {
    api.mockResolvedValue({})
    renderChat()

    fireEvent.click(screen.getByRole('button', { name: 'Report user' }))
    fireEvent.change(screen.getByLabelText('Reason for report'), { target: { value: 'harassment' } })
    fireEvent.change(screen.getByLabelText('Additional details (optional)'), {
      target: { value: ' Repeated unwanted messages ' },
    })
    expect(screen.getByLabelText('Reason for report').value).toBe('harassment')
    expect(screen.getByLabelText('Additional details (optional)').value).toBe(' Repeated unwanted messages ')
    fireEvent.click(screen.getByRole('button', { name: 'Submit report' }))

    await waitFor(() => {
      expect(api).toHaveBeenCalledWith('/api/reports', {
        method: 'POST',
        body: {
          userId: 'sender-42',
          reason: 'harassment',
          details: 'Repeated unwanted messages',
        },
      })
    })
    expect(await screen.findByText(/Report submitted/)).toBeTruthy()
    expect(screen.queryByRole('dialog')).toBeNull()
  })

  it.each([
    [400, 'Please choose a valid reason'],
    [401, 'Your session has expired'],
    [409, 'already have an open report'],
    [429, 'submitted too many reports'],
  ])('shows a clear message when the server returns %s', async (status, message) => {
    api.mockRejectedValue(Object.assign(new Error('Request failed'), { status }))
    renderChat()

    fireEvent.click(screen.getByRole('button', { name: 'Report user' }))
    fireEvent.click(screen.getByRole('button', { name: 'Submit report' }))

    expect((await screen.findByRole('alert')).textContent).toContain(message)
    expect(screen.getByRole('dialog', { name: 'Report SeaFriend' }).open).toBe(true)
  })
})
