// Firebase initialisation.
//
// Reads config from .env.local. If the config is missing the app runs in DEMO
// MODE (see ./db/demo.js) - data is stored in this browser only and there is
// no sign-in. That lets the app be used and tested before Firebase is set up.
import { initializeApp } from 'firebase/app'
import {
  getAuth,
  setPersistence,
  browserLocalPersistence,
} from 'firebase/auth'
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore'

const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const isConfigured = Boolean(config.apiKey && config.projectId)

let app = null
let auth = null
let db = null

if (isConfigured) {
  app = initializeApp(config)
  auth = getAuth(app)
  // Keep the user signed in across app restarts, which matters on a phone that
  // gets closed and reopened all day.
  setPersistence(auth, browserLocalPersistence).catch(() => {})

  // Persistent cache = offline writes queue up and sync themselves when the
  // phone gets signal again. This is the whole reason we chose Firestore.
  db = initializeFirestore(app, {
    localCache: persistentLocalCache({
      tabManager: persistentMultipleTabManager(),
    }),
  })
}

export { app, auth, db }
