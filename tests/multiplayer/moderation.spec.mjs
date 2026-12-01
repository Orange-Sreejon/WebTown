// CH-07 with two real players (Chromium owner, Firefox resident) on the Supabase stand-in: the town's owner moderates
// the Community Canvas. They remove the resident's drawing and bring it back from the moderation log; lock the
// canvas, which the resident sees at once and can't draw on, then unlock it; and clear an area with a note, which
// hides the resident's drawings for both and is written in the log. Each step is checked on both screens.
// Both views start centred on the same world point, so "the same place" is the same offset from the canvas centre.
import { test, expect } from '@playwright/test'
import { createInvite, joinWithLink, launchPlayer, me, sleep, startGuest } from './helpers.mjs'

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

/** Walks into the Hall and opens the easel, as in canvas.spec.mjs. */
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
  await expect(page.locator('canvas.cc-canvas')).toBeVisible()
  await expect(canvasStatus(page, 'Everyone in town can draw here.')).toBeVisible({ timeout: 60_000 })
  return win
}

const canvasStatus = (page, text) => page.getByRole('status').filter({ hasText: text })

/** The canvas centre on screen (CSS pixels). */
const centre = page => page.locator('canvas.cc-canvas').evaluate(c => {
  const r = c.getBoundingClientRect()
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
})
/** How much ink is at (dx, dy) CSS pixels from the canvas centre: about 14 on paper, over 200 on solid ink. */
const ink = (page, dx, dy) => page.locator('canvas.cc-canvas').evaluate((c, [dx, dy]) => {
  const k = c.width / c.getBoundingClientRect().width
  const d = c.getContext('2d').getImageData(Math.round(c.width / 2 + dx * k), Math.round(c.height / 2 + dy * k), 1, 1).data
  return 255 - Math.min(d[0], d[1], d[2])
}, [dx, dy])

const INK = 180
const PAPER = 40

/** A horizontal line from (dx1, dy) to (dx2, dy) from the centre, with the real mouse. */
async function line(page, dx1, dx2, dy) {
  const c = await centre(page)
  await page.mouse.move(c.x + dx1, c.y + dy)
  await page.mouse.down()
  await page.mouse.move(c.x + dx2, c.y + dy, { steps: 10 })
  await page.mouse.up()
}

/** Opens the owner's moderation panel on a tab. */
async function moderation(page, win, tab) {
  const panel = win.getByRole('dialog', { name: 'Moderation' })
  if (!(await panel.isVisible())) await win.getByRole('button', { name: 'Moderation', exact: true }).click()
  await expect(panel).toBeVisible()
  await panel.getByRole('tab', { name: tab }).click()
  return panel
}

test('the town owner removes, brings back, locks and clears drawings on the Community Canvas', async () => {
  const a = await launchPlayer('chromium')
  const b = await launchPlayer('firefox')
  try {
    await startGuest(a)
    await joinWithLink(b, await createInvite(a.page), [a])
    const ib = await me(b.page)
    const wa = await openCanvas(a.page)
    const wb = await openCanvas(b.page)

    // Only the moderator gets the moderation tools.
    await expect(wa.getByRole('button', { name: 'Moderation', exact: true })).toBeVisible()
    await expect(wa.getByRole('button', { name: 'Clear area' })).toBeVisible()
    await expect(wb.getByRole('button', { name: 'Moderation', exact: true })).toHaveCount(0)
    await expect(wb.getByRole('button', { name: 'Clear area' })).toHaveCount(0)

    // --- Remove and bring back -------------------------------------------------------------------------------
    await b.page.getByRole('radio', { name: 'Size 8' }).click()
    await line(b.page, -60, 60, 20)
    await expect.poll(() => ink(a.page, 10, 20), { message: "the resident's drawing reaches the owner" }).toBeGreaterThan(INK)

    // The owner erases the resident's drawing: a moderator's removal, gone for both.
    await wa.getByRole('button', { name: 'Eraser' }).click()
    const ca = await centre(a.page)
    await a.page.mouse.click(ca.x + 10, ca.y + 20)
    await expect.poll(() => ink(a.page, 10, 20)).toBeLessThan(PAPER)
    await expect.poll(() => ink(b.page, 10, 20), { message: 'removed for the resident too' }).toBeLessThan(PAPER)

    let panel = await moderation(a.page, wa, 'Log')
    const removed = panel.getByRole('listitem').filter({ hasText: `removed a drawing by ${ib.name}.` })
    await expect(removed).toHaveCount(1, { timeout: 30_000 })
    await removed.getByRole('button', { name: 'Bring back' }).click()
    await expect(panel.getByRole('status').filter({ hasText: 'The drawing is back on the canvas.' })).toBeVisible({ timeout: 30_000 })
    await expect(panel.getByRole('listitem').filter({ hasText: `brought back a drawing by ${ib.name}.` })).toHaveCount(1, { timeout: 30_000 })
    await expect.poll(() => ink(a.page, 10, 20), { message: 'back for the owner' }).toBeGreaterThan(INK)
    await expect.poll(() => ink(b.page, 10, 20), { message: 'back for the resident' }).toBeGreaterThan(INK)

    // --- Lock and unlock ------------------------------------------------------------------------------------
    panel = await moderation(a.page, wa, 'Locks')
    await panel.getByLabel('Note for the log (optional)').fill('Tidying up')
    await panel.getByRole('button', { name: 'Lock the canvas' }).click()
    await expect(panel.getByRole('status').filter({ hasText: 'The canvas locked.' })).toBeVisible({ timeout: 30_000 })
    await expect(panel.getByRole('button', { name: 'Unlock the canvas' })).toBeVisible()
    await panel.getByRole('button', { name: 'Done' }).click()
    await expect(canvasStatus(a.page, 'Locked: only moderators can draw.')).toBeVisible({ timeout: 30_000 })
    // The resident is told without reopening (the lock is announced on the Hall channel).
    await expect(canvasStatus(b.page, 'A moderator has locked the canvas for now.')).toBeVisible({ timeout: 30_000 })

    // The resident can't draw while it is locked: the pen and marker are off, and nothing appears on either screen.
    await expect(wb.getByRole('button', { name: 'Pen' })).toBeDisabled()
    await expect(wb.getByRole('button', { name: 'Marker' })).toBeDisabled()
    await line(b.page, -40, 40, -50)
    await sleep(2500)
    expect(await ink(b.page, 0, -50)).toBeLessThan(PAPER)
    expect(await ink(a.page, 0, -50)).toBeLessThan(PAPER)

    // The moderator still can.
    await wa.getByRole('button', { name: 'Pen' }).click()
    await a.page.getByRole('radio', { name: 'Size 8' }).click()
    await line(a.page, -40, 40, -50)
    await expect.poll(() => ink(b.page, 0, -50), { message: "the moderator's drawing while locked" }).toBeGreaterThan(INK)

    panel = await moderation(a.page, wa, 'Locks')
    await panel.getByRole('button', { name: 'Unlock the canvas' }).click()
    await expect(panel.getByRole('status').filter({ hasText: 'The canvas unlocked.' })).toBeVisible({ timeout: 30_000 })
    await panel.getByRole('button', { name: 'Done' }).click()
    await expect(canvasStatus(b.page, 'Everyone in town can draw here.')).toBeVisible({ timeout: 30_000 })
    await expect(wb.getByRole('button', { name: 'Pen' })).toBeEnabled()
    await line(b.page, -40, 40, 70)
    await expect.poll(() => ink(a.page, 0, 70), { message: 'the resident draws again after the unlock' }).toBeGreaterThan(INK)

    // --- Clear area -----------------------------------------------------------------------------------------
    // The area covers the resident's two lines (y = 20 and y = 70) and not the owner's (y = -50).
    await wa.getByRole('button', { name: 'Clear area' }).click()
    await a.page.mouse.move(ca.x - 90, ca.y)
    await a.page.mouse.down()
    await a.page.mouse.move(ca.x + 90, ca.y + 95, { steps: 8 })
    await a.page.mouse.up()
    const ask = wa.getByRole('alertdialog', { name: 'Clear this area?' })
    await expect(ask).toBeVisible()
    await expect(ask).toContainText('2 drawings shown here')
    await ask.getByLabel('Note for the log (optional)').fill('Clearing the corner')
    await ask.getByRole('button', { name: 'Clear', exact: true }).click()
    await expect(wa.getByRole('alert').filter({ hasText: 'Cleared 2 drawings.' })).toBeVisible({ timeout: 30_000 })
    await expect(ask).toHaveCount(0)

    for (const [who, page] of [['owner', a.page], ['resident', b.page]]) {
      await expect.poll(() => ink(page, 10, 20), { message: `cleared for the ${who} (y = 20)` }).toBeLessThan(PAPER)
      await expect.poll(() => ink(page, 0, 70), { message: `cleared for the ${who} (y = 70)` }).toBeLessThan(PAPER)
      expect(await ink(page, 0, -50), `the owner's line outside the area stays for the ${who}`).toBeGreaterThan(INK)
    }

    // The log has every step, in words, with the notes.
    panel = await moderation(a.page, wa, 'Log')
    const cleared = panel.getByRole('listitem').filter({ hasText: 'cleared an area of the canvas (2 drawings).' })
    await expect(cleared).toHaveCount(1, { timeout: 30_000 })
    await expect(cleared).toContainText('Note: Clearing the corner')
    const locked = panel.getByRole('listitem').filter({ hasText: 'locked the canvas.' }).filter({ hasNotText: 'unlocked' })
    await expect(locked).toContainText('Note: Tidying up')
    await expect(panel.getByRole('listitem').filter({ hasText: 'unlocked the canvas.' })).toHaveCount(1)
    // A cleared area is not brought back from the log (not built yet, see the clear dialog).
    await expect(cleared.getByRole('button', { name: 'Bring back' })).toHaveCount(0)
    await panel.getByRole('button', { name: 'Done' }).click()

    // Closing gives the game back.
    for (const [p, w] of [[a.page, wa], [b.page, wb]]) {
      await w.getByRole('button', { name: 'Close' }).click()
      await expect(p.getByRole('dialog', { name: 'Community Canvas' })).toHaveCount(0)
    }
    await expect.poll(() => inHall(a.page)).toBe(true)
  } finally {
    await a.browser.close()
    await b.browser.close()
  }
})
