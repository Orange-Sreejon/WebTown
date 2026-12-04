import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { productionAssets } from './scripts/vite-production-assets.mjs'
import { productionGuard } from './scripts/vite-production-guard.mjs'

export default defineConfig({
  // productionGuard: local servers refuse the production Supabase project, and a Cloudflare production build fails
  // without a valid one. productionAssets: a build ships only the files on the allowlist and fails on anything else.
  plugins: [productionGuard(), react(), productionAssets()],
  optimizeDeps: {
    // Force Vite to pre-bundle Phaser from its CJS entry so that
    // `import Phaser from 'phaser'` resolves to the namespace object.
    // The code editor is only in the owner's lazily loaded Site Studio. Pre-bundling it up front stops the dev
    // server from discovering it on first use and reloading the page mid-session.
    include: ['phaser', 'codemirror', '@codemirror/state', '@codemirror/view', '@codemirror/commands', '@codemirror/lang-html', '@codemirror/lang-css'],
  },
  build: {
    commonjsOptions: {
      transformMixedEsModules: true,
    },
  },
})
