/**
 * Short-lived string values kept for this browser tab (sessionStorage), one per id under a common prefix — e.g. the
 * access token of a payment or an order. Falls back to memory when sessionStorage is unavailable (blocked, quota),
 * so the value lives for this page only.
 */
export function createSessionValueStore(prefix: string) {
  const memory = new Map<string, string>()
  const keyOf = (id: string) => `${prefix}.${id}`

  function storage(): Storage | null {
    try {
      return window.sessionStorage
    } catch {
      return null
    }
  }

  return {
    read(id: string): string | null {
      try {
        const store = storage()
        if (store) return store.getItem(keyOf(id)) ?? memory.get(id) ?? null
      } catch {
        // Fall through to the in-memory copy.
      }
      return memory.get(id) ?? null
    },
    write(id: string, value: string): void {
      try {
        const store = storage()
        if (!store) throw new Error('sessionStorage unavailable')
        store.setItem(keyOf(id), value)
        memory.delete(id)
      } catch {
        memory.set(id, value)
      }
    },
    remove(id: string): void {
      memory.delete(id)
      try {
        storage()?.removeItem(keyOf(id))
      } catch {
        // Nothing persisted to remove.
      }
    },
  }
}
