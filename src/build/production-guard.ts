// With the extension: this module is also loaded directly by Node (the live-test scripts), which needs it.
import { readCloudConfig } from '../cloud/config.ts'

/**
 * Keeps local work away from the production Supabase project, and keeps a production deploy from going out without
 * one. Pure functions over an environment record, so they can be tested; used by the Vite plugin
 * `scripts/vite-production-guard.mjs` and by the live tests (`tests/live/live-env.mjs`).
 *
 * - The dev server and `vite preview` refuse the production project unless `WEBTOWN_ALLOW_PRODUCTION=1` is set for
 *   that one command (in the shell, not in an .env file).
 * - Live tests refuse it unless `WEBTOWN_LIVE_ALLOW_PRODUCTION=1` is set.
 * - A Cloudflare Pages build of the production branch fails without a valid Supabase configuration, instead of
 *   quietly shipping WebTown in "this device only" mode.
 */

/** WebTown's production Supabase project (Singapore). The project URL is public; this is not a secret. */
export const PRODUCTION_SUPABASE_REF = 'rgfyrngksyleguermote'
/** The branch Cloudflare Pages deploys to production. */
export const PRODUCTION_BRANCH = 'main'

type Env = Record<string, string | undefined>

/** True when `url` is the production project's API address (any letter case, with or without a path). */
export function isProductionSupabaseUrl(url: string | undefined): boolean {
  if (!url || url.trim() === '') return false
  try {
    return new URL(url.trim()).hostname.toLowerCase() === `${PRODUCTION_SUPABASE_REF}.supabase.co`
  } catch {
    return false
  }
}

/**
 * Why the dev server or `vite preview` must not start, or null. `supabaseUrl` is what the app would talk to (for
 * preview, also pass `builtForProduction` when the build being served was made for the production project);
 * `processEnv` is the shell environment, where the explicit permission must come from.
 */
export function serverProblem(
  what: 'dev server' | 'preview',
  supabaseUrl: string | undefined,
  processEnv: Env,
  builtForProduction = false,
): string | null {
  if (!isProductionSupabaseUrl(supabaseUrl) && !builtForProduction) return null
  if (processEnv['WEBTOWN_ALLOW_PRODUCTION'] === '1') return null
  return (
    `Refusing to start the ${what}: it would use WebTown's PRODUCTION Supabase project (${PRODUCTION_SUPABASE_REF}), ` +
    'so every visit would create real guests and data. For local work use `npm run dev:local` (a local stand-in) or ' +
    'remove VITE_SUPABASE_URL from .env.local. Only if you really mean to use production, set ' +
    'WEBTOWN_ALLOW_PRODUCTION=1 in the shell for this one command.'
  )
}

/** Why live tests must not use `supabaseUrl`, or null. */
export function liveTestProblem(supabaseUrl: string | undefined, processEnv: Env): string | null {
  if (!isProductionSupabaseUrl(supabaseUrl)) return null
  if (processEnv['WEBTOWN_LIVE_ALLOW_PRODUCTION'] === '1') return null
  return (
    `Refusing to run live tests against WebTown's PRODUCTION Supabase project (${PRODUCTION_SUPABASE_REF}): they ` +
    'create guests, accounts, worlds, drawings and files there. Only with explicit permission, set ' +
    'WEBTOWN_LIVE_ALLOW_PRODUCTION=1 in the shell for that run.'
  )
}

/**
 * Why a Cloudflare Pages build of the production branch must fail, or null. Cloudflare sets `CF_PAGES=1` and
 * `CF_PAGES_BRANCH`; preview branches and local builds are not checked (they may run without a backend).
 */
export function cloudflareBuildProblem(env: Env): string | null {
  if (env['CF_PAGES'] !== '1' || env['CF_PAGES_BRANCH'] !== PRODUCTION_BRANCH) return null
  const result = readCloudConfig(env)
  if (result.ok) return null
  const reason = result.reason === 'not configured'
    ? 'VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY are not set.'
    : result.reason
  return (
    `Cloudflare production build stopped: ${reason} Set them in Cloudflare Pages > Settings > Variables ` +
    '(Production) and retry the deployment. Without them WebTown would go live in "this device only" mode.'
  )
}
