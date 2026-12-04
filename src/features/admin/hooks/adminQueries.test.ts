import { afterEach, describe, expect, it } from 'vitest'
import { ApiError } from '@/shared/api/apiError'
import { inOneHour } from '@/test/admin'
import { withAdminSession } from './adminQueries'
import { adminSessionStore } from './adminSessionStore'

const apiError = (status: number, code: string) => new ApiError({ status, code, message: code })
const failWith = (error: unknown) => () => Promise.reject(error)

describe('withAdminSession', () => {
  afterEach(() => adminSessionStore.clear())

  it('passes the token to the call and returns its result', async () => {
    adminSessionStore.set({ accessToken: 'token-1', expiresAt: inOneHour() })
    await expect(withAdminSession('token-1', (token) => Promise.resolve(`used ${token}`))).resolves.toBe('used token-1')
    expect(adminSessionStore.get()?.accessToken).toBe('token-1')
  })

  it('ends the session holding the rejected token on 401', async () => {
    adminSessionStore.set({ accessToken: 'token-1', expiresAt: inOneHour() })
    const error = apiError(401, 'AUTHENTICATION_REQUIRED')

    await expect(withAdminSession('token-1', failWith(error))).rejects.toBe(error)
    expect(adminSessionStore.get()).toBeNull()
  })

  it.each([
    [403, 'ACCESS_DENIED'],
    [500, 'INTERNAL_ERROR'],
    [0, 'NETWORK_ERROR'],
  ])('keeps the session on %i %s', async (status, code) => {
    adminSessionStore.set({ accessToken: 'token-1', expiresAt: inOneHour() })
    const error = apiError(status, code)

    await expect(withAdminSession('token-1', failWith(error))).rejects.toBe(error)
    expect(adminSessionStore.get()?.accessToken).toBe('token-1')
  })

  it('does not end a newer session when a late 401 arrives for an old token', async () => {
    adminSessionStore.set({ accessToken: 'old-token', expiresAt: inOneHour() })
    let rejectOld!: (error: unknown) => void
    const pending = withAdminSession('old-token', () => new Promise((_, reject) => (rejectOld = reject)))

    adminSessionStore.set({ accessToken: 'new-token', expiresAt: inOneHour() })
    rejectOld(apiError(401, 'AUTHENTICATION_REQUIRED'))

    await expect(pending).rejects.toMatchObject({ status: 401 })
    expect(adminSessionStore.get()?.accessToken).toBe('new-token')
  })
})
