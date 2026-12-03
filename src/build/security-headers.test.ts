import { describe, expect, it } from 'vitest'
import { PERMISSIONS_POLICY, TURNSTILE_ORIGIN, appCsp, buildHeadersFile, supabaseOrigins } from './security-headers'

const directive = (csp: string, name: string): string[] | undefined =>
  csp.split(';').map(d => d.trim().split(/\s+/)).find(([n]) => n === name)?.slice(1)

describe('supabaseOrigins', () => {
  it('gives the project\'s HTTPS and WebSocket origins, and nothing without a project', () => {
    expect(supabaseOrigins('https://abcd.supabase.co')).toEqual(['https://abcd.supabase.co', 'wss://abcd.supabase.co'])
    expect(supabaseOrigins('https://abcd.supabase.co/rest/v1/?x=1')).toEqual(['https://abcd.supabase.co', 'wss://abcd.supabase.co'])
    expect(supabaseOrigins('http://127.0.0.1:54399')).toEqual(['http://127.0.0.1:54399', 'ws://127.0.0.1:54399'])
    expect(supabaseOrigins('')).toEqual([])
    expect(supabaseOrigins(undefined)).toEqual([])
  })

  it('refuses plain HTTP outside this machine, credentials and garbage', () => {
    expect(() => supabaseOrigins('http://abcd.supabase.co')).toThrow(/https/)
    expect(() => supabaseOrigins('https://user:pw@abcd.supabase.co')).toThrow(/credentials/)
    expect(() => supabaseOrigins('not a url')).toThrow(/not a URL/)
    expect(() => supabaseOrigins('javascript:alert(1)')).toThrow(/https/)
  })
})

describe('the app\'s Content-Security-Policy', () => {
  const csp = appCsp('https://abcd.supabase.co')

  it('runs scripts only from WebTown itself and Turnstile: nothing inline, no eval', () => {
    expect(directive(csp, 'script-src')).toEqual(["'self'", TURNSTILE_ORIGIN])
    expect(csp).not.toMatch(/'unsafe-eval'|'strict-dynamic'/)
    expect(directive(csp, 'script-src')).not.toContain("'unsafe-inline'")
  })

  it('connects only to itself and the one configured Supabase project', () => {
    expect(directive(csp, 'connect-src')).toEqual(["'self'", 'https://abcd.supabase.co', 'wss://abcd.supabase.co'])
    expect(directive(appCsp(null), 'connect-src')).toEqual(["'self'"])
    expect(csp).not.toMatch(/\*\.supabase\.co/)
  })

  it('frames only the sandbox page and Turnstile, and cannot itself be framed', () => {
    expect(directive(csp, 'frame-src')).toEqual(["'self'", TURNSTILE_ORIGIN])
    expect(directive(csp, 'frame-ancestors')).toEqual(["'none'"])
  })

  it('shuts everything WebTown does not use', () => {
    for (const name of ['worker-src', 'media-src', 'object-src', 'base-uri']) expect(directive(csp, name)).toEqual(["'none'"])
    expect(directive(csp, 'default-src')).toEqual(["'self'"])
    expect(directive(csp, 'img-src')).toEqual(["'self'", 'data:', 'blob:'])
    // Nothing to upgrade: no http: source is allowed (supabaseOrigins refuses it outside this machine).
    expect(csp).not.toMatch(/(^|\s)http:/)
  })
})

describe('the _headers file', () => {
  const file = buildHeadersFile({ supabaseUrl: 'https://abcd.supabase.co' })
  const blocks = file.split(/\n(?=\/)/).map(b => b.trim())
  const block = (path: string): string => blocks.find(b => b.startsWith(`${path}\n`)) ?? ''

  it('applies the security headers to every path', () => {
    const all = block('/*')
    expect(all).toContain(`Content-Security-Policy: ${appCsp('https://abcd.supabase.co')}`)
    for (const h of ['X-Content-Type-Options: nosniff', 'Referrer-Policy: strict-origin-when-cross-origin', 'Strict-Transport-Security: max-age=31536000', 'Cross-Origin-Opener-Policy: same-origin', 'X-Frame-Options: DENY', `Permissions-Policy: ${PERMISSIONS_POLICY}`]) {
      expect(all).toContain(h)
    }
  })

  it('keeps the sandbox pages on their own policy, after the broad rule (detaching only removes what came before)', () => {
    expect(block('/site-host.html')).toBe("/site-host.html\n  ! Content-Security-Policy\n  ! X-Frame-Options\n  Content-Security-Policy: frame-ancestors 'self'")
    expect(block('/site-nav.html')).toBe('/site-nav.html\n  ! Content-Security-Policy\n  ! X-Frame-Options')
    expect(file.indexOf('/*\n')).toBeLessThan(file.indexOf('/site-host.html'))
  })

  it('keeps the clipboard, which Copy link needs, and turns off the camera and microphone', () => {
    expect(PERMISSIONS_POLICY).toContain('clipboard-write=(self)')
    expect(PERMISSIONS_POLICY).toContain('camera=()')
    expect(PERMISSIONS_POLICY).toContain('microphone=()')
  })

  it('stays within Cloudflare\'s 2,000 characters per line', () => {
    for (const line of file.split('\n')) expect(line.length).toBeLessThanOrEqual(2000)
  })

  it('never contains a key, only addresses', () => {
    expect(file).not.toMatch(/sb_(publishable|secret)_|service_role|eyJ/)
  })
})
