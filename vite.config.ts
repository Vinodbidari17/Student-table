import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  // Important for GitHub Pages: use relative paths
  // so the app works when served from a subfolder.
  base: './',
})
