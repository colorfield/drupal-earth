/// <reference types="vitest/config" />
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { plausible } from './plugins/plausible.ts'

export default defineConfig({
  plugins: [react(), plausible()],
  build: { outDir: 'build' },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: 'src/test-setup.ts',
    css: false,
  },
})
