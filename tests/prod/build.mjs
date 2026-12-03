// Builds WebTown for the production tests: the real `npm run build` pipeline (Vite, the asset allowlist and the
// generated _headers), into tests/prod/dist. Variables given here win over .env.local, so a developer's own project
// never ends up in this build or its CSP:
// - by default the app points at the local Supabase stand-in;
// - with WEBTOWN_PROD_LIVE=1 it points at the live TEST project of .env.live.local (publishable key only; the
//   live settings refuse a secret key).
import { spawnSync } from 'node:child_process'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import '../live/live-env.mjs'

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
export const PROD_OUT = join(root, 'tests', 'prod', 'dist')
export const PROD_EMULATOR = 'http://127.0.0.1:54399'

const live = process.env.WEBTOWN_PROD_LIVE === '1'
const url = live ? process.env.WEBTOWN_LIVE_SUPABASE_URL : PROD_EMULATOR
const key = live ? process.env.WEBTOWN_LIVE_SUPABASE_KEY : 'sb_publishable_emulator_test'
if (!url || !key) {
  console.error('[prod build] WEBTOWN_PROD_LIVE=1 needs WEBTOWN_LIVE_SUPABASE_URL and WEBTOWN_LIVE_SUPABASE_KEY (see .env.live.example).')
  process.exit(1)
}
console.log(`[prod build] Supabase: ${new URL(url).host}`)

const result = spawnSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', PROD_OUT, '--emptyOutDir'], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key },
})
if (result.status !== 0) process.exit(result.status ?? 1)
