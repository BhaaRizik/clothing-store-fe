import { describe, expect, it, vi } from 'vitest'
import { createSessionValueStore } from './sessionValueStore'

describe('createSessionValueStore', () => {
  it('stores values per id under its prefix in sessionStorage', () => {
    const store = createSessionValueStore('test.token')
    store.write('a', 'token-a')
    store.write('b', 'token-b')

    expect(store.read('a')).toBe('token-a')
    expect(sessionStorage.getItem('test.token.b')).toBe('token-b')
    expect(store.read('missing')).toBeNull()

    store.remove('a')
    expect(store.read('a')).toBeNull()
    expect(store.read('b')).toBe('token-b')
  })
})

describe('createSessionValueStore without sessionStorage', () => {
  it('keeps values in memory for this page when sessionStorage rejects writes', () => {
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError')
    })
    const store = createSessionValueStore('test.blocked')
    store.write('a', 'token-a')

    expect(store.read('a')).toBe('token-a')
    store.remove('a')
    expect(store.read('a')).toBeNull()
    setItem.mockRestore()
  })
})
