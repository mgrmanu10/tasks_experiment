'use client'

import { useSyncExternalStore } from 'react'

/**
 * Whether the header shows «Cerrar sesión». The dashboard decides it (showsLogOut in
 * participant-session) and the button, which lives in the page header outside the
 * dashboard, reads it here. Shown by default: without a dashboard there is no dossier.
 */
let available = true
const listeners = new Set<() => void>()

export function setLogOutAvailable(value: boolean): void {
  if (value === available) return
  available = value
  listeners.forEach(listener => listener())
}

export function useLogOutAvailable(): boolean {
  return useSyncExternalStore(
    listener => {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
    () => available,
    () => true
  )
}
