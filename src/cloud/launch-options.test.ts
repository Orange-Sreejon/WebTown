import { describe, expect, it, vi } from 'vitest'
import { AuthError } from './auth'
import { readLaunchOptions } from './config'
import { supabaseAuth, type AuthClientLike } from './supabase-backend'

const GUEST = { id: '00000000-0000-4000-8000-000000000001', is_anonymous: true }

function fakeClient() {
  const calls: { method: string; args: unknown }[] = []
  const ok = { data: { user: GUEST, session: { user: GUEST } }, error: null }
  const client = {
    auth: {
      async signInAnonymously(args: unknown) { calls.push({ method: 'anonymous', args }); return ok },
      async signInWithPassword(args: unknown) { calls.push({ method: 'password', args }); return ok },
      async signUp(args: unknown) { calls.push({ method: 'signUp', args }); return ok },
    },
  }
  return { client: client as unknown as AuthClientLike, calls }
}

describe('readLaunchOptions', () => {
  it('offers email accounts and no CAPTCHA unless the build says otherwise', () => {
    expect(readLaunchOptions({})).toEqual({ emailAccounts: true, turnstileSiteKey: null })
  })

  it('makes a guest-only build with VITE_EMAIL_ACCOUNTS=off', () => {
    expect(readLaunchOptions({ VITE_EMAIL_ACCOUNTS: 'off' }).emailAccounts).toBe(false)
    expect(readLaunchOptions({ VITE_EMAIL_ACCOUNTS: ' OFF ' }).emailAccounts).toBe(false)
    expect(readLaunchOptions({ VITE_EMAIL_ACCOUNTS: 'on' }).emailAccounts).toBe(true)
  })

  it('accepts a Turnstile site key and ignores a malformed one', () => {
    expect(readLaunchOptions({ VITE_TURNSTILE_SITE_KEY: '0x4AAAAAAA_b-c' }).turnstileSiteKey).toBe('0x4AAAAAAA_b-c')
    expect(readLaunchOptions({ VITE_TURNSTILE_SITE_KEY: '' }).turnstileSiteKey).toBeNull()
    expect(readLaunchOptions({ VITE_TURNSTILE_SITE_KEY: 'a key"><script>' }).turnstileSiteKey).toBeNull()
  })
})

describe('CAPTCHA tokens on sign-ins', () => {
  it('sends no token when CAPTCHA is not configured', async () => {
    const { client, calls } = fakeClient()
    await supabaseAuth(client).signInAnonymously()
    expect(calls).toEqual([{ method: 'anonymous', args: { options: {} } }])
  })

  it('sends a fresh token with every guest sign-in, log-in and sign-up', async () => {
    const { client, calls } = fakeClient()
    let n = 0
    const auth = supabaseAuth(client, async () => `token-${++n}`)
    await auth.signInAnonymously()
    await auth.signIn('a@example.com', 'password1')
    await auth.signUp('b@example.com', 'password1', 'https://webtown.example/')
    expect(calls).toEqual([
      { method: 'anonymous', args: { options: { captchaToken: 'token-1' } } },
      { method: 'password', args: { email: 'a@example.com', password: 'password1', options: { captchaToken: 'token-2' } } },
      {
        method: 'signUp',
        args: {
          email: 'b@example.com',
          password: 'password1',
          options: { emailRedirectTo: 'https://webtown.example/', captchaToken: 'token-3' },
        },
      },
    ])
  })

  it('does not sign in when the check fails, and says so', async () => {
    const { client, calls } = fakeClient()
    const auth = supabaseAuth(client, vi.fn(async () => { throw new Error('widget error') }))
    const attempt = auth.signInAnonymously()
    await expect(attempt).rejects.toBeInstanceOf(AuthError)
    await expect(attempt).rejects.toThrow("The check that you're a person didn't finish")
    expect(calls).toEqual([])
  })
})
