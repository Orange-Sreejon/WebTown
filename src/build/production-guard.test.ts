import { describe, expect, it } from 'vitest'
import {
  PRODUCTION_SUPABASE_REF,
  cloudflareBuildProblem,
  isProductionSupabaseUrl,
  liveTestProblem,
  serverProblem,
} from './production-guard'

const PROD = `https://${PRODUCTION_SUPABASE_REF}.supabase.co`
const OTHER = 'https://abcdefghijklmnopqrst.supabase.co'

describe('isProductionSupabaseUrl', () => {
  it('recognises the production project however it is written', () => {
    expect(isProductionSupabaseUrl(PROD)).toBe(true)
    expect(isProductionSupabaseUrl(`${PROD}/`)).toBe(true)
    expect(isProductionSupabaseUrl(` ${PROD.toUpperCase()}/rest/v1 `)).toBe(true)
  })

  it('does not mistake other projects, the stand-in or nonsense for it', () => {
    for (const url of [OTHER, 'http://127.0.0.1:54399', '', undefined, 'not a url', `https://${PRODUCTION_SUPABASE_REF}.example.com`]) {
      expect(isProductionSupabaseUrl(url)).toBe(false)
    }
  })
})

describe('the dev server and preview', () => {
  it('refuse the production project without permission from the shell', () => {
    expect(serverProblem('dev server', PROD, {})).toMatch(/Refusing to start the dev server.*PRODUCTION/)
    expect(serverProblem('preview', PROD, { WEBTOWN_ALLOW_PRODUCTION: 'yes' })).toMatch(/Refusing to start the preview/)
  })

  it('refuse to preview a build made for production, whatever .env says now', () => {
    expect(serverProblem('preview', '', {}, true)).toMatch(/Refusing to start the preview/)
  })

  it('start with explicit permission', () => {
    expect(serverProblem('dev server', PROD, { WEBTOWN_ALLOW_PRODUCTION: '1' })).toBeNull()
    expect(serverProblem('preview', '', { WEBTOWN_ALLOW_PRODUCTION: '1' }, true)).toBeNull()
  })

  it('start without a backend, with the stand-in or with another project', () => {
    for (const url of [undefined, '', 'http://127.0.0.1:54399', OTHER]) expect(serverProblem('dev server', url, {})).toBeNull()
  })
})

describe('live tests', () => {
  it('refuse the production project unless WEBTOWN_LIVE_ALLOW_PRODUCTION=1', () => {
    expect(liveTestProblem(PROD, {})).toMatch(/Refusing to run live tests/)
    expect(liveTestProblem(PROD, { WEBTOWN_LIVE: '1' })).toMatch(/Refusing/)
    // The dev-server permission is not the live-test permission.
    expect(liveTestProblem(PROD, { WEBTOWN_ALLOW_PRODUCTION: '1' })).toMatch(/Refusing/)
    expect(liveTestProblem(PROD, { WEBTOWN_LIVE_ALLOW_PRODUCTION: '1' })).toBeNull()
  })

  it('run against another project without the extra permission', () => {
    expect(liveTestProblem(OTHER, {})).toBeNull()
  })
})

describe('a Cloudflare Pages build', () => {
  const cf = { CF_PAGES: '1', CF_PAGES_BRANCH: 'main' }

  it('of the production branch fails without a Supabase configuration', () => {
    expect(cloudflareBuildProblem(cf)).toMatch(/production build stopped: VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are not set/)
    expect(cloudflareBuildProblem({ ...cf, VITE_SUPABASE_URL: PROD })).toMatch(/must both be set/)
  })

  it('of the production branch fails with an invalid one, without echoing the key', () => {
    expect(cloudflareBuildProblem({ ...cf, VITE_SUPABASE_URL: 'http://x.supabase.co', VITE_SUPABASE_PUBLISHABLE_KEY: 'k' })).toMatch(/https/)
    const secret = 'sb_secret_DO_NOT_PRINT_123'
    const problem = cloudflareBuildProblem({ ...cf, VITE_SUPABASE_URL: PROD, VITE_SUPABASE_PUBLISHABLE_KEY: secret })
    expect(problem).toMatch(/secret \(service role\) key/)
    expect(problem).not.toContain(secret)
  })

  it('of the production branch passes with a valid configuration', () => {
    expect(cloudflareBuildProblem({ ...cf, VITE_SUPABASE_URL: PROD, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc' })).toBeNull()
  })

  it('of a preview branch, and any local build, is not checked', () => {
    expect(cloudflareBuildProblem({ CF_PAGES: '1', CF_PAGES_BRANCH: 'feature/x' })).toBeNull()
    expect(cloudflareBuildProblem({})).toBeNull()
  })
})
