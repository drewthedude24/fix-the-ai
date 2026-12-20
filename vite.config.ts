import react from '@vitejs/plugin-react'
import { configDefaults, defineConfig } from 'vitest/config'

export default defineConfig({
  // The site is served from https://<user>.github.io/fix-the-ai/
  base: '/fix-the-ai/',
  plugins: [react()],
  test: {
    // Skip copies of the repo that tools keep under .claude/.
    exclude: [...configDefaults.exclude, '.claude/**'],
    // The trainer tests really train, which is slow on a busy computer.
    testTimeout: 30_000,
  },
})
