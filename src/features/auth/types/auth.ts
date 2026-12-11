export type CustomerLoginRequest = {
  email: string
  password: string
}

export type CustomerRegisterRequest = {
  fullName: string
  email: string
  password: string
  phone?: string
}

/** `POST /auth/customer/register` 201 and `POST /auth/customer/login` 200 response. `expiresAt` is an ISO-8601 instant. */
export type CustomerTokenResponse = {
  accessToken: string
  tokenType: 'Bearer'
  expiresAt: string
}

/** `GET /account/me` 200 response. */
export type CustomerProfile = {
  fullName: string
  email: string
  phone: string | null
}

/** The signed-in customer's credentials, kept in this browser (shared by its tabs) until `expiresAt`. */
export type CustomerSession = {
  accessToken: string
  expiresAt: string
}
