import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { adminSessionStore } from '@/features/admin'
import { ADMIN_SESSION_STORAGE_KEY } from '@/features/admin/utils/adminSessionStorage'
import { CUSTOMER_SESSION_STORAGE_KEY } from '../utils/customerSessionStorage'
import { customerSessionStore, useCustomerSession } from './customerSessionStore'

const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString()

const blockStorage = () => {
  const blocked = () => {
    throw new DOMException('The operation is insecure.', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)
}

/** What another tab writing localStorage looks like to this tab. */
const otherTabWrites = (value: string | null) => {
  if (value === null) localStorage.removeItem(CUSTOMER_SESSION_STORAGE_KEY)
  else localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, value)
  window.dispatchEvent(new StorageEvent('storage', { key: CUSTOMER_SESSION_STORAGE_KEY, newValue: value }))
}

describe('customerSessionStore', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    customerSessionStore.clear()
    adminSessionStore.clear()
  })

  it('persists the token and expiry in localStorage under its own key, apart from the admin session', () => {
    const session = { accessToken: 'token-1', expiresAt: inOneHour() }
    customerSessionStore.set(session)

    expect(customerSessionStore.get()).toEqual(session)
    expect(JSON.parse(localStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY) ?? 'null')).toEqual(session)
    expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull()
    expect(adminSessionStore.get()).toBeNull()

    adminSessionStore.set({ accessToken: 'admin-token', expiresAt: inOneHour() })
    customerSessionStore.clear()
    expect(adminSessionStore.get()?.accessToken).toBe('admin-token')
    expect(localStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('reads a stored session after a reload (it is read from storage, not memory)', () => {
    localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, JSON.stringify({ accessToken: 'stored', expiresAt: inOneHour() }))
    expect(customerSessionStore.get()?.accessToken).toBe('stored')
  })

  it('reads expired or malformed stored sessions as absent', () => {
    localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, JSON.stringify({ accessToken: 't', expiresAt: '2000-01-01T00:00:00Z' }))
    expect(customerSessionStore.get()).toBeNull()
    localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, '{not json')
    expect(customerSessionStore.get()).toBeNull()
    localStorage.setItem(CUSTOMER_SESSION_STORAGE_KEY, JSON.stringify({ accessToken: '', expiresAt: inOneHour() }))
    expect(customerSessionStore.get()).toBeNull()
  })

  it('reads the session as absent once expiresAt is reached', () => {
    vi.useFakeTimers({ now: new Date('2026-12-10T10:00:00Z') })
    customerSessionStore.set({ accessToken: 'token-1', expiresAt: '2026-12-10T10:30:00Z' })
    expect(customerSessionStore.get()?.accessToken).toBe('token-1')
    vi.setSystemTime(new Date('2026-12-10T10:30:00Z'))
    expect(customerSessionStore.get()).toBeNull()
  })

  it('clears the session at expiresAt while subscribed', () => {
    vi.useFakeTimers({ now: new Date('2026-12-10T10:00:00Z') })
    customerSessionStore.set({ accessToken: 'token-1', expiresAt: '2026-12-10T10:00:30Z' })
    const { result } = renderHook(() => useCustomerSession())
    expect(result.current?.accessToken).toBe('token-1')

    act(() => vi.advanceTimersByTime(29_999))
    expect(result.current?.accessToken).toBe('token-1')
    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBeNull()
    expect(localStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('follows sign-in and sign-out in other tabs through the storage event', () => {
    const { result } = renderHook(() => useCustomerSession())
    expect(result.current).toBeNull()

    act(() => otherTabWrites(JSON.stringify({ accessToken: 'from-other-tab', expiresAt: inOneHour() })))
    expect(result.current?.accessToken).toBe('from-other-tab')

    act(() => otherTabWrites(null))
    expect(result.current).toBeNull()
  })

  it('signs out: removes the stored session and remembers it was on purpose until the next sign-in', () => {
    const { result } = renderHook(() => useCustomerSession())
    act(() => customerSessionStore.set({ accessToken: 'token-1', expiresAt: inOneHour() }))
    expect(customerSessionStore.wasSignedOut()).toBe(false)

    act(() => customerSessionStore.signOut())
    expect(result.current).toBeNull()
    expect(localStorage.getItem(CUSTOMER_SESSION_STORAGE_KEY)).toBeNull()
    expect(customerSessionStore.wasSignedOut()).toBe(true)

    act(() => customerSessionStore.set({ accessToken: 'token-2', expiresAt: inOneHour() }))
    expect(customerSessionStore.wasSignedOut()).toBe(false)
  })

  it('clears only the expected token when one is given', () => {
    customerSessionStore.set({ accessToken: 'token-2', expiresAt: inOneHour() })
    customerSessionStore.clear('token-1')
    expect(customerSessionStore.get()?.accessToken).toBe('token-2')
    customerSessionStore.clear('token-2')
    expect(customerSessionStore.get()).toBeNull()
  })

  it('keeps the session in memory for this page when storage throws', () => {
    blockStorage()
    expect(customerSessionStore.get()).toBeNull()
    expect(() => customerSessionStore.set({ accessToken: 'token-1', expiresAt: inOneHour() })).not.toThrow()
    expect(customerSessionStore.get()?.accessToken).toBe('token-1')
    expect(() => customerSessionStore.clear()).not.toThrow()
    expect(customerSessionStore.get()).toBeNull()
  })
})
