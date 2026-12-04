// Vite plugin: keeps local servers away from the production Supabase project and stops a Cloudflare production
// build that has no valid Supabase configuration. The rules are in src/build/production-guard.ts.
//
// - `npm run dev` / `vite`: refused when the app would use the production project, unless the SHELL has
//   WEBTOWN_ALLOW_PRODUCTION=1 (an .env file cannot give this permission).
// - `npm run preview`: the same, and also when the build being served (dist/_headers) was made for production.
// - `npm run build` on Cloudflare Pages, production branch: fails without a valid URL and publishable key.
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { loadEnv } from 'vite'
import {
  PRODUCTION_SUPABASE_REF,
  cloudflareBuildProblem,
  serverProblem,
} from '../src/build/production-guard.ts'

/** True when the build in `outDir` was made for the production project (its CSP names that project). */
function servedBuildIsProduction(outDir) {
  const headers = join(outDir, '_headers')
  return existsSync(headers) && readFileSync(headers, 'utf8').includes(`${PRODUCTION_SUPABASE_REF}.supabase.co`)
}

/** @returns {import('vite').Plugin} */
export function productionGuard() {
  return {
    name: 'webtown-production-guard',
    config(config, { command, mode, isPreview }) {
      const root = resolve(config.root ?? process.cwd())
      // What the app sees: .env files, overridden by the shell.
      const env = loadEnv(mode, config.envDir ? resolve(root, config.envDir) : root, '')
      if (command === 'serve') {
        const outDir = resolve(root, config.build?.outDir ?? 'dist')
        const problem = serverProblem(
          isPreview ? 'preview' : 'dev server',
          env.VITE_SUPABASE_URL,
          process.env,
          isPreview === true && servedBuildIsProduction(outDir),
        )
        if (problem) throw new Error(problem)
      } else {
        const problem = cloudflareBuildProblem(env)
        if (problem) throw new Error(problem)
      }
    },
  }
}
