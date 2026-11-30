import { describe, expect, it } from 'vitest'
import { AssetPaths } from '../game/config/AssetKeys'
import { SHEET_LOOKS } from '../game/systems/avatars'
import {
  APP_PUBLIC_FILES,
  LICENCE_FILES,
  PROHIBITED_EXTENSIONS,
  checkOutput,
  describeProblems,
  extensionOf,
  isAcceptable,
  loadedAssetFiles,
  productionAllowlist,
} from './production-assets'

/** Every file that exists in `public/` on this machine, relative to `public/` (Vite lists them only). */
const publicFiles = new Set(
  Object.keys(import.meta.glob(['/public/**/*'])).map((path): string => path.slice('/public/'.length)),
)

const BUNDLE = ['index.html', 'assets/index-abc123.js', 'assets/index-abc123.css']

/** A build output that is exactly right. */
const goodOutput = (): string[] => [...BUNDLE, ...productionAllowlist()]

describe('production allowlist', () => {
  it('lists the 78 files the game loads, without duplicates', () => {
    const loaded = loadedAssetFiles()
    expect(loaded).toHaveLength(78)
    expect(new Set(loaded).size).toBe(loaded.length)
  })

  it('includes every path in AssetPaths and every character sheet', () => {
    const loaded = new Set(loadedAssetFiles())
    for (const url of Object.values(AssetPaths)) {
      expect(loaded.has(decodeURIComponent(url).slice(1))).toBe(true)
    }
    for (const look of SHEET_LOOKS) {
      expect(loaded.has(`assets/characters/tiny-cast/${look.id}.png`)).toBe(true)
    }
  })

  it('adds only the sandbox pages and the licence texts', () => {
    const extra = productionAllowlist().filter((file) => !loadedAssetFiles().includes(file))
    expect(extra.sort()).toEqual([...APP_PUBLIC_FILES, ...LICENCE_FILES].sort())
  })

  it('has every file present in public/, so a build can include all of them', () => {
    const absent = productionAllowlist().filter((file) => !publicFiles.has(file))
    expect(absent).toEqual([])
  })

  it('never allows a source or archive file', () => {
    const bad = productionAllowlist().filter((file) => PROHIBITED_EXTENSIONS.includes(extensionOf(file)))
    expect(bad).toEqual([])
  })
})

describe('checkOutput', () => {
  it('accepts exactly the bundle plus the allowlist', () => {
    const check = checkOutput({ outputFiles: goodOutput(), bundleFiles: BUNDLE })
    expect(check).toEqual({ missing: [], unexpected: [], prohibited: [] })
    expect(isAcceptable(check)).toBe(true)
  })

  it.each([
    'assets/cozy-footsteps.zip',
    'assets/tilesets/SUNNYSIDE_WORLD_ASSETS_V0.2.zip',
    'assets/tilesets/Source.PSD',
    'assets/halloween pumpkins/pumpkins.aseprite',
    'assets/interior/Interior1.tmx',
    'assets/pack.7z',
    'assets/pack.tar.gz',
  ])('rejects the prohibited file %s', (file) => {
    const check = checkOutput({ outputFiles: [...goodOutput(), file], bundleFiles: BUNDLE })
    expect(check.prohibited).toEqual([file])
    expect(check.unexpected).toEqual([])
    expect(isAcceptable(check)).toBe(false)
  })

  it.each([
    'assets/interior/insp1.png',
    'assets/interior/work2.png',
    'assets/tilesets/PNG/64x64_x4/street/bench.png',
    'assets/tilesets/.DS_Store',
    'secret-notes.txt',
  ])('rejects the unexpected file %s', (file) => {
    const check = checkOutput({ outputFiles: [...goodOutput(), file], bundleFiles: BUNDLE })
    expect(check.unexpected).toEqual([file])
    expect(isAcceptable(check)).toBe(false)
  })

  it('rejects a build that lacks a loaded asset or a licence text', () => {
    const lost = ['assets/interior/work4.png', 'assets/tilesets/LICENSE.txt']
    const outputFiles = goodOutput().filter((file) => !lost.includes(file))
    const check = checkOutput({ outputFiles, bundleFiles: BUNDLE })
    expect(check.missing).toEqual(lost)
    expect(isAcceptable(check)).toBe(false)
  })

  it('does not accept a look-alike of a loaded file in another folder or case', () => {
    const check = checkOutput({
      outputFiles: [...goodOutput(), 'assets/interior/Work4.png', 'assets/old/work4.png'],
      bundleFiles: BUNDLE,
    })
    expect(check.unexpected).toEqual(['assets/interior/Work4.png', 'assets/old/work4.png'])
  })

  it('names every problem in the report', () => {
    const lost = productionAllowlist()[0]!
    const check = checkOutput({
      outputFiles: [...goodOutput().filter((file) => file !== lost), 'a.zip', 'b.png'],
      bundleFiles: BUNDLE,
    })
    const report = describeProblems(check)
    expect(report).toContain('Missing')
    expect(report).toContain(`  ${lost}`)
    expect(report).toContain('  a.zip')
    expect(report).toContain('  b.png')
  })
})

describe('extensionOf', () => {
  it('reads the last extension in lower case and ignores dots in folder names', () => {
    expect(extensionOf('assets/A.ZIP')).toBe('.zip')
    expect(extensionOf('assets/v1.2/readme')).toBe('')
    expect(extensionOf('assets/.hidden')).toBe('')
    expect(extensionOf('assets/a.tar.gz')).toBe('.gz')
  })
})
