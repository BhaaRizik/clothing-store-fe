import axios from 'axios'
import { currentLanguage } from '@/shared/i18n/i18n'
import { toApiError } from './apiError'
import { ACCEPT_LANGUAGE_HEADER } from './contentLanguage'

const apiOrigin = (import.meta.env.VITE_API_BASE_URL ?? '').replace(/\/+$/, '')

/** The single Axios instance for the app. Errors are always rejected as `ApiError`. */
export const httpClient = axios.create({
  baseURL: `${apiOrigin}/api/v1`,
  timeout: 15_000,
  headers: { Accept: 'application/json, application/problem+json' },
  // Arrays are sent as repeated keys (`sizes=M&sizes=L`), the form the backend binds to a list; not `sizes[]=M`.
  paramsSerializer: { indexes: null },
})

// Catalog text (names, descriptions, alt text, colors, promotions, cart lines) comes back in the requested language.
// Services set the language of their operation explicitly; any other request falls back to the current UI language.
httpClient.interceptors.request.use((config) => {
  if (!config.headers.has(ACCEPT_LANGUAGE_HEADER)) config.headers.set(ACCEPT_LANGUAGE_HEADER, currentLanguage())
  return config
})

httpClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => Promise.reject(toApiError(error)),
)
