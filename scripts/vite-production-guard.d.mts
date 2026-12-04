import type { Plugin } from 'vite'

/**
 * Refuses the dev and preview servers on the production Supabase project (unless WEBTOWN_ALLOW_PRODUCTION=1), and
 * fails a Cloudflare production build without a valid Supabase configuration.
 */
export function productionGuard(): Plugin
