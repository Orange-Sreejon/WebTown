// CH-08 / H5 against a REAL Supabase test project: does Supabase deliver the database's announcements
// (`realtime.send` on the private `hall:<uuid>` channel) to the players subscribed to it? Skipped unless WEBTOWN_LIVE=1
// with the project's URL and publishable key (see playwright.config.mjs and docs/COMMUNITY-HALL.md).
//
// Nothing on the canvas reloads by itself on a timer: another player's finished stroke arrives only after the
// database's `canvas` announcement (`{ seq, kind }`), and a lock only after its `lock` announcement. So:
// - B sees A's line at full strength, and still sees it after A's live preview would have expired (5 s): the
//   `canvas` announcement was delivered;
// - B is told the canvas is locked without reopening it: the `lock` announcement was delivered.
//
// Two browsers (Chromium owner, Firefox resident), two anonymous guests per run. Nothing is deleted.
import { test, expect } from '@playwright/test'
import './live-env.mjs'
import { URL_, KEY } from './live-helpers.mjs'
import { createInvite, joinWithLink, launchPlayer, sleep, startGuest } from '../multiplayer/helpers.mjs'

const LIVE = process.env.WEBTOWN_LIVE === '1'
const APP = 'http://127.0.0.1:5190'
test.skip(!LIVE || !URL_ || !KEY, 'Set WEBTOWN_LIVE=1, WEBTOWN_LIVE_SUPABASE_URL and WEBTOWN_LIVE_SUPABASE_KEY to run against a test project.')
test.skip(({ browserName }) => browserName !== 'chromium', 'Runs once, in the chromium project (it launches its own browsers).')

const hallDoor = page => page.evaluate(async () => {
  const { buildEntrances } = await import('/src/game/systems/interaction.ts')
  const { COMMUNITY_HALL, HOUSES } = await import('/src/game/config/houses.ts')
  const { STRUCTURES } = await import('/src/game/maps/town-layout.ts')
  return buildEntrances([...HOUSES, COMMUNITY_HALL], STRUCTURES).find(e => e.id === COMMUNITY_HALL.id).fallbackFeet
})
const inHall = page => page.evaluate(() => {
  const g = window.__wtGame
  const i = g.scene.getScene('InteriorScene')
  return g.scene.isActive('InteriorScene') && i?.isHall === true && !!i.player && !i.lock.isBusy
})
const canvasStatus = (page, text) => page.getByRole('status').filter({ hasText: text })

/** Walks into the Hall and opens the easel, as in tests/multiplayer/canvas.spec.mjs. */
async function openCanvas(page) {
  const door = await hallDoor(page)
  await page.evaluate(d => window.__wtGame.scene.getScene('TownScene').player.placeFeet(d.x, d.y), door)
  await expect.poll(() => page.evaluate(() => {
    const p = window.__wtGame.scene.getScene('TownScene').prompt
    return p?.isVisible ? p.label.text : null
  }), { timeout: 30_000 }).toBe('E: Enter Community Hall')
  await page.keyboard.press('e')
  await expect.poll(() => inHall(page), { timeout: 60_000 }).toBe(true)
  await sleep(600)
  await page.evaluate(() => {
    const i = window.__wtGame.scene.getScene('InteriorScene')
    const t = i.currentObjectTargets().find(x => x.app === 'paint')
    i.player.placeFeet(t.zone.x + t.zone.w / 2, t.zone.y + t.zone.h / 2)
  })
  await expect.poll(() => page.evaluate(() => {
    const i = window.__wtGame.scene.getScene('InteriorScene')
    return i.prompt?.label?.visible ? i.prompt.label.text : null
  })).toBe('E: Community Canvas')
  await page.keyboard.press('e')
  const win = page.getByRole('dialog', { name: 'Community Canvas' })
  await expect(win).toBeVisible({ timeout: 60_000 })
  await expect(canvasStatus(page, 'Everyone in town can draw here.')).toBeVisible({ timeout: 60_000 })
  return win
}

const centre = page => page.locator('canvas.cc-canvas').evaluate(c => {
  const r = c.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
})
/** How much ink is at (dx, dy) CSS pixels from the canvas centre: about 14 on paper, ~100 for a preview, over 180 stored. */
const ink = (page, dx, dy) => page.locator('canvas.cc-canvas').evaluate((c, [dx, dy]) => {
  const k = c.width / c.getBoundingClientRect().width
  const d = c.getContext('2d').getImageData(Math.round(c.width / 2 + dx * k), Math.round(c.height / 2 + dy * k), 1, 1).data
  return 255 - Math.min(d[0], d[1], d[2])
}, [dx, dy])
const STORED = 180

test('H5: Supabase delivers the Hall\'s database announcements (canvas and lock) to the other player', async () => {
  test.setTimeout(900_000)
  const a = await launchPlayer('chromium', APP)
  const b = await launchPlayer('firefox', APP)
  try {
    await startGuest(a)
    await joinWithLink(b, await createInvite(a.page), [a])
    const wa = await openCanvas(a.page)
    await openCanvas(b.page)
    expect(await ink(b.page, 10, 20)).toBeLessThan(40)

    // `canvas`: A draws; B gets the stored stroke, and keeps it after A's preview would have expired.
    await a.page.getByRole('radio', { name: 'Size 8' }).click()
    const c = await centre(a.page)
    await a.page.mouse.move(c.x - 60, c.y + 20)
    await a.page.mouse.down()
    await a.page.mouse.move(c.x + 60, c.y + 20, { steps: 12 })
    await a.page.mouse.up()
    await expect.poll(() => ink(a.page, 10, 20), { message: "A's own stroke is stored" }).toBeGreaterThan(STORED)
    const t0 = Date.now()
    await expect.poll(() => ink(b.page, 10, 20), { timeout: 30_000, message: 'B received the stored stroke (canvas announcement)' }).toBeGreaterThan(STORED)
    console.log(`[live] H5 canvas: B had the stored stroke ${Date.now() - t0} ms after A's was stored`)
    await sleep(6000)
    expect(await ink(b.page, 10, 20), 'still there after the preview lifetime: it is the stored stroke').toBeGreaterThan(STORED)

    // `lock`: A locks the canvas; B is told without reopening.
    await wa.getByRole('button', { name: 'Moderation', exact: true }).click()
    const panel = wa.getByRole('dialog', { name: 'Moderation' })
    await panel.getByRole('tab', { name: 'Locks' }).click()
    await panel.getByRole('button', { name: 'Lock the canvas' }).click()
    await expect(panel.getByRole('status').filter({ hasText: 'The canvas locked.' })).toBeVisible({ timeout: 30_000 })
    const t1 = Date.now()
    await expect(canvasStatus(b.page, 'A moderator has locked the canvas for now.'), 'B was told (lock announcement)').toBeVisible({ timeout: 30_000 })
    console.log(`[live] H5 lock: B was told ${Date.now() - t1} ms after the lock`)

    // Leave the test town's canvas open to drawing again.
    await panel.getByRole('button', { name: 'Unlock the canvas' }).click()
    await expect(canvasStatus(b.page, 'Everyone in town can draw here.')).toBeVisible({ timeout: 30_000 })
  } finally {
    await a.browser.close()
    await b.browser.close()
  }
})
