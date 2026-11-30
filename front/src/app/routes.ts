import { identity } from '../data/identity'

export const routes = {
  home: {
    path: '/',
    label: 'Главная',
    title: identity.profession,
    description:
      'Константин Вдовенко — адвокат по уголовным делам в Симферополе и Крыму. Направления защиты, порядок работы и способы связи.',
  },
  practice: {
    path: '/уголовная-защита',
    label: 'Уголовная защита',
    title: 'Уголовная защита',
    description:
      'Помощь по уголовным делам на стадии проверки, следствия, суда и обжалования. Направления защиты и полезные заметки перед обращением.',
  },
  about: {
    path: '/обо-мне',
    label: 'Обо мне',
    title: 'Обо мне',
    description:
      'Константин Вдовенко: образование, уголовная практика с 2014 года, подход к работе и ответы на вопросы перед первым обращением.',
  },
  contacts: {
    path: '/контакты',
    label: 'Контакты',
    title: 'Контакты',
    description:
      'Как связаться с адвокатом Константином Вдовенко: телефон, мессенджеры, электронная почта и адрес приёма в Симферополе.',
  },
} as const

export const navigation = Object.values(routes)

export const legacyRoutes = [
  { path: '/practice', to: routes.practice.path },
  { path: '/about', to: routes.about.path },
  { path: '/contacts', to: routes.contacts.path },
  { path: '/approach', to: routes.about.path },
] as const
