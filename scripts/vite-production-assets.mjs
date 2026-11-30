// Vite plugin: a production build contains only the files named by src/build/production-assets.ts.
//
// Why: Vite normally copies everything in public/ into dist/, including archives, source files and
// local-only reference files. This plugin turns that copy off, copies the allowlisted files itself, then
// checks the finished output and FAILS the build if anything is missing, unexpected or prohibited.
// Nothing is deleted from dist/ silently, and nothing in public/ is touched.
import { copyFileSync, existsSync, mkdirSync, readdirSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import {
  checkOutput,
  describeProblems,
  isAcceptable,
  productionAllowlist,
} from '../src/build/production-assets.ts'

/** Every file under `dir`, relative to it, with `/` separators. */
function listFiles(dir) {
  const files = []
  const walk = (current) => {
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const full = join(current, entry.name)
      if (entry.isDirectory()) walk(full)
      else files.push(relative(dir, full).split('\\').join('/'))
    }
  }
  if (existsSync(dir)) walk(dir)
  return files
}

/** @returns {import('vite').Plugin} */
export function productionAssets() {
  let outDir = ''
  let publicDir = ''
  return {
    name: 'webtown-production-assets',
    apply: 'build',
    // The allowlisted copy below replaces Vite's own copy of public/.
    config: () => ({ build: { copyPublicDir: false } }),
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir)
      publicDir = config.publicDir
    },
    writeBundle(_options, bundle) {
      const allowlist = productionAllowlist()
      for (const file of allowlist) {
        const from = join(publicDir, file)
        if (!existsSync(from)) continue // reported as "missing" by the check below
        const to = join(outDir, file)
        mkdirSync(dirname(to), { recursive: true })
        copyFileSync(from, to)
      }

      const left = listFiles(publicDir).filter((file) => !allowlist.includes(file))
      if (left.length) {
        this.warn(
          `${left.length} file(s) in public/ are not on the production allowlist and were left out of the build:\n` +
            left.map((file) => `  ${file}`).join('\n'),
        )
      }

      const check = checkOutput({
        outputFiles: listFiles(outDir),
        bundleFiles: Object.keys(bundle),
        allowlist,
      })
      if (!isAcceptable(check)) {
        throw new Error(
          `The production build failed the asset check (see src/build/production-assets.ts and docs/ASSETS.md). Do not deploy ${outDir}.\n` +
            describeProblems(check),
        )
      }
    },
  }
}
