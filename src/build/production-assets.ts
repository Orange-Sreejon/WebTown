import { AssetPaths } from '../game/config/AssetKeys'
import { SHEET_LOOKS, sheetUrl } from '../game/systems/avatars'

/**
 * Which files from `public/` may reach a production build, and how a finished build is checked.
 *
 * `npm run build` copies only the files listed here (the Vite plugin in
 * `scripts/vite-production-assets.mjs` does the copying and calls `checkOutput`). Anything else that
 * sits in `public/`, tracked or not, is left out, so a download archive or a local reference file
 * cannot be published by accident. Pure: no file access, so it can be tested.
 */

/** Source material and archives. Never part of a production build, whatever folder they are in. */
export const PROHIBITED_EXTENSIONS: readonly string[] = [
  '.zip',
  '.7z',
  '.rar',
  '.tar',
  '.gz',
  '.tgz',
  '.psd',
  '.psb',
  '.ase',
  '.aseprite',
  '.tmx',
  '.tsj',
  '.xcf',
  '.kra',
  '.blend',
  '.ai',
  '.sketch',
  '.fig',
  '.clip',
]

/** Pages WebTown serves from `public/` itself (the resident-website sandbox, see security.md). */
export const APP_PUBLIC_FILES: readonly string[] = ['crash-overlay.js', 'site-host.html', 'site-nav.html']

/** Files the build writes itself (not from `public/`): the security headers for Cloudflare Pages. */
export const GENERATED_FILES: readonly string[] = ['_headers']

/**
 * Licence and readme texts of the asset packs the game uses. They ship with the art they describe.
 * The status of each pack is recorded in docs/ASSETS.md.
 */
export const LICENCE_FILES: readonly string[] = [
  'assets/Cute_Fantasy_Free/read_me.txt',
  'assets/halloween pumpkins/readme.txt',
  'assets/tilesets/LICENSE.txt',
  'assets/tilesets/README.md',
]

/** Result of checking a finished build. Every list is empty when the build is acceptable. */
export interface OutputCheck {
  /** Allowed files that were not found in the output. */
  missing: string[]
  /** Files in the output that are neither bundler output nor on the allowlist. */
  unexpected: string[]
  /** Files in the output with a source or archive extension. */
  prohibited: string[]
}

/** Everything about a build output that `checkOutput` needs. Paths are relative, with `/`. */
export interface OutputListing {
  /** Every file found in the output folder. */
  outputFiles: readonly string[]
  /** The files the bundler itself emitted (scripts, styles, `index.html`). */
  bundleFiles: readonly string[]
  /** The files allowed to come from `public/`. Defaults to `productionAllowlist()`. */
  allowlist?: readonly string[]
}

/** The files every asset loader in the game asks for, relative to `public/`, without duplicates. */
export function loadedAssetFiles(): string[] {
  const paths = [
    ...Object.values(AssetPaths),
    ...SHEET_LOOKS.map((look): string => sheetUrl(look.id)),
  ]
  const files = paths.map((url): string => decodeURIComponent(url).replace(/^\//, ''))
  return [...new Set(files)].sort()
}

/** Every file of `public/` allowed into a production build, relative to `public/`, sorted. */
export function productionAllowlist(): string[] {
  return [...new Set([...APP_PUBLIC_FILES, ...loadedAssetFiles(), ...LICENCE_FILES])].sort()
}

/** The lower-case extension of a path including the dot, or an empty string. */
export function extensionOf(path: string): string {
  const name = path.slice(path.lastIndexOf('/') + 1)
  const dot = name.lastIndexOf('.')
  return dot <= 0 ? '' : name.slice(dot).toLowerCase()
}

/** Compares a build output with the allowlist. */
export function checkOutput(listing: OutputListing): OutputCheck {
  const allowlist = new Set(listing.allowlist ?? productionAllowlist())
  const bundle = new Set([...listing.bundleFiles, ...GENERATED_FILES])
  const output = new Set(listing.outputFiles)
  const prohibited = listing.outputFiles.filter((file) =>
    PROHIBITED_EXTENSIONS.includes(extensionOf(file)),
  )
  const unexpected = listing.outputFiles.filter(
    (file) => !allowlist.has(file) && !bundle.has(file) && !prohibited.includes(file),
  )
  const missing = [...allowlist].filter((file) => !output.has(file))
  return { missing: missing.sort(), unexpected: unexpected.sort(), prohibited: prohibited.sort() }
}

/** True when `checkOutput` found nothing to complain about. */
export function isAcceptable(check: OutputCheck): boolean {
  return !check.missing.length && !check.unexpected.length && !check.prohibited.length
}

/** A readable report of what is wrong with a build, for the error message. */
export function describeProblems(check: OutputCheck): string {
  const section = (title: string, files: readonly string[]): string[] =>
    files.length ? [`${title} (${files.length}):`, ...files.map((file) => `  ${file}`)] : []
  return [
    ...section('Missing: loaded or licence files that are not in the build', check.missing),
    ...section('Prohibited: source or archive files in the build', check.prohibited),
    ...section('Unexpected: files that are not on the allowlist', check.unexpected),
  ].join('\n')
}
