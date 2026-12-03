import { defineConfig } from '@playwright/test'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..', '..')
const EMULATOR = 'http://127.0.0.1:54399'
// WEBTOWN_PROD_LIVE=1: the build talks to the live TEST project instead (tests/prod/build.mjs); no stand-in then.
const LIVE = process.env.WEBTOWN_PROD_LIVE === '1'

// The PRODUCTION build with the headers Cloudflare Pages would send (dist/_headers, applied by scripts/serve-dist.mjs),
// in Chromium, Firefox and WebKit, against the local Supabase stand-in: does the Content-Security-Policy let
// WebTown work (sign-in, database, realtime, the website sandbox, the code editor, the Sketchbook) and block the rest?
export default defineConfig({
  testDir: here,
  testMatch: LIVE ? /live-csp\.spec\.mjs$/ : /(^|[\\/])csp\.spec\.mjs$/,
  outputDir: join(here, 'test-results'),
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 420_000,
  expect: { timeout: 30_000 },
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:5191', trace: 'retain-on-failure' },
  webServer: [
    ...(LIVE ? [] : [{
      command: 'node tests/multiplayer/emulator.mjs',
      cwd: root,
      url: `${EMULATOR}/__test/health`,
      reuseExistingServer: false,
      timeout: 60_000,
    }]),
    {
      command: 'node tests/prod/build.mjs && node scripts/serve-dist.mjs tests/prod/dist 5191',
      cwd: root,
      url: 'http://127.0.0.1:5191/__health',
      reuseExistingServer: false,
      timeout: 240_000,
    },
  ],
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
    { name: 'webkit', use: { browserName: 'webkit' } },
  ],
})
