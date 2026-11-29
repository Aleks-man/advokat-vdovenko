import { attorney } from '@/data/attorney'

export const routes = {
  home: { path: '/', label: 'Главная', title: attorney.profession },
  practice: { path: '/уголовная-защита', label: 'Уголовная защита', title: 'Уголовная защита' },
  about: { path: '/обо-мне', label: 'Обо мне', title: 'Обо мне' },
  contacts: { path: '/контакты', label: 'Контакты', title: 'Контакты' },
} as const

export const navigation = Object.values(routes)

export const legacyRoutes = [
  { path: '/practice', to: routes.practice.path },
  { path: '/about', to: routes.about.path },
  { path: '/contacts', to: routes.contacts.path },
  { path: '/approach', to: routes.about.path },
] as const
