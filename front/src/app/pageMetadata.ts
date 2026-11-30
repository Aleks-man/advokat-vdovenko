import { identity } from '../data/identity'

type Page = { path: string; title: string; description: string }

export function getPageMetadata(page: Page | undefined, origin: string) {
  const title = `${page?.title ?? 'Страница не найдена'} · ${identity.name}`
  const description =
    page?.description ?? 'Страница не найдена. Перейдите на главную страницу сайта.'
  const canonical = page ? new URL(page.path, origin).href : undefined
  const image = new URL('/social-preview.png', origin).href
  const imageAlt = `${identity.name} — ${identity.profession.toLocaleLowerCase('ru-RU')}`

  return {
    title,
    canonical,
    tags: [
      { attribute: 'name', name: 'description', content: description },
      { attribute: 'property', name: 'og:type', content: 'website' },
      { attribute: 'property', name: 'og:locale', content: 'ru_RU' },
      { attribute: 'property', name: 'og:site_name', content: identity.name },
      { attribute: 'property', name: 'og:title', content: title },
      { attribute: 'property', name: 'og:description', content: description },
      { attribute: 'property', name: 'og:image', content: image },
      { attribute: 'property', name: 'og:image:type', content: 'image/png' },
      { attribute: 'property', name: 'og:image:width', content: '1200' },
      { attribute: 'property', name: 'og:image:height', content: '630' },
      { attribute: 'property', name: 'og:image:alt', content: imageAlt },
      { attribute: 'name', name: 'twitter:card', content: 'summary_large_image' },
      { attribute: 'name', name: 'twitter:title', content: title },
      { attribute: 'name', name: 'twitter:description', content: description },
      { attribute: 'name', name: 'twitter:image', content: image },
      { attribute: 'name', name: 'twitter:image:alt', content: imageAlt },
      ...(canonical ? [{ attribute: 'property', name: 'og:url', content: canonical }] : []),
    ],
  }
}

export function updatePageMetadata(page: Page | undefined) {
  const metadata = getPageMetadata(page, import.meta.env.VITE_SITE_ORIGIN)
  document.title = metadata.title
  for (const tag of metadata.tags) {
    let element = document.querySelector<HTMLMetaElement>(`meta[${tag.attribute}="${tag.name}"]`)
    if (!element) {
      element = document.createElement('meta')
      element.setAttribute(tag.attribute, tag.name)
      document.head.append(element)
    }
    element.content = tag.content
  }
  let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]')
  if (metadata.canonical) {
    if (!canonical) {
      canonical = document.createElement('link')
      canonical.rel = 'canonical'
      document.head.append(canonical)
    }
    canonical.href = metadata.canonical
  } else {
    canonical?.remove()
    document.querySelector('meta[property="og:url"]')?.remove()
  }
}
