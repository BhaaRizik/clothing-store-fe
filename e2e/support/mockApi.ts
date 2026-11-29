import type { Page, Route } from '@playwright/test'

type Json = Record<string, unknown> | unknown[]

/** Response per API path (after `/api/v1`), e.g. `'/categories'` or `'GET /products'`. */
export type ApiMocks = Record<string, Json | ((route: Route) => Promise<void>)>

const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, POST, PATCH, DELETE, OPTIONS',
}

/**
 * Fulfils a mocked API request with JSON (the API runs on another origin, so CORS headers are included).
 * With `contentLanguage`, the response is marked as localized the way the backend does it.
 */
export const json = (route: Route, body: Json, status = 200, contentLanguage?: string) =>
  route.fulfill({
    status,
    contentType: 'application/json',
    headers: contentLanguage ? { ...CORS_HEADERS, 'content-language': contentLanguage, vary: 'Accept-Language' } : CORS_HEADERS,
    body: JSON.stringify(body),
  })

/**
 * Mocks every `/api/v1/**` request; the real backend is never contacted. Keys are matched as `METHOD /path`
 * first, then `/path`. Unmocked requests get a 404 problem response so a missing mock is visible, not hanging.
 */
export async function mockApi(page: Page, mocks: ApiMocks): Promise<void> {
  await page.route('**/api/v1/**', async (route) => {
    const request = route.request()
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS_HEADERS })

    const path = new URL(request.url()).pathname.replace(/^.*\/api\/v1/, '')
    const mock = mocks[`${request.method()} ${path}`] ?? mocks[path]
    if (typeof mock === 'function') return mock(route)
    if (mock !== undefined) return json(route, mock)
    return json(route, { status: 404, code: 'NOT_MOCKED', detail: `No mock for ${request.method()} ${path}` }, 404)
  })
}
