// Each token the app sees gets a small number of its own, so customer query keys are scoped to the session that
// loaded them without putting the token itself into the cache keys.
const scopes = new Map<string, number>()
let lastScope = 0

/** The cache scope of a customer session: the same for one token, different for every other token; 0 without one. */
export function customerScope(accessToken: string | null): number {
  if (accessToken === null) return 0
  let scope = scopes.get(accessToken)
  if (scope === undefined) {
    scope = ++lastScope
    scopes.set(accessToken, scope)
  }
  return scope
}

/**
 * Every query holding a customer's data lives under `all` (signing out removes them in one call) and under the
 * session's scope, so data loaded with one customer's token is never read under another session.
 */
export const customerKeys = {
  all: ['customer'] as const,
  session: (accessToken: string | null) => [...customerKeys.all, customerScope(accessToken)] as const,
  me: (accessToken: string | null) => [...customerKeys.session(accessToken), 'me'] as const,
}
