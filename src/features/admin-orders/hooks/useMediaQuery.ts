import { useCallback, useSyncExternalStore } from 'react'

const supportsMatchMedia = () => typeof window !== 'undefined' && typeof window.matchMedia === 'function'

/** Whether `query` matches now (re-renders when that changes). Without `matchMedia` support, `fallback` is used. */
export function useMediaQuery(query: string, fallback: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      if (!supportsMatchMedia()) return () => {}
      const list = window.matchMedia(query)
      list.addEventListener('change', onChange)
      return () => list.removeEventListener('change', onChange)
    },
    [query],
  )
  const getSnapshot = () => (supportsMatchMedia() ? window.matchMedia(query).matches : fallback)
  return useSyncExternalStore(subscribe, getSnapshot, () => fallback)
}
