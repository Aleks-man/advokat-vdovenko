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

test('Vercel serves page HTML before the SPA fallback, including old English URLs', () => {
  const config = JSON.parse(readFileSync(new URL('../../vercel.json', import.meta.url), 'utf8'))
  for (const [path] of pages.filter(([path]) => path !== '/')) {
    assert.ok(
      config.rewrites.some(
        (rewrite) => rewrite.source === path && rewrite.destination === path + '/index.html',
      ),
    )
  }
  for (const path of ['/about', '/practice', '/contacts', '/approach']) {
    const rewrite = config.rewrites.find((rewrite) => rewrite.source === path)
    assert.ok(rewrite, `Missing rewrite for ${path}`)
    assert.ok(existsSync(new URL(rewrite.destination.slice(1), dist)))
  }
  assert.deepEqual(config.rewrites.at(-1), { source: '/(.*)', destination: '/index.html' })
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
    for (const [path, title] of pages) {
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
  } finally {
    server.kill()
  }
})
