export type AdminLoginRequest = {
  email: string
  password: string
}

/** `POST /auth/admin/login` 200 response. `expiresAt` is an ISO-8601 instant. */
export type AdminTokenResponse = {
  accessToken: string
  tokenType: 'Bearer'
  expiresAt: string
}

/** `GET /admin/me` 200 response. */
export type AdminProfile = {
  id: string
  email: string
  role: 'ADMIN'
}

/** The signed-in admin's credentials, kept for this browser tab only. */
export type AdminSession = {
  accessToken: string
  expiresAt: string
}
