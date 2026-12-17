import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Task 8 adds vite-plugin-pwa (manifest and service worker) here.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
})
