import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

const path = (relative: string) => fileURLToPath(new URL(relative, import.meta.url))

// Its own config, so `pnpm test` never spends money.
export default defineConfig({
  cacheDir: path('../node_modules/.vite'),
  resolve: { alias: { '@': path('../src'), 'server-only': path('./empty.ts') } },
  test: { root: path('.'), include: ['*.scan.ts'] },
})
