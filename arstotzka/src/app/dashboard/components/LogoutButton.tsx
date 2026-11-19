'use client'

import { logoutUser } from '@/app/actions'
import { useLogOutAvailable } from './logout-availability'

/** Asks the dashboard to log out; it answers by calling preventDefault on the event. */
export const LOGOUT_REQUEST_EVENT = 'arstotzka:logout'

/**
 * Logging out navigates inside the app without unloading the page, so the suspension
 * that a reload stores on unload is never stored (#55). The dashboard takes the logout
 * over: it stores the case in progress first, then logs out. Without a dashboard
 * listening, the button logs out at once.
 */
export default function LogoutButton({ label }: { label: string }) {
  // Hidden while a case is in progress: the dashboard says when (showsLogOut).
  const available = useLogOutAvailable()
  const handleClick = () => {
    const takenOver = !window.dispatchEvent(new Event(LOGOUT_REQUEST_EVENT, { cancelable: true }))
    if (!takenOver) void logoutUser()
  }

  if (!available) return null
  return (
    <button type="button" onClick={handleClick} className="text-sm text-slate-500 hover:text-red-600 transition-colors font-medium">
      {label}
    </button>
  )
}
