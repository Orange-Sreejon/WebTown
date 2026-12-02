# Startup Menu - Tasks

- [x] **SM-01** `StartMenu` component and styles (ask, join, desktop views; keys; accessibility) with unit tests.
- [x] **SM-02** `SessionGate`: `askToStart`, `menu` and `local-menu` phases, Start through `openWorld`, Join through
  `joinWorld` then `openWorld`; `describeInviteError` shared with `InviteScreen`; `App` turns it on. Gate tests and
  real-database join tests.
- [x] **SM-03** Browser tests: shared "press Start" helper for the existing specs; new `tests/e2e/start-menu.spec.mjs`.
- [x] **SM-04** Checks: `npx tsc -b`, `npm test`, `npm run build`, the e2e suite, the two-player stand-in suite; docs.

Results: `npx tsc -b` clean; `npm test` 1799 passed (19 new: 10 menu, 6 gate, 2 real-database join, plus the moved wording); `npm run build` ok (nothing from `game-ui/` in `dist/`); e2e 66 passed, 9 skipped (audio, by design), 1 failed under load (Chromium footsteps; passed 2 of 2 alone), `start-menu.spec.mjs` 18 of 18; two-player stand-in 10 of 10; live accounts and Hall 5 of 5.
