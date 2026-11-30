import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { matchRoutes } from 'react-router-dom'
import type { Plugin } from 'vite'
import { routes, legacyRoutes } from '../src/app/routes'
import { getPageMetadata } from '../src/app/pageMetadata'

const marker = /<!-- page-metadata:start -->[\s\S]*?<!-- page-metadata:end -->/

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;',
    }
    return entities[character]
  })
}

function renderMetadata(html: string, page: (typeof routes)[keyof typeof routes], origin: string) {
  const metadata = getPageMetadata(page, origin)
  const tags = metadata.tags.map(
    (tag) =>
      '<meta ' + tag.attribute + '="' + tag.name + '" content="' + escapeHtml(tag.content) + '" />',
  )
  const head = [
    '<!-- page-metadata:start -->',
    '<title>' + escapeHtml(metadata.title) + '</title>',
    ...tags,
    '<link rel="canonical" href="' + escapeHtml(metadata.canonical!) + '" />',
    '<!-- page-metadata:end -->',
  ].join('\n    ')
  if (!marker.test(html)) throw new Error('Missing page metadata markers in index.html')
  return html.replace(marker, () => head)
}

function resolvePage(pathname: string) {
  const page = matchRoutes(Object.values(routes), pathname)?.[0]?.route
  const legacy = matchRoutes([...legacyRoutes], pathname)?.[0]?.route
  return page ?? Object.values(routes).find((route) => route.path === legacy?.to)
}

export function pageMetadataPlugin(origin: string): Plugin {
  let outDir = ''
  return {
    name: 'page-metadata',
    enforce: 'post',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
    },
    transformIndexHtml: {
      order: 'post',
      handler(html, context) {
        const pathname = context.originalUrl ?? context.path
        return renderMetadata(html, resolvePage(pathname) ?? routes.home, origin)
      },
    },
    configurePreviewServer(server) {
      server.middlewares.use((request, _response, next) => {
        const url = new URL(request.url ?? '/', origin)
        const page = resolvePage(url.pathname)
        if (page) {
          url.pathname = (page.path === '/' ? '' : page.path) + '/index.html'
          request.url = url.pathname + url.search
        }
        next()
      })
    },
    async writeBundle() {
      const html = await readFile(resolve(outDir, 'index.html'), 'utf8')
      await Promise.all(
        Object.values(routes)
          .filter((page) => page.path !== '/')
          .map(async (page) => {
            const directory = resolve(outDir, page.path.slice(1))
            await mkdir(directory, { recursive: true })
            await writeFile(resolve(directory, 'index.html'), renderMetadata(html, page, origin))
          }),
      )
    },
  }
}
