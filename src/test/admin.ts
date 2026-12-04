import { adminSessionStore, type AdminProfile } from '@/features/admin'
import { problem, type Reply } from './fakeBackend'

export const ADMIN_TOKEN = 'admin-token-1'
export const ADMIN_EMAIL = 'admin@store.example'

export const adminProfile: AdminProfile = { id: 'admin-1', email: ADMIN_EMAIL, role: 'ADMIN' }

export const inOneHour = () => new Date(Date.now() + 60 * 60 * 1000).toISOString()

/** Stores a valid admin session, as after signing in. */
export const signInAdmin = (accessToken = ADMIN_TOKEN) => adminSessionStore.set({ accessToken, expiresAt: inOneHour() })

/** The backend's 429 for too many sign-in attempts. */
export const tooManyAttempts = (retryAfterSeconds: number): Reply => {
  const reply = problem(429, 'TOO_MANY_LOGIN_ATTEMPTS')
  return { ...reply, body: { ...(reply.body as object), retryAfterSeconds } }
}
