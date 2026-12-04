import { useSyncExternalStore } from 'react'
import type { AdminSession } from '../types/admin'
import {
  ADMIN_SESSION_STORAGE_KEY,
  clearStoredSession,
  isSessionExpired,
  parseSession,
  readStoredSession,
  writeStoredSession,
} from '../utils/adminSessionStorage'

const listeners = new Set<() => void>()

// setTimeout fires immediately for delays above 2^31 - 1 ms (~24.8 days); longer waits are re-armed in steps.
const MAX_TIMER_DELAY = 2_147_483_647

let expiryTimer: ReturnType<typeof setTimeout> | undefined

/**
 * While anything is subscribed, a timer ends the session at `expiresAt`, so an open admin page reacts to expiry
 * without waiting for the next request or navigation.
 */
function scheduleExpiry() {
  clearTimeout(expiryTimer)
  expiryTimer = undefined
  if (listeners.size === 0) return
  const session = readSession()
  if (!session) return
  const delay = Math.min(Math.max(Date.parse(session.expiresAt) - Date.now(), 0), MAX_TIMER_DELAY)
  expiryTimer = setTimeout(() => {
    expiryTimer = undefined
    if (readSession() === null) {
      // Expired: drop it from storage too, which notifies subscribers.
      adminSessionStore.clear(session.accessToken)
    } else {
      scheduleExpiry()
    }
  }, delay)
}

function notify() {
  for (const listener of listeners) listener()
  scheduleExpiry()
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === ADMIN_SESSION_STORAGE_KEY) {
      listener()
      scheduleExpiry()
    }
  }
  window.addEventListener('storage', onStorage)
  scheduleExpiry()
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', onStorage)
    scheduleExpiry()
  }
}

// useSyncExternalStore needs a stable snapshot: the parsed session is reused while the stored JSON is unchanged.
let cachedRaw: string | null = null
let cachedSession: AdminSession | null = null

function readSession(): AdminSession | null {
  const raw = readStoredSession()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedSession = parseSession(raw)
  }
  return cachedSession && !isSessionExpired(cachedSession) ? cachedSession : null
}

// Set when the admin signed out on purpose (as opposed to the session being rejected), until the next sign-in.
let signedOut = false

/** The admin session of this tab. An expired or malformed session reads as absent. */
export const adminSessionStore = {
  get: readSession,
  set({ accessToken, expiresAt }: AdminSession) {
    signedOut = false
    writeStoredSession(JSON.stringify({ accessToken, expiresAt }))
    notify()
  },
  /** Ends the session on the admin's request. */
  signOut() {
    signedOut = true
    clearStoredSession()
    notify()
  },
  /** True after `signOut()` until the next sign-in: the end of the session needs no "sign in again" redirect. */
  wasSignedOut: () => signedOut,
  /** Clears the session; with `expectedToken`, only if that token is still the stored one. */
  clear(expectedToken?: string) {
    const raw = readStoredSession()
    if (raw === null) return
    if (expectedToken !== undefined && parseSession(raw)?.accessToken !== expectedToken) return
    clearStoredSession()
    notify()
  },
}

export function useAdminSession(): AdminSession | null {
  return useSyncExternalStore(subscribe, readSession, () => null)
}
