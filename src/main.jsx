import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { registerSW } from 'virtual:pwa-register'
import './index.css'
import App from './App.jsx'
import { isDemo } from './db'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

if (isDemo) {
  console.info(
    "[Mishra's Dairy Farm] Demo mode: no cloud config found, data stays in this browser only.",
  )
}

/**
 * Keep the installed app up to date.
 *
 * A service worker keeps serving the old build until the new one is activated,
 * which made app updates invisible on phones for hours. This checks for a new
 * version on every launch and hourly, and reloads once on its own so the user
 * always ends up on the current build.
 *
 * The reload guard prevents a loop if two versions ever flash back and forth.
 */
if ('serviceWorker' in navigator) {
  const RELOAD_KEY = 'vdf:sw-reloaded'

  const updateSW = registerSW({
    onNeedRefresh() {
      // A new build is waiting. Reload once to pick it up.
      if (sessionStorage.getItem(RELOAD_KEY)) return
      sessionStorage.setItem(RELOAD_KEY, '1')
      updateSW(true)
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return

      // Coming back to the app is the most common moment to be on an old build.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') registration.update()
      })

      // Long-lived open tabs and installed apps still get refreshed.
      setInterval(() => registration.update(), 60 * 60 * 1000)

      // Clear the guard shortly after a reload, so the NEXT update still works.
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        setTimeout(() => sessionStorage.removeItem(RELOAD_KEY), 5000)
      })

      // Check immediately on launch - waiting for visibilitychange means an
      // app opened and left open never notices a new build.
      registration.update().catch(() => {})

      // A brand-new worker activating means the page is still running old code
      // until it reloads. Do that once, guarded, so users never sit on a stale
      // build and think features are broken.
      navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (sessionStorage.getItem(RELOAD_KEY)) return
        sessionStorage.setItem(RELOAD_KEY, '1')
        window.location.reload()
      })
    },
  })
}
