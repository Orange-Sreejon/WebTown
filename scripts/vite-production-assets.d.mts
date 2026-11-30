import type { Plugin } from 'vite'

/** Copies only the allowlisted files of public/ into a production build and fails the build on any other. */
export function productionAssets(): Plugin
