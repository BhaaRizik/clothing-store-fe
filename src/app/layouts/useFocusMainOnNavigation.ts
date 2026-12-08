import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'

/** Moves focus to <main> after client-side navigation so screen-reader users hear the new page. */
export function useFocusMainOnNavigation() {
  const { pathname } = useLocation()
  const mainRef = useRef<HTMLElement>(null)
  const previousPathname = useRef(pathname)

  useEffect(() => {
    if (previousPathname.current === pathname) return
    previousPathname.current = pathname
    mainRef.current?.focus({ preventScroll: true })
  }, [pathname])

  return mainRef
}
