import { routes, legacyRoutes } from '@/app/routes'
import { attorney } from '@/data/attorney'
import { useEffect, useRef } from 'react'
import { matchRoutes, useLocation } from 'react-router-dom'
export function RouteEffects() {
  const { pathname, hash } = useLocation()
  const previousLocation = useRef<{ pathname: string; hash: string } | null>(null)
  useEffect(() => {
    const route = matchRoutes(Object.values(routes), pathname)?.[0]?.route
    if (!route && matchRoutes([...legacyRoutes], pathname)) return
    const locationChanged =
      previousLocation.current !== null &&
      (previousLocation.current.pathname !== pathname || previousLocation.current.hash !== hash)
    previousLocation.current = { pathname, hash }
    document.title = `${route?.title ?? 'Страница не найдена'} · ${attorney.name}`
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      if (locationChanged) {
        document.getElementById('main-content')?.focus({ preventScroll: true })
      }
    }
  }, [pathname, hash])
  return null
}
