import type { Ref } from 'react'
import { Link, matchRoutes, useLocation } from 'react-router-dom'
import { Phone } from 'lucide-react'
import { MessengerLinks } from '@/components/contact/MessengerLinks/MessengerLinks'
import { site } from '@/data/site'
import { navigation } from '@/app/routes'
import { contactLinks } from '@/data/contacts'
import './HeaderNavigation.css'

type HeaderNavigationProps = {
  open: boolean
  navigationRef: Ref<HTMLElement>
  close: () => void
}

export function HeaderNavigation({ open, navigationRef, close }: HeaderNavigationProps) {
  const { pathname } = useLocation()
  const activePath = matchRoutes(navigation, pathname)?.[0]?.route.path
  return (
    <nav
      ref={navigationRef}
      id="main-navigation"
      className={`navigation ${open ? 'is-open' : ''}`}
      aria-label="Основная навигация"
    >
      <div className="navigation-panel">
        <div className="navigation-links">
          {navigation.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={activePath === item.path ? 'active' : undefined}
              aria-current={activePath === item.path ? 'page' : undefined}
              onClick={close}
            >
              {item.label}
            </Link>
          ))}
          <span className="navigation-indicator" aria-hidden="true" />
          <div className="navigation-contacts">
            <a
              className="navigation-phone"
              href={contactLinks.phone}
              aria-label={`Позвонить: ${site.phone}`}
            >
              <Phone size={18} aria-hidden="true" />
              {site.phone}
            </a>
            <MessengerLinks />
          </div>
        </div>
      </div>
    </nav>
  )
}
