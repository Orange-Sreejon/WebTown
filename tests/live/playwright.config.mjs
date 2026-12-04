import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'
import './live-env.mjs'

// The account (Phase 4) and multiplayer (Phase 5) tests against a REAL Supabase project. Nothing runs unless
// WEBTOWN_LIVE=1 and the project's URL and publishable key are given, either as environment variables or in the
// git-ignored file .env.live.local at the repository root (see live-env.mjs and .env.live.example):
//
//   WEBTOWN_LIVE=1 WEBTOWN_LIVE_SUPABASE_URL=https://<ref>.supabase.co \
//   WEBTOWN_LIVE_SUPABASE_KEY=sb_publishable_... npm run test:live
//
// See docs/ACCOUNTS.md and docs/MULTIPLAYER.md for the project settings they expect.
//
// Use a test project where you can. The production project (rgfyrngksyleguermote) is refused unless the shell also
// has WEBTOWN_LIVE_ALLOW_PRODUCTION=1 (src/build/production-guard.ts): the tests create guests and accounts there.
// "Confirm email" must be OFF in the target project so the upgrade can finish without an inbox.
const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..', '..')

export default defineConfig({
  testDir: here,
  testMatch: /.*\.spec\.mjs/,
  outputDir: join(here, 'test-results'),
  workers: 1,
  retries: 0,
  timeout: 300_000,
  expect: { timeout: 30_000 },
  reporter: [['list']],
  // No traces: a trace would store auth responses (access and refresh tokens), request headers and typed passwords
  // on disk. Turn on for a single debugging run only, then delete tests/live/test-results/.
  use: { baseURL: 'http://127.0.0.1:5190', trace: 'off' },
  webServer: process.env.WEBTOWN_LIVE === '1' ? {
    command: 'node node_modules/vite/bin/vite.js --host 127.0.0.1 --port 5190 --strictPort',
    cwd: root,
    url: 'http://127.0.0.1:5190/',
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      VITE_SUPABASE_URL: process.env.WEBTOWN_LIVE_SUPABASE_URL ?? '',
      VITE_SUPABASE_PUBLISHABLE_KEY: process.env.WEBTOWN_LIVE_SUPABASE_KEY ?? '',
      // The dev server's own production guard (vite-production-guard.mjs) follows the live-test permission.
      WEBTOWN_ALLOW_PRODUCTION: process.env.WEBTOWN_LIVE_ALLOW_PRODUCTION === '1' ? '1' : '',
    },
  } : undefined,
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
