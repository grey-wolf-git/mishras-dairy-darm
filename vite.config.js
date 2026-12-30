import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  build: {
    // Split the big, rarely-changing libraries into their own long-cached
    // chunks. The app shell then downloads in parallel with Firebase instead
    // of waiting behind it, and a code change only invalidates the small app
    // chunk - not the whole vendor bundle.
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (id.includes('@firebase') || id.includes('/firebase/')) return 'vendor-firebase'
          if (id.includes('react-router')) return 'vendor-router'
          if (id.includes('react-dom') || id.includes('/react/')) return 'vendor-react'
          return 'vendor'
        },
      },
    },
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // Branding is always English, so the manifest is an explicit file rather
      // than being generated from translated strings.
      manifest: false,
      includeAssets: [
        'favicon.svg',
        'manifest.json',
        'icon-192.png',
        'icon-512.png',
        'icon-maskable-512.png',
        'logo-mark.png',
        'brand/navbar-logo.png',
      ],
      workbox: {
        globPatterns: [
          '**/*.{js,css,html,svg,png,json,woff2}',
          '!**/brand/logo0*.png',
        ],
        // Large brand source art dropped in public/ is not part of the app
        // shell; keep it out of the precache manifest (and build).
        globIgnores: [
          'Mishra*/**',
          'mishras_dairy_farm_logo.*',
        ],
        // Never cache Firebase / Google endpoints - Firestore handles its own
        // offline cache and stale API responses would be worse than no cache.
        navigateFallbackDenylist: [/^\/__/],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/fonts\.(googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: {
              cacheName: 'google-fonts',
              expiration: { maxEntries: 10, maxAgeSeconds: 60 * 60 * 24 * 365 },
            },
          },
        ],
      },
    }),
  ],
})
