// Static exports do not run Next.js server headers or redirects.
import { createHash } from 'node:crypto'
import { readFile, writeFile, access } from 'node:fs/promises'
import { resolve } from 'node:path'

const read = path => readFile(path, 'utf8')
const routes = JSON.parse(await read('.next/server/pages-manifest.json'))
const publicRoutes = Object.keys(routes).filter(path => path !== '/' && !path.startsWith('/_') && !['/404','/500'].includes(path))
for (const path of ['index.html', '404.html', 'feed.xml', 'sitemap.xml', 'robots.txt']) {
  await access(resolve('out', path))
}
const rules = [
  '/posts/recent-updates-2022 https://www.youtube.com/watch?v=dQw4w9WgXcQ 301',
  '/posts/kanaut-nishe-goods-1 /posts/kanaut-nishe-merch 301',
  '/index.xml /feed.xml 301',
]
const studies = ['ventus', 'at-r1', 'generic', 'splitter']
for (const study of studies) publicRoutes.push(`/gr86/${study}`)
for (const route of publicRoutes.sort()) {
  await access('out' + route + '.html')
  rules.push(route + ' ' + route + '.html 200!')
}
await writeFile('out/_redirects', rules.join('\n') + '\n')

// Allow only the next-themes bootstrap from our export, before edge injection.
// A changed bootstrap format should be reviewed before publishing.
const home = await read('out/index.html')
const themeScripts = [...home.matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(([, code]) => code)
  .filter(code => code.includes("localStorage.getItem('theme')") && code.includes('prefers-color-scheme'))
if (themeScripts.length !== 1) throw new Error('Expected a single next-themes bootstrap in index.html')
const themeHash = createHash('sha256').update(themeScripts[0]).digest('base64')

await writeFile('out/_headers', `/*
  Content-Security-Policy: script-src 'self' https://sight.aozaki.cc/app.js 'sha256-${themeHash}'
  Referrer-Policy: strict-origin-when-cross-origin
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  X-DNS-Prefetch-Control: on
  Strict-Transport-Security: max-age=31536000; includeSubDomains
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/_next/static/*
  Cache-Control: public, max-age=31536000, immutable
`)
