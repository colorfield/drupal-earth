/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { plausible } from './plugins/plausible.ts'

export default defineConfig({
  plugins: [react(), plausible()],
  build: {
    outDir: 'build',
    // The globe chunk holds three.js (about 1 MB, 265 kB gzipped). It is loaded after the first paint.
    chunkSizeWarningLimit: 1100,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: 'src/test-setup.ts',
    css: false,
  },
})
