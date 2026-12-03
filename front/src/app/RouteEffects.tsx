import { routes, legacyRoutes } from '@/app/routes'
import { updatePageMetadata } from './pageMetadata'
import { useEffect, useRef } from 'react'
import { matchRoutes, useLocation } from 'react-router-dom'
export function RouteEffects() {
  const { pathname, hash, key } = useLocation()
  const previousLocation = useRef<{ pathname: string; hash: string } | null>(null)
  useEffect(() => {
    const route = matchRoutes(Object.values(routes), pathname)?.[0]?.route
    if (!route && matchRoutes([...legacyRoutes], pathname)) return
    const locationChanged =
      previousLocation.current !== null &&
      (previousLocation.current.pathname !== pathname || previousLocation.current.hash !== hash)
    previousLocation.current = { pathname, hash }
    updatePageMetadata(route)
    if (hash) {
      const target = document.getElementById(hash.slice(1))
      if (target) {
        const focusTarget = target.hasAttribute('tabindex')
          ? target
          : (target.querySelector<HTMLElement>('h1, h2, h3') ?? target)
        if (focusTarget.tabIndex < 0 && !focusTarget.hasAttribute('tabindex')) {
          focusTarget.tabIndex = -1
        }
        target.scrollIntoView()
        focusTarget.focus({ preventScroll: true })
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (locationChanged) {
        document.getElementById('main-content')?.focus({ preventScroll: true })
      }
    }
  }, [pathname, hash, key])
  return null
}
