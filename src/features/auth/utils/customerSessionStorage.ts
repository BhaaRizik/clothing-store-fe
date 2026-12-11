import type { CustomerSession } from '../types/auth'

export const CUSTOMER_SESSION_STORAGE_KEY = 'clothing-store.customerSession'

// Fallback when localStorage is unavailable (blocked, quota): the session lives for this page only.
let memoryValue: string | null = null
let useMemory = false

function storage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

/** The stored session as raw JSON (null when absent). */
export function readStoredSession(): string | null {
  if (useMemory) return memoryValue
  try {
    return storage()?.getItem(CUSTOMER_SESSION_STORAGE_KEY) ?? null
  } catch {
    useMemory = true
    return memoryValue
  }
}

export function writeStoredSession(value: string): void {
  memoryValue = value
  try {
    const store = storage()
    if (!store) throw new Error('localStorage unavailable')
    store.setItem(CUSTOMER_SESSION_STORAGE_KEY, value)
    useMemory = false
  } catch {
    useMemory = true
  }
}

export function clearStoredSession(): void {
  memoryValue = null
  // Storage is retried on the next read.
  useMemory = false
  try {
    storage()?.removeItem(CUSTOMER_SESSION_STORAGE_KEY)
  } catch {
    // Nothing persisted to remove.
  }
}

/** Parses stored JSON into a session; anything malformed reads as no session. */
export function parseSession(raw: string | null): CustomerSession | null {
  if (!raw) return null
  try {
    const value: unknown = JSON.parse(raw)
    if (typeof value !== 'object' || value === null) return null
    const { accessToken, expiresAt } = value as Record<string, unknown>
    if (typeof accessToken !== 'string' || accessToken === '' || typeof expiresAt !== 'string') return null
    return Number.isNaN(Date.parse(expiresAt)) ? null : { accessToken, expiresAt }
  } catch {
    return null
  }
}

/** True once `expiresAt` has been reached. */
export const isSessionExpired = (session: CustomerSession, now: number = Date.now()): boolean =>
  Date.parse(session.expiresAt) <= now
