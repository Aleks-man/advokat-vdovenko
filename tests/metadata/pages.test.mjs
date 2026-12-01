import { test } from 'node:test'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'

const dist = new URL('../../front/dist/', import.meta.url)
const pages = [
  ['/', 'Адвокат по уголовным делам'],
  ['/обо-мне', 'Обо мне'],
  ['/уголовная-защита', 'Уголовная защита'],
  ['/контакты', 'Контакты'],
]

function getMeta(html, key) {
  const matches = [...html.matchAll(/<meta\b[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => tag.includes(`name="${key}"`) || tag.includes(`property="${key}"`))
  assert.equal(matches.length, 1, `Expected one ${key} tag`)
  return matches[0].match(/content="([^"]*)"/)[1]
}

const descriptions = new Set()
for (const [path, title] of pages) {
  test(`built HTML contains metadata for ${path} without running React`, () => {
    const file = path === '/' ? 'index.html' : path.slice(1) + '/index.html'
    const html = readFileSync(new URL(file, dist), 'utf8')
    const fullTitle = `${title} · Константин Вдовенко`
    assert.ok(html.includes(`<title>${fullTitle}</title>`))
    assert.equal(getMeta(html, 'og:title'), fullTitle)
    const description = getMeta(html, 'description')
    assert.ok(description.length > 60)
    assert.ok(!descriptions.has(description), 'Each page needs its own description')
    descriptions.add(description)
    assert.equal(getMeta(html, 'og:description'), description)
    assert.equal(getMeta(html, 'twitter:description'), description)
    assert.equal(getMeta(html, 'twitter:card'), 'summary_large_image')
    const canonical = html.match(/<link rel="canonical" href="([^"]+)"/)[1]
    assert.equal(decodeURI(new URL(canonical).pathname), path)
    assert.equal(getMeta(html, 'og:url'), canonical)
    assert.equal(new URL(getMeta(html, 'og:image')).pathname, '/social-preview.png')
    assert.equal(new URL(getMeta(html, 'og:image')).origin, new URL(canonical).origin)
    assert.equal(getMeta(html, 'og:image:width'), '1200')
    assert.equal(getMeta(html, 'og:image:height'), '630')
    const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)]
    assert.ok(scripts.length > 0)
    for (const [, source] of scripts) assert.ok(existsSync(new URL(source.slice(1), dist)))
  })
}

test('built social preview is a 1200 by 630 PNG', () => {
  const png = readFileSync(new URL('social-preview.png', dist))
  assert.equal(png.subarray(0, 8).toString('hex'), '89504e470d0a1a0a')
  assert.equal(png.readUInt32BE(16), 1200)
  assert.equal(png.readUInt32BE(20), 630)
})

test('built error HTML has 404 metadata and no canonical URL', () => {
  const html = readFileSync(new URL('404.html', dist), 'utf8')
  assert.ok(html.includes('<title>Страница не найдена'))
  assert.ok(!html.includes('rel="canonical"'))
  assert.ok(!html.includes('property="og:url"'))
  assert.ok(getMeta(html, 'description').length > 0)
  const scripts = [...html.matchAll(/<script\b[^>]*src="([^"]+)"/g)]
  assert.ok(scripts.length > 0)
  for (const [, source] of scripts) assert.ok(existsSync(new URL(source.slice(1), dist)))
})

test('Vercel preserves page routes and returns 404 after checking static files', () => {
  const config = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'))
  // Match the percent-encoded pathname sent by the browser to the hosting router.
  const match = (path) => {
    const pathname = new URL(path, 'https://example.test').pathname
    return config.routes.find(
      (route) => route.src && new RegExp('^' + route.src + '$', 'i').test(pathname),
    )
  }
  const aliases = [
    ['/about', pages[1][0]],
    ['/practice', pages[2][0]],
    ['/contacts', pages[3][0]],
    ['/approach', pages[1][0]],
  ]
  for (const [path, target] of [...pages.slice(1).map(([path]) => [path, path]), ...aliases]) {
    const titleCase = path.replace(/\p{L}/u, (letter) => letter.toUpperCase())
    const mixedCase = [...path]
      .map((letter, index) => (index % 2 ? letter.toUpperCase() : letter))
      .join('')
    for (const variant of [
      path,
      path + '/',
      path.toUpperCase(),
      titleCase,
      mixedCase,
      encodeURI(path.toUpperCase()),
      encodeURI(mixedCase) + '/',
      encodeURI(mixedCase).replace(/%[0-9A-F]{2}/g, (byte) => byte.toLowerCase()),
      encodeURI(mixedCase) + '/?source=case#main-content',
    ]) {
      const route = match(variant)
      assert.ok(route, 'Missing route for ' + variant)
      assert.equal(route.dest, target + '/index.html', variant)
      assert.equal(route.status ?? 200, 200)
      assert.ok(existsSync(new URL(route.dest.slice(1), dist)))
    }
  }
  const fallback = config.routes.at(-1)
  assert.equal(fallback.status, 404)
  assert.equal(fallback.dest, '/404.html')
  assert.deepEqual(config.routes.at(-2), { handle: 'filesystem' })
  for (const path of [
    '/missing-page',
    '/about/extra',
    '/assets/missing.js',
    '/nested/missing-page',
    ...pages.slice(1).flatMap(([path]) => [path + '/extra', path.toUpperCase() + '-extra']),
  ]) {
    assert.equal(match(path), fallback, path)
  }
})

test('production preview serves page-specific HTML at public URLs', async () => {
  const server = spawn(
    process.execPath,
    [
      fileURLToPath(new URL('../../node_modules/vite/bin/vite.js', import.meta.url)),
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      '4174',
      '--strictPort',
    ],
    {
      cwd: fileURLToPath(new URL('../../front/', import.meta.url)),
      stdio: 'pipe',
      windowsHide: true,
    },
  )
  let output = ''
  server.stdout.on('data', (data) => {
    output += data
  })
  server.stderr.on('data', (data) => {
    output += data
  })
  try {
    let ready = false
    for (let attempt = 0; attempt < 150; attempt++) {
      if (server.exitCode !== null) break
      try {
        ready = (await fetch('http://127.0.0.1:4174')).ok
        if (ready) break
      } catch {}
      await new Promise((resolve) => setTimeout(resolve, 100))
    }
    assert.ok(ready, 'Preview failed to start: ' + output)
    for (const [path, title] of pages.flatMap(([path, title]) =>
      path === '/'
        ? [[path, title]]
        : [
            [path, title],
            [path + '/', title],
            [path.toUpperCase(), title],
          ],
    )) {
      const response = await fetch(new URL(path, 'http://127.0.0.1:4174'))
      assert.equal(response.status, 200)
      const html = await response.text()
      assert.equal(getMeta(html, 'og:title'), `${title} · Константин Вдовенко`)
    }
    for (const path of ['/about', '/practice', '/contacts', '/approach']) {
      const response = await fetch(new URL(path, 'http://127.0.0.1:4174'))
      assert.equal(response.status, 200)
      assert.notEqual(
        getMeta(await response.text(), 'og:title'),
        'Адвокат по уголовным делам · Константин Вдовенко',
      )
    }
    for (const path of ['/missing-page', '/nested/missing-page', '/assets/missing.js']) {
      const response = await fetch(new URL(path, 'http://127.0.0.1:4174'))
      assert.equal(response.status, 404, path)
      const html = await response.text()
      assert.ok(html.includes('<title>Страница не найдена'))
      assert.ok(!html.includes('rel="canonical"'))
    }
    const head = await fetch('http://127.0.0.1:4174/missing-page', { method: 'HEAD' })
    assert.equal(head.status, 404)
    assert.equal(await head.text(), '')
    for (const path of ['/favicon.svg', '/social-preview.png']) {
      const response = await fetch(new URL(path, 'http://127.0.0.1:4174'))
      assert.equal(response.status, 200)
      assert.ok(response.headers.get('content-type').startsWith('image/'))
    }
  } finally {
    server.kill()
  }
})
