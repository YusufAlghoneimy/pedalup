import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Task 8 adds vite-plugin-pwa (manifest and service worker) here.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },
  // MapLibre's street worker is a modern (ES module) worker
  worker: { format: 'es' },
  build: {
    // MapLibre (the map library) is big, so it goes in its own file.
    // The rest of the app then stays small and loads fast.
    chunkSizeWarningLimit: 1200,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'maplibre', test: /node_modules[\\/]maplibre-gl/ }],
        },
      },
    },
  },
})
