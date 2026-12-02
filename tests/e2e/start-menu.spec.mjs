// The startup menu in the real app (.kiro/specs/startup-menu/), on this device only (the e2e config has no backend):
// it comes first, with no game behind it; keys don't reach a game; Start starts the game and the player can walk;
// Join opens the code entry, refuses what can't be a code, says there are no worlds to join here, and Back returns;
// Cancel leaves the desktop, and its icon opens the dialog again.
import { test, expect } from '@playwright/test'
import { feet, waitForTown } from '../multiplayer/helpers.mjs'

const menu = page => page.getByRole('alertdialog', { name: 'WebTown' })
const game = page => page.locator('[role="application"]')

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('/')
  await expect(menu(page)).toBeVisible({ timeout: 60_000 })
})

test('comes first, with nothing of the game behind it, and keys do not reach a game', async ({ page }) => {
  await expect(menu(page)).toContainText('Do you wish to join?')
  await expect(menu(page).getByRole('button')).toHaveText(['Start', 'Join', 'Cancel'])
  await expect(menu(page).getByRole('button', { name: 'Start' })).toBeFocused()
  await expect(game(page)).toHaveCount(0)
  await expect(page.locator('canvas')).toHaveCount(0)
  // Movement and interaction keys, sent to the page: there is no game to move, and the menu stays.
  await page.locator('body').click({ position: { x: 5, y: 5 } })
  for (const key of ['w', 'a', 'd', 'e', 'q', 'ArrowUp', 'ArrowLeft', 'Space']) await page.keyboard.press(key)
  await expect(menu(page)).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
})

test('Start starts the game, and the player can walk at once', async ({ page }) => {
  await menu(page).getByRole('button', { name: 'Start' }).click()
  await expect(menu(page)).toHaveCount(0)
  await waitForTown(page)
  const before = await feet(page)
  await page.keyboard.down('d')
  await page.waitForTimeout(700)
  await page.keyboard.up('d')
  await expect.poll(async () => (await feet(page)).x).toBeGreaterThan(before.x + 10)
})

test('Enter starts too (Start is the default button)', async ({ page }) => {
  await page.keyboard.press('Enter')
  await expect(menu(page)).toHaveCount(0)
  await waitForTown(page)
})

test('Join opens the code entry; a non-code is refused; here there are no worlds to join; Back returns', async ({ page }) => {
  await menu(page).getByRole('button', { name: 'Join' }).click()
  const join = page.getByRole('dialog', { name: 'Join a World' })
  await expect(join).toBeVisible()
  const field = join.getByLabel('Invitation code')
  await expect(field).toBeFocused()
  await field.fill('not a code')
  await join.getByRole('button', { name: 'Join' }).click()
  await expect(join.getByRole('alert')).toContainText("doesn't look like an invitation code")
  await expect(field).toHaveValue('not a code')
  await field.fill('ABCD-EFGH-JKMN')
  await field.press('Enter')
  await expect(join.getByRole('alert')).toContainText('needs WebTown online')
  await expect(field).toHaveValue('ABCD-EFGH-JKMN')
  await expect(page.locator('canvas')).toHaveCount(0)
  await join.getByRole('button', { name: 'Back' }).click()
  await expect(menu(page)).toContainText('Do you wish to join?')
})

test('Cancel starts nothing and leaves the desktop; the WebTown icon opens the dialog again', async ({ page }) => {
  await menu(page).getByRole('button', { name: 'Cancel' }).click()
  await expect(menu(page)).toHaveCount(0)
  await page.waitForTimeout(1500)
  await expect(page.locator('canvas')).toHaveCount(0)
  const icon = page.getByRole('button', { name: 'WEBTOWN' })
  await expect(icon).toBeFocused()
  await icon.dblclick()
  await expect(menu(page)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(menu(page)).toHaveCount(0)
  await page.keyboard.press('Enter')
  await expect(menu(page)).toBeVisible()
})

test('fits a phone screen without overflowing', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  const box = await menu(page).boundingBox()
  expect(box.x).toBeGreaterThanOrEqual(0)
  expect(box.x + box.width).toBeLessThanOrEqual(360)
  for (const name of ['Start', 'Join', 'Cancel']) {
    const b = await menu(page).getByRole('button', { name }).boundingBox()
    expect(b.x + b.width).toBeLessThanOrEqual(box.x + box.width)
  }
})
