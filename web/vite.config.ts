/// <reference types="vitest/config" />
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { rmSync } from 'node:fs'
import { resolve } from 'node:path'

// GRID-derived data is served locally from public/data (a symlink to ../derived) but must
// never ship inside a production build, because the licence forbids redistributing it.
function stripLicensedData(): Plugin {
  return {
    name: 'strip-licensed-data',
    apply: 'build',
    closeBundle() {
      rmSync(resolve(import.meta.dirname, 'dist/data'), { recursive: true, force: true })
    },
  }
}

export default defineConfig({
  base: './', // relative paths, so the build also works from a sub-folder
  plugins: [react(), stripLicensedData()],
  test: {
    environment: 'jsdom',
    exclude: ['e2e/**', 'node_modules/**'],
    include: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  },
})
