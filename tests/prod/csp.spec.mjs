// The production build under the headers Cloudflare Pages would send (generated dist/_headers), against the local
// Supabase stand-in, in Chromium, Firefox and WebKit. Every Content-Security-Policy violation is recorded, from
// the browser's securitypolicyviolation events and from its console (every frame, the sandbox included):
// - the headers are the ones generated, and the sandbox pages keep their own policy;
// - a guest signs in, the town opens, realtime joins, the website Studio (code editor, sandboxed preview) and the
//   Sketchbook (saving to storage, exporting) work: with no violation at all;
// - what the policy is there to stop is stopped: a script from elsewhere, eval, a connection to another site.
import { test, expect } from '@playwright/test'
import { drawLine, enterHouseA, recordViolations, residentPageShown, startGame, useObject } from './prod-helpers.mjs'
import { status } from '../multiplayer/helpers.mjs'

test('sends the generated headers, and the sandbox pages keep their own policy', async ({ request }) => {
  const app = await request.get('/')
  const csp = app.headers()['content-security-policy']
  expect(csp).toContain("script-src 'self' https://challenges.cloudflare.com")
  expect(csp).toContain('connect-src \'self\' http://127.0.0.1:54399 ws://127.0.0.1:54399')
  expect(csp).toContain("frame-ancestors 'none'")
  expect(app.headers()['x-frame-options']).toBe('DENY')
  expect(app.headers()['x-content-type-options']).toBe('nosniff')
  expect(app.headers()['cross-origin-opener-policy']).toBe('same-origin')
  expect(app.headers()['permissions-policy']).toContain('camera=()')
  const asset = await request.get('/assets/characters/tiny-cast/traveller.png')
  expect(asset.headers()['content-security-policy']).toBe(csp)

  const host = await request.get('/site-host.html')
  expect(host.headers()['content-security-policy']).toBe("frame-ancestors 'self'")
  expect(host.headers()['x-frame-options']).toBeUndefined()
  expect(await host.text()).toContain("script-src 'nonce-wtHost1'")
  const nav = await request.get('/site-nav.html')
  expect(nav.headers()['content-security-policy']).toBeUndefined()
  expect(nav.headers()['x-frame-options']).toBeUndefined()
  expect((await request.get('/_headers')).status()).toBe(404)
})

test('a guest plays: Turnstile, sign-in, the database and realtime all work, with no violation', async ({ page }) => {
  const violations = await recordViolations(page)
  // The guest sign-in carries the Turnstile token (Cloudflare's test key always answers with this dummy token).
  const signUp = page.waitForRequest(r => r.url().includes('/auth/v1/signup') && r.method() === 'POST')
  await startGame(page)
  expect((await signUp).postDataJSON()?.gotrue_meta_security?.captcha_token).toBe('XXXX.DUMMY.TOKEN.XXXX')
  await expect(status(page)).toHaveText('Online · only you here')
  // A guest-only build: the account window offers no email.
  await page.getByRole('button', { name: 'Guest', exact: true }).click()
  await expect(page.getByText(/Accounts with an email aren't available/)).toBeVisible()
  await expect(page.locator('input[type="email"]')).toHaveCount(0)
  await page.waitForTimeout(2000)
  expect(violations).toEqual([])
})

test('the website Studio (code editor, sandboxed preview) works, with no violation', async ({ page }) => {
  const violations = await recordViolations(page)
  await startGame(page)
  await enterHouseA(page)
  await useObject(page, 'website')
  await expect(page.getByText('Nothing here yet.')).toBeVisible({ timeout: 60_000 })
  await page.getByRole('button', { name: /Blank website/ }).click()
  await expect(page.locator('.cm-content').first()).toBeVisible({ timeout: 60_000 })
  // The preview: WebTown's host page, then the resident's page inside it.
  await residentPageShown(page)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('.ws-status')).toHaveText('Saved', { timeout: 30_000 })
  await page.waitForTimeout(1500)
  expect(violations).toEqual([])
})

test('the Sketchbook draws and exports, with no violation (saving to Storage: see live-csp.spec.mjs)', async ({ page }) => {
  const violations = await recordViolations(page)
  await startGame(page)
  await enterHouseA(page)
  await useObject(page, 'paint')
  const paint = page.getByRole('dialog', { name: /WebTown Paint/ })
  await expect(paint).toBeVisible({ timeout: 60_000 })
  await drawLine(page)
  // The stand-in has no Storage, so the save itself fails here (not because of the policy: that would be a
  // connect-src violation, and none may be recorded).
  const download = page.waitForEvent('download')
  await page.locator('.pt-menu-title', { hasText: 'File' }).click()
  await page.locator('.pt-menu-item', { hasText: 'Export PNG...' }).first().click()
  expect((await download).suggestedFilename()).toMatch(/\.png$/)
  await page.waitForTimeout(1000)
  expect(violations).toEqual([])
})

test('blocks what it is there to stop: an outside script, eval, a connection elsewhere', async ({ page }) => {
  const violations = await recordViolations(page)
  await page.goto('/')
  await page.getByRole('alertdialog', { name: 'WebTown' }).waitFor()
  // From a timer, not from page.evaluate itself: code evaluated through the browser's devtools protocol is exempt
  // from the page's eval rule, so only code the page runs on its own shows what the policy does.
  const result = await page.evaluate(() => new Promise(resolve => {
    setTimeout(async () => {
      const out = {}
      try { out.eval = String((0, eval)('1 + 1')) } catch (e) { out.eval = e.name }
      try { out.fn = String(new Function('return 2')()) } catch (e) { out.fn = e.name }
      try { await fetch('https://example.com/'); out.fetch = 'allowed' } catch (e) { out.fetch = e.name }
      const s = document.createElement('script')
      s.src = 'https://example.com/evil.js'
      s.onload = () => { out.script = 'loaded'; resolve(out) }
      s.onerror = () => { out.script = 'blocked'; resolve(out) }
      document.head.appendChild(s)
    }, 0)
  }))
  expect(result.eval).toBe('EvalError')
  expect(result.fn).toBe('EvalError')
  expect(result.fetch).toBe('TypeError')
  expect(result.script).toBe('blocked')
  await expect.poll(() => violations.join('\n')).toMatch(/connect-src/)
  expect(violations.join('\n')).toMatch(/script-src/)
})
