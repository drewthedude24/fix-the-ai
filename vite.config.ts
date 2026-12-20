import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // The site is served from https://<user>.github.io/fix-the-ai/
  base: '/fix-the-ai/',
  plugins: [react()],
})
