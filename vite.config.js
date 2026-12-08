import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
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
