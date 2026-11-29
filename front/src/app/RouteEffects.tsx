import { routes } from '@/app/routes'
import { attorney } from '@/data/attorney'
import { useEffect } from 'react'
import { matchRoutes, useLocation } from 'react-router-dom'
export function RouteEffects() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    const route = matchRoutes(Object.values(routes), pathname)?.[0]?.route
    document.title = `${route?.title ?? 'Страница не найдена'} · ${attorney.name}`
    if (hash) {
      document.getElementById(hash.slice(1))?.scrollIntoView()
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' })
      document.getElementById('main-content')?.focus({ preventScroll: true })
    }
  }, [pathname, hash])
  return null
}
