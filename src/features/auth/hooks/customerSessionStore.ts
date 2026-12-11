import { useSyncExternalStore } from 'react'
import type { CustomerSession } from '../types/auth'
import {
  clearStoredSession,
  CUSTOMER_SESSION_STORAGE_KEY,
  isSessionExpired,
  parseSession,
  readStoredSession,
  writeStoredSession,
} from '../utils/customerSessionStorage'

const listeners = new Set<() => void>()

// setTimeout fires immediately for delays above 2^31 - 1 ms (~24.8 days); longer waits are re-armed in steps.
const MAX_TIMER_DELAY = 2_147_483_647

let expiryTimer: ReturnType<typeof setTimeout> | undefined

/** While anything is subscribed, a timer ends the session at `expiresAt`, so open pages react without a request. */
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
      customerSessionStore.clear(session.accessToken)
    } else {
      scheduleExpiry()
    }
  }, delay)
}

function notify() {
  for (const listener of listeners) listener()
  scheduleExpiry()
}

// Another tab signing in or out changes localStorage; the `storage` event brings this tab up to date.
function subscribe(listener: () => void) {
  listeners.add(listener)
  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === CUSTOMER_SESSION_STORAGE_KEY) {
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
let cachedSession: CustomerSession | null = null

function readSession(): CustomerSession | null {
  const raw = readStoredSession()
  if (raw !== cachedRaw) {
    cachedRaw = raw
    cachedSession = parseSession(raw)
  }
  return cachedSession && !isSessionExpired(cachedSession) ? cachedSession : null
}

// Set when the customer signed out in this tab on purpose, until the next sign-in.
let signedOut = false
// Set when the backend rejected the token (401) in this tab, until the next sign-in or sign-out.
let rejected = false

/**
 * The customer session, kept in localStorage (so it survives reloads and is shared by tabs) and separate from the
 * admin session. An expired or malformed session reads as absent.
 */
export const customerSessionStore = {
  get: readSession,
  set({ accessToken, expiresAt }: CustomerSession) {
    signedOut = false
    rejected = false
    writeStoredSession(JSON.stringify({ accessToken, expiresAt }))
    notify()
  },
  /** Ends the session on the customer's request. */
  signOut() {
    signedOut = true
    rejected = false
    clearStoredSession()
    notify()
  },
  /** True after `signOut()` in this tab until the next sign-in: no "sign in again" redirect is needed. */
  wasSignedOut: () => signedOut,
  /** Ends the session holding `token` because the backend no longer accepts it (401). */
  reject(token: string) {
    const raw = readStoredSession()
    if (raw === null || parseSession(raw)?.accessToken !== token) return
    rejected = true
    clearStoredSession()
    notify()
  },
  /** True after `reject()` until the next sign-in or sign-out: the customer should be asked to sign in again. */
  wasRejected: () => rejected,
  /** Clears the session; with `expectedToken`, only if that token is still the stored one. */
  clear(expectedToken?: string) {
    const raw = readStoredSession()
    if (raw === null) return
    if (expectedToken !== undefined && parseSession(raw)?.accessToken !== expectedToken) return
    clearStoredSession()
    notify()
  },
}

export function useCustomerSession(): CustomerSession | null {
  return useSyncExternalStore(subscribe, readSession, () => null)
}
