import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),

    // Task 8: makes the app a PWA. It writes the manifest (the app's "ID card")
    // and a service worker (the helper that saves files on the phone).
    // The service worker only runs in a build: npm run build, then npm run preview.
    VitePWA({
      registerType: 'autoUpdate',   // a new version switches on by itself on the next load
      injectRegister: 'auto',       // adds the small script that registers the service worker
      includeAssets: ['icons/favicon-48.png', 'icons/apple-touch-icon.png', 'offline.html'],
      manifest: {
        name: 'PedalUp Smart Bike Rental',
        short_name: 'PedalUp',
        description: 'Find a bike on the GIU campus, unlock it and ride.',
        start_url: '/',
        scope: '/',
        display: 'standalone',       // opens full screen, without the browser bar
        theme_color: '#a71d18',      // our red (--color-accent), colours the phone's status bar
        background_color: '#f6ebd3', // our cream (--color-bg), shown while the app opens
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Precache: the app shell (HTML, JS, CSS, fonts, icons, sounds) is saved on install,
        // so the app opens with no connection.
        globPatterns: ['**/*.{js,css,html,woff,woff2,png,svg,mp3,wav}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024, // the map library file is about 1 MB
        // Any page of the app (/stations, /history...) opens from the saved index.html,
        // so riders see the app and its saved data offline. public/offline.html is the
        // plain backup page (it is saved too and opens at /offline.html with no connection).
        navigateFallback: 'index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/offline\.html$/],
        cleanupOutdatedCaches: true,
        // Runtime rules. Each one says method: 'GET', so unlock, end ride, reports and
        // admin changes (POST, PATCH, DELETE) always go straight to the network.
        runtimeCaching: [
          {
            // API data riders look at: try the API first, use the saved copy when offline
            urlPattern: ({ url }) =>
              /^\/api\/(stations|bikes|users\/me(\/stats)?|rentals\/history)(\/\d+)?\/?$/.test(url.pathname),
            handler: 'NetworkFirst',
            method: 'GET',
            options: {
              cacheName: 'pedalup-api',
              networkTimeoutSeconds: 4, // a very slow network counts as offline
              expiration: { maxEntries: 60, maxAgeSeconds: 24 * 60 * 60 },
              cacheableResponse: { statuses: [200] },
            },
          },
          {
            // Map tiles: show the saved tile at once, refresh it in the background
            urlPattern: ({ url }) => url.origin === 'https://tiles.openfreemap.org',
            handler: 'StaleWhileRevalidate',
            method: 'GET',
            options: {
              cacheName: 'map-tiles',
              expiration: { maxEntries: 500, maxAgeSeconds: 7 * 24 * 60 * 60 },
              cacheableResponse: { statuses: [0, 200] },
            },
          },
        ],
      },
      devOptions: { enabled: false }, // no service worker in npm run dev, so code changes show at once
    }),
  ],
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
  // Front-end tests (npm test). jsdom is a pretend browser that runs inside Node.
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
  },
})
