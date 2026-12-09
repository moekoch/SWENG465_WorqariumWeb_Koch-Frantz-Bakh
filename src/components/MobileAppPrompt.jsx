import { useEffect, useRef, useState } from 'react'
import fishImage from '../assets/fish/orangeClownfish.png'
import './MobileAppPrompt.css'

// phones get a friendly nudge toward the Worquarium app (the web app still works)
const PHONE_QUERY = '(max-width: 640px)'
const DISMISS_KEY = 'worqariumMobilePromptDismissed'

const readDismissed = () => {
  try {
    return sessionStorage.getItem(DISMISS_KEY) === 'true'
  } catch {
    return false
  }
}

function MobileAppPrompt() {
  const [isPhone, setIsPhone] = useState(() => window.matchMedia?.(PHONE_QUERY).matches ?? false)
  const [dismissed, setDismissed] = useState(readDismissed)
  const dialogRef = useRef(null)

  useEffect(() => {
    const query = window.matchMedia?.(PHONE_QUERY)
    if (!query) return undefined
    const onChange = (event) => setIsPhone(event.matches)
    query.addEventListener('change', onChange)
    return () => query.removeEventListener('change', onChange)
  }, [])

  const open = isPhone && !dismissed
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  const continueOnWeb = () => {
    try {
      sessionStorage.setItem(DISMISS_KEY, 'true')
    } catch {
      // storage blocked: it just asks again next visit
    }
    setDismissed(true)
  }

  return (
    <dialog ref={dialogRef} className="mobile-prompt" aria-labelledby="mobile-prompt-title" aria-describedby="mobile-prompt-text" onCancel={continueOnWeb}>
      <img className="mobile-prompt-fish" src={fishImage} alt="" />
      <h2 id="mobile-prompt-title">Worquarium swims best in the app</h2>
      <p id="mobile-prompt-text">
        On a phone, the Worquarium mobile app gives you a tank that fits your screen, smoother swimming and easier card games.
      </p>
      <ul className="mobile-prompt-points">
        <li>Same account, same friends, same coins</li>
        <li>Made for touch and portrait screens</li>
      </ul>
      <p className="mobile-prompt-small">Open the Worquarium app (Expo) on your phone and sign in with this account.</p>
      <button type="button" className="btn-secondary mobile-prompt-continue" onClick={continueOnWeb} autoFocus>
        Continue on the web
      </button>
    </dialog>
  )
}

export default MobileAppPrompt
