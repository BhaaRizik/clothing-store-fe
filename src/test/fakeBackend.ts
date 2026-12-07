import { AxiosError, AxiosHeaders, type AxiosAdapter, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'
import { onTestFinished } from 'vitest'
import { httpClient } from '@/shared/api/httpClient'
import type { Language } from '@/shared/i18n/language'
import { deferred } from './fixtures'

/** A text value per content language. */
export type Localized = Record<Language, string>

/** What the fake backend received: the request after the client's interceptors ran. */
export type SentRequest = {
  method: string
  url: string
  /** The raw Accept-Language header (null when missing). */
  acceptLanguage: string | null
  params: Record<string, unknown> | undefined
  body: unknown
  cartId: string | null
  /** The raw Authorization header (null when missing). */
  authorization: string | null
  /** The raw X-Checkout-Token header (null when missing). */
  checkoutToken: string | null
  /** The raw X-Order-Token header (null when missing). */
  orderToken: string | null
}

export type Reply = { status: number; body: unknown }

type RequestContext = { language: Language; request: SentRequest }

/** Answers `METHOD /path` (axios `url`, without the query string). */
export type Handler = (context: RequestContext) => Reply | Promise<Reply>

export const ok = (body: unknown): Reply => ({ status: 200, body })

export const problem = (status: number, code: string, extensions: Record<string, unknown> = {}): Reply => ({
  status,
  body: { type: 'about:blank', title: code, status, detail: code, code, ...extensions },
})

/** The content language the backend answers in: a supported Accept-Language, English otherwise. */
const contentLanguageOf = (header: string | null): Language => (header === 'he' || header === 'ar' ? header : 'en')

const parseBody = (data: unknown): unknown => {
  if (typeof data !== 'string' || data === '') return data ?? null
  try {
    return JSON.parse(data)
  } catch {
    return data
  }
}

type Hold = { route: string; gate: Promise<void> }

/**
 * A fake backend at the transport level: it replaces the adapter of the real `httpClient`, so services,
 * interceptors, query hooks and components all run unchanged. Responses can be held (`hold`) until released,
 * to switch the language while a request is in flight — no timers involved.
 */
export function installFakeBackend(routes: Record<string, Handler>) {
  const sent: SentRequest[] = []
  const holds: Hold[] = []

  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    const method = (config.method ?? 'get').toUpperCase()
    const url = config.url ?? ''
    const header = config.headers.get('Accept-Language')
    const cartIdHeader = config.headers.get('X-Cart-Id')
    const authorizationHeader = config.headers.get('Authorization')
    const checkoutTokenHeader = config.headers.get('X-Checkout-Token')
    const orderTokenHeader = config.headers.get('X-Order-Token')
    const request: SentRequest = {
      method,
      url,
      acceptLanguage: typeof header === 'string' ? header : null,
      params: config.params as Record<string, unknown> | undefined,
      body: parseBody(config.data),
      cartId: typeof cartIdHeader === 'string' ? cartIdHeader : null,
      authorization: typeof authorizationHeader === 'string' ? authorizationHeader : null,
      checkoutToken: typeof checkoutTokenHeader === 'string' ? checkoutTokenHeader : null,
      orderToken: typeof orderTokenHeader === 'string' ? orderTokenHeader : null,
    }
    sent.push(request)
    const route = `${method} ${url}`
    const holdIndex = holds.findIndex((hold) => hold.route === route)
    if (holdIndex >= 0) {
      const [hold] = holds.splice(holdIndex, 1)
      await hold?.gate
    }
    const handler = routes[route]
    const reply = handler ? await handler({ language: contentLanguageOf(request.acceptLanguage), request }) : problem(404, 'NOT_MOCKED')
    const response: AxiosResponse = {
      data: JSON.stringify(reply.body),
      status: reply.status,
      statusText: '',
      headers: new AxiosHeaders({
        'Content-Type': reply.status >= 400 ? 'application/problem+json' : 'application/json',
        'Content-Language': contentLanguageOf(request.acceptLanguage),
        Vary: 'Accept-Language',
      }),
      config,
      request: {},
    }
    if (config.validateStatus?.(reply.status) ?? true) return response
    throw new AxiosError(`Request failed with status code ${reply.status}`, AxiosError.ERR_BAD_RESPONSE, config, {}, response)
  }

  const original = httpClient.defaults.adapter
  httpClient.defaults.adapter = adapter
  onTestFinished(() => {
    httpClient.defaults.adapter = original
  })

  return {
    sent,
    /** Requests to `METHOD /path`, in order. */
    requestsTo: (route: string) => sent.filter((request) => `${request.method} ${request.url}` === route),
    /** Languages requested for `METHOD /path`, in order. */
    languagesOf: (route: string) =>
      sent.filter((request) => `${request.method} ${request.url}` === route).map((request) => request.acceptLanguage),
    /** Holds the next request to `METHOD /path` until `release()` is called. */
    hold(route: string) {
      const gate = deferred<void>()
      holds.push({ route, gate: gate.promise })
      return { release: () => gate.resolve() }
    },
  }
}
