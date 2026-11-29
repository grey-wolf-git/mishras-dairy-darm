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

/**
 * Create a new login without disturbing the current one.
 *
 * Creating a user with the normal `auth` instance signs the *current* user out
 * and signs in the new one. Using a second, throwaway Firebase app instance
 * keeps the owner signed in while a worker account is created.
 *
 * Returns the new user's uid.
 */
export async function createAuthUser(email, password) {
  const { initializeApp: initApp, deleteApp } = await import('firebase/app')
  const { getAuth: getAuthOf, createUserWithEmailAndPassword } = await import('firebase/auth')

  const secondary = initApp(config, `secondary-${Date.now()}`)
  try {
    const secondaryAuth = getAuthOf(secondary)

    // Do NOT call signOut() on this instance. Firebase auth shares one
    // persistence key across app instances, so signing out here would also
    // sign the owner out - and the follow-up profile write would then fail
    // with PERMISSION_DENIED. Deleting the app instance is enough.
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password)
    return cred.user.uid
  } finally {
    await deleteApp(secondary)
  }
}

/** Set a user's password from the owner's session (secondary app again). */
export async function setAuthPassword(email, newPassword) {
  const { initializeApp: initApp, deleteApp } = await import('firebase/app')
  const { getAuth: getAuthOf, signInWithEmailAndPassword, updatePassword, signOut: signOutOf } =
    await import('firebase/auth')

  const secondary = initApp(config, `secondary-pw-${Date.now()}`)
  try {
    const a = getAuthOf(secondary)
    const cred = await signInWithEmailAndPassword(a, email, newPassword)
    void cred
    await updatePassword(cred.user, newPassword)
    await signOutOf(a)
  } finally {
    await deleteApp(secondary)
  }
}
