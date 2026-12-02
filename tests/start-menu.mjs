// WebTown opens on the startup menu ("Do you wish to join?", .kiro/specs/startup-menu/). Browser tests about something
// else used to arrive in the game directly; `pressStartOnLoad` makes them do what a player does first: press Start.
// It runs inside the page and presses Start every time the menu appears (on every load, and after logging out and in
// again). Tests of the menu itself (tests/e2e/start-menu.spec.mjs) do not use it.

/** Runs in the page: presses Start whenever the startup menu is shown. */
export function PRESS_START() {
  if (window.top !== window) return
  const press = () => {
    const dialog = document.querySelector('[role="alertdialog"][aria-labelledby="sm-title"]')
    const start = dialog && [...dialog.querySelectorAll('button')].find(b => b.textContent.trim() === 'Start')
    if (start && !start.disabled) start.click()
  }
  const watch = () => {
    press()
    new MutationObserver(press).observe(document.body, { childList: true, subtree: true })
  }
  if (document.body) watch()
  else document.addEventListener('DOMContentLoaded', watch, { once: true })
}

/** Adds PRESS_START to a page or a browser context (every page it opens). */
export async function pressStartOnLoad(target) {
  await target.addInitScript(PRESS_START)
}
