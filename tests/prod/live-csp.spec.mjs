// The production build with its generated headers, against the live Supabase TEST project (never production):
//   WEBTOWN_PROD_LIVE=1 npx playwright test -c tests/prod/playwright.config.mjs
// What the stand-in cannot show: real Supabase sign-in, realtime over wss:, and Storage uploads (a drawing) under
// the Content-Security-Policy, with no violation. Each run signs in one guest per browser.
import { test, expect } from '@playwright/test'
import '../live/live-env.mjs'
import { drawLine, enterHouseA, recordViolations, residentPageShown, startGame, useObject } from './prod-helpers.mjs'
import { status } from '../multiplayer/helpers.mjs'

test.skip(process.env.WEBTOWN_PROD_LIVE !== '1', 'Set WEBTOWN_PROD_LIVE=1 (with .env.live.local) to run against the test project.')

const project = new URL(process.env.WEBTOWN_LIVE_SUPABASE_URL ?? 'https://unset.invalid').host

test('the CSP allows exactly this test project, over https: and wss:', async ({ request }) => {
  const csp = (await request.get('/')).headers()['content-security-policy']
  expect(csp).toContain(`connect-src 'self' https://${project} wss://${project}`)
})

test('a guest signs in, joins realtime, saves a drawing to Storage and a website, with no violation', async ({ page }) => {
  const violations = await recordViolations(page)
  await startGame(page)
  await expect(status(page)).toHaveText('Online · only you here')
  await enterHouseA(page)

  // A drawing: a PNG uploaded to the Storage bucket, then listed.
  await useObject(page, 'paint')
  const paint = page.getByRole('dialog', { name: /WebTown Paint/ })
  await expect(paint).toBeVisible({ timeout: 60_000 })
  await drawLine(page)
  await expect(page.getByText('Saved to your guest account')).toBeVisible({ timeout: 60_000 })
  await paint.getByRole('button', { name: 'Close' }).click()
  await expect(paint).toHaveCount(0)

  // A website: pages saved through the database, shown in the sandbox.
  await useObject(page, 'website')
  await page.getByRole('button', { name: /Blank website/ }).click()
  await expect(page.locator('.cm-content').first()).toBeVisible({ timeout: 60_000 })
  await residentPageShown(page)
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.locator('.ws-status')).toHaveText('Saved', { timeout: 60_000 })

  await page.waitForTimeout(1500)
  expect(violations).toEqual([])
})
