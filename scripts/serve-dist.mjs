// Serves a production build the way Cloudflare Pages would, for the tests in tests/prod/: static files, `/` as
// index.html, and the headers from the build's `_headers` file, applied by Cloudflare's documented rules
// (https://developers.cloudflare.com/pages/configuration/headers/): every matching rule applies, in file order;
// a repeated header is joined with ", "; "! Name" removes what earlier rules added; `_headers` itself is not served.
//
//   node scripts/serve-dist.mjs <directory> <port>
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, sep } from 'node:path'

const root = resolve(process.argv[2] ?? 'dist')
const port = Number(process.argv[3] ?? 5191)

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
}

/** `_headers` as [{ pattern: RegExp, ops: [{ detach, name, value }] }], in file order. */
export function parseHeaders(text) {
  const rules = []
  let current = null
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim() || raw.trim().startsWith('#')) continue
    if (!/^\s/.test(raw)) {
      const path = raw.trim()
      const escaped = path.split('*').map(part => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/:[A-Za-z]\w*/g, '[^/]+'))
      current = { path, pattern: new RegExp(`^${escaped.join('.*')}$`), ops: [] }
      rules.push(current)
      continue
    }
    if (!current) throw new Error(`header line before any path: ${raw}`)
    const line = raw.trim()
    if (line.startsWith('! ')) current.ops.push({ detach: true, name: line.slice(2).trim().toLowerCase() })
    else {
      const colon = line.indexOf(':')
      current.ops.push({ detach: false, name: line.slice(0, colon).trim().toLowerCase(), value: line.slice(colon + 1).trim() })
    }
  }
  return rules
}

/** The headers for `pathname`, after every matching rule. */
export function headersFor(rules, pathname) {
  const headers = new Map()
  for (const rule of rules) {
    if (!rule.pattern.test(pathname)) continue
    for (const op of rule.ops) {
      if (op.detach) headers.delete(op.name)
      else headers.set(op.name, headers.has(op.name) ? `${headers.get(op.name)}, ${op.value}` : op.value)
    }
  }
  return headers
}

const headersFile = join(root, '_headers')
// SERVE_NO_HEADERS=1: the same build without its headers (to tell a header problem from any other).
const rules = existsSync(headersFile) && process.env.SERVE_NO_HEADERS !== '1' ? parseHeaders(readFileSync(headersFile, 'utf8')) : []

createServer((req, res) => {
  const url = new URL(req.url ?? '/', 'http://localhost')
  let pathname = decodeURIComponent(url.pathname)
  if (pathname === '/__health') return void res.end('ok')
  if (pathname === '/') pathname = '/index.html'
  const file = normalize(join(root, pathname))
  const blocked = pathname === '/_headers' || !file.startsWith(root + sep)
  if (blocked || !existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain' })
    return void res.end('not found')
  }
  const headers = headersFor(rules, url.pathname === '/' ? '/' : pathname)
  // SERVE_DROP=name,name: leave these headers out (to find which one a problem comes from).
  for (const name of (process.env.SERVE_DROP ?? '').split(',').map(n => n.trim().toLowerCase()).filter(Boolean)) headers.delete(name)
  res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', ...Object.fromEntries(headers) })
  res.end(readFileSync(file))
}).listen(port, '127.0.0.1', () => console.log(`[serve-dist] ${root} on http://127.0.0.1:${port} (${rules.length} header rules)`))
