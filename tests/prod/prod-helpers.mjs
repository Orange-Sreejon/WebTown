// Shared steps of the production-build tests (csp.spec.mjs on the stand-in, live-csp.spec.mjs on the test project).
// The game's own modules cannot be imported by the page of a production build, so the house door is computed here,
// in the test, from the same layout the game uses.
import { expect } from '@playwright/test'
import { buildEntrances } from '../../src/game/systems/interaction.ts'
import { HOUSES } from '../../src/game/config/houses.ts'
import { STRUCTURES } from '../../src/game/maps/town-layout.ts'
import { status, waitForTown } from '../multiplayer/helpers.mjs'

const DOOR_A = buildEntrances(HOUSES, STRUCTURES).find(e => e.id === 'house-a').fallbackFeet

/**
 * Records Content-Security-Policy violations: the securitypolicyviolation events of every frame where a script can
 * run, and the browser's own console reports (every frame, the sandbox included). PROD_DEBUG=1 also prints the page's
 * console, failed requests and error responses.
 */
export async function recordViolations(page) {
  const seen = []
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', e => {
      console.warn(`CSP-VIOLATION ${JSON.stringify({ directive: e.effectiveDirective, blocked: e.blockedURI, frame: location.href.slice(0, 80) })}`)
    })
  })
  page.on('console', m => {
    const t = m.text()
    if (process.env.PROD_DEBUG) console.log(`[page:${m.type()}] ${t.slice(0, 400)}`)
    if (/CSP-VIOLATION|Content[ -]Security[ -]Policy|Refused to (load|execute|connect|frame|apply|create)/i.test(t)) seen.push(t.slice(0, 300))
  })
  if (process.env.PROD_DEBUG) {
    page.on('requestfailed', r => console.log(`[request failed] ${r.method()} ${r.url().slice(0, 160)} ${r.failure()?.errorText ?? ''}`))
    page.on('response', r => { if (r.status() >= 400) console.log(`[response ${r.status()}] ${r.request().method()} ${r.url().slice(0, 160)}`) })
  }
  return seen
}

/** Opens WebTown, presses Start, and waits for the town and the live session. */
export async function startGame(page) {
  await page.goto('/')
  await page.getByRole('alertdialog', { name: 'WebTown' }).getByRole('button', { name: 'Start' }).click()
  await waitForTown(page)
  await expect(status(page)).toHaveAttribute('data-status', 'joined', { timeout: 60_000 })
}

/** Walks in through the door of house-a (the guest's own house). */
export async function enterHouseA(page) {
  await page.evaluate(d => window.__wtGame.scene.getScene('TownScene').player.placeFeet(d.x, d.y), DOOR_A)
  await page.waitForFunction(() => window.__wtGame.scene.getScene('TownScene').nearby?.id === 'house-a', null, { timeout: 30_000 })
  await page.keyboard.press('e')
  await page.waitForFunction(() => {
    const g = window.__wtGame
    const i = g.scene.getScene('InteriorScene')
    return g.scene.isActive('InteriorScene') && i?.player && !i.lock.isBusy
  }, null, { timeout: 60_000 })
  await page.waitForTimeout(600)
}

/** Stands at the computer ('website') or the notebook ('paint'), waits for its prompt, and presses E. */
export async function useObject(page, app) {
  await page.evaluate(app => {
    const i = window.__wtGame.scene.getScene('InteriorScene')
    const t = i.currentObjectTargets().find(x => x.app === app)
    i.player.placeFeet(t.zone.x + t.zone.w / 2, t.zone.y + t.zone.h / 2)
  }, app)
  // E does nothing until the game shows the prompt (also right after another app has closed).
  const label = app === 'website' ? 'E: Use Computer' : 'E: Open Sketchbook'
  await expect.poll(() => page.evaluate(() => {
    const i = window.__wtGame.scene.getScene('InteriorScene')
    return i.prompt?.label?.visible ? i.prompt.label.text : null
  }), { timeout: 30_000 }).toBe(label)
  // Right after another app has closed, the game ignores E for a moment (so one press cannot close one app and open
  // the next); a player presses again, and so does this.
  for (let attempt = 0; attempt < 6; attempt++) {
    await page.keyboard.press('e')
    const opened = await page.getByRole('dialog').first().waitFor({ timeout: 2500 }).then(() => true, () => false)
    if (opened) return
  }
  throw new Error(`E at the ${app === 'website' ? 'computer' : 'notebook'} opened nothing`)
}

/** Draws one line across the Sketchbook's canvas. */
export async function drawLine(page) {
  const box = await page.locator('canvas.pt-canvas').boundingBox()
  await page.mouse.move(box.x + 40, box.y + 40)
  await page.mouse.down()
  await page.mouse.move(box.x + 160, box.y + 90, { steps: 10 })
  await page.mouse.up()
}

/** The resident's page inside WebTown's sandbox host, once it shows something. */
export async function residentPageShown(page) {
  await expect.poll(async () => {
    const host = page.frames().filter(f => !f.isDetached() && f.url().endsWith('/site-host.html')).pop()
    const resident = host?.childFrames()[0]
    return resident ? resident.evaluate(() => document.body?.innerHTML.length ?? 0).catch(() => 0) : 0
  }, { timeout: 60_000 }).toBeGreaterThan(0)
}
