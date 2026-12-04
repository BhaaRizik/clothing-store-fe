import { act, renderHook } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ADMIN_SESSION_STORAGE_KEY } from '../utils/adminSessionStorage'
import { adminSessionStore, useAdminSession } from './adminSessionStore'

const HOUR = 60 * 60 * 1000
const inOneHour = () => new Date(Date.now() + HOUR).toISOString()

const blockStorage = () => {
  const blocked = () => {
    throw new DOMException('The operation is insecure.', 'SecurityError')
  }
  vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked)
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked)
  vi.spyOn(Storage.prototype, 'removeItem').mockImplementation(blocked)
}

describe('adminSessionStore', () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
    adminSessionStore.clear()
  })

  it('keeps the token and expiry in sessionStorage under one key, never in localStorage', () => {
    const session = { accessToken: 'token-1', expiresAt: inOneHour() }
    adminSessionStore.set(session)

    expect(adminSessionStore.get()).toEqual(session)
    expect(JSON.parse(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY) ?? 'null')).toEqual(session)
    expect(localStorage.length).toBe(0)

    adminSessionStore.clear()
    expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull()
    expect(adminSessionStore.get()).toBeNull()
  })

  it('reads a session as absent once it has expired', () => {
    vi.useFakeTimers({ now: new Date('2026-11-30T10:00:00Z') })
    adminSessionStore.set({ accessToken: 'token-1', expiresAt: '2026-11-30T10:30:00Z' })
    expect(adminSessionStore.get()?.accessToken).toBe('token-1')

    vi.setSystemTime(new Date('2026-11-30T10:30:00Z'))
    expect(adminSessionStore.get()).toBeNull()
  })

  it('reads an already expired or malformed stored session as absent', () => {
    sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify({ accessToken: 't', expiresAt: '2000-01-01T00:00:00Z' }))
    expect(adminSessionStore.get()).toBeNull()
    sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, '{not json')
    expect(adminSessionStore.get()).toBeNull()
    sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify({ accessToken: 't', expiresAt: 'tomorrow' }))
    expect(adminSessionStore.get()).toBeNull()
    sessionStorage.setItem(ADMIN_SESSION_STORAGE_KEY, JSON.stringify({ expiresAt: inOneHour() }))
    expect(adminSessionStore.get()).toBeNull()
  })

  it('clears only the expected token when one is given', () => {
    adminSessionStore.set({ accessToken: 'token-2', expiresAt: inOneHour() })
    adminSessionStore.clear('token-1')
    expect(adminSessionStore.get()?.accessToken).toBe('token-2')
    adminSessionStore.clear('token-2')
    expect(adminSessionStore.get()).toBeNull()
  })

  it('keeps the session in memory for this page when storage throws', () => {
    blockStorage()

    expect(adminSessionStore.get()).toBeNull()
    expect(() => adminSessionStore.set({ accessToken: 'token-1', expiresAt: inOneHour() })).not.toThrow()
    expect(adminSessionStore.get()?.accessToken).toBe('token-1')
    expect(() => adminSessionStore.clear()).not.toThrow()
    expect(adminSessionStore.get()).toBeNull()
  })

  it('ends the session at expiresAt while subscribed, without any request', () => {
    vi.useFakeTimers({ now: new Date('2026-11-30T10:00:00Z') })
    adminSessionStore.set({ accessToken: 'token-1', expiresAt: '2026-11-30T10:00:30Z' })
    const { result } = renderHook(() => useAdminSession())
    expect(result.current?.accessToken).toBe('token-1')

    act(() => vi.advanceTimersByTime(29_999))
    expect(result.current?.accessToken).toBe('token-1')

    act(() => vi.advanceTimersByTime(1))
    expect(result.current).toBeNull()
    expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toBeNull()
  })

  it('re-arms the expiry for a newer session and stops when nothing is subscribed', () => {
    vi.useFakeTimers({ now: new Date('2026-11-30T10:00:00Z') })
    const { result, unmount } = renderHook(() => useAdminSession())
    act(() => adminSessionStore.set({ accessToken: 'token-1', expiresAt: '2026-11-30T10:00:10Z' }))
    act(() => adminSessionStore.set({ accessToken: 'token-2', expiresAt: '2026-11-30T10:01:00Z' }))

    act(() => vi.advanceTimersByTime(10_000))
    expect(result.current?.accessToken).toBe('token-2')
    act(() => vi.advanceTimersByTime(50_000))
    expect(result.current).toBeNull()

    act(() => adminSessionStore.set({ accessToken: 'token-3', expiresAt: '2026-11-30T10:02:00Z' }))
    unmount()
    act(() => vi.advanceTimersByTime(120_000))
    // No subscriber, no timer: the stored value is left alone (it still reads as absent once expired).
    expect(sessionStorage.getItem(ADMIN_SESSION_STORAGE_KEY)).toContain('token-3')
    expect(adminSessionStore.get()).toBeNull()
  })

  it('notifies subscribers with a stable snapshot', () => {
    const { result } = renderHook(() => useAdminSession())
    expect(result.current).toBeNull()

    act(() => adminSessionStore.set({ accessToken: 'token-1', expiresAt: inOneHour() }))
    const first = result.current
    expect(first?.accessToken).toBe('token-1')
    expect(adminSessionStore.get()).toBe(first)

    act(() => adminSessionStore.clear())
    expect(result.current).toBeNull()
  })
})
