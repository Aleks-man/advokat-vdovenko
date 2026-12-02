import { routes, legacyRoutes } from '@/app/routes'
import { PageScrollbar } from '@/components/layout/PageScrollbar/PageScrollbar'
import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Header } from '@/components/layout/Header/Header'
import { Footer } from '@/components/layout/Footer/Footer'
import { Home } from '@/pages/Home/Home'
import { Practice } from '@/pages/Practice/Practice'
import { AboutPage } from '@/pages/About/About'
import { Contacts } from '@/pages/Contacts/Contacts'
import { NotFound } from '@/pages/NotFound/NotFound'
import { RouteEffects } from './RouteEffects'
export function App() {
  return (
    <>
      <a href="#main-content" className="skip-link">
        Перейти к содержимому
      </a>
      <Header />
      <RouteEffects />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path={routes.home.path} element={<Home />} />
          <Route path={routes.practice.path} element={<Practice />} />
          <Route path={routes.about.path} element={<AboutPage />} />
          {legacyRoutes.map((route) => (
            <Route key={route.path} path={route.path} element={<LegacyRedirect to={route.to} />} />
          ))}
          <Route path={routes.contacts.path} element={<Contacts />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <PageScrollbar />
      </main>
      <Footer />
    </>
  )
}

function LegacyRedirect({ to }: { to: string }) {
  const { search, hash } = useLocation()
  return <Navigate to={{ pathname: to, search, hash }} replace />
}
