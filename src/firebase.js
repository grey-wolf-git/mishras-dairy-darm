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
 * Create a login, or attach to the existing one if it is already there.
 *
 * Returns { uid, created }.
 *
 * Note on the flow: Firebase deliberately returns the SAME error
 * (INVALID_LOGIN_CREDENTIALS) for "no such account" and "wrong password", so we
 * cannot detect an existing account by trying to sign in. Instead we attempt
 * creation and treat "already in use" as the signal - then, only to verify the
 * password matches, we try signing in. If that fails the caller gets a clear
 * "login exists with a different password" message.
 */
export async function createOrAttachAuthUser(email, password) {
  const { initializeApp: initApp, deleteApp } = await import('firebase/app')
  const {
    getAuth: getAuthOf,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
  } = await import('firebase/auth')

  const mkApp = () =>
    initApp(config, `secondary-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`)

  const dispose = async (app) => {
    try {
      await deleteApp(app)
    } catch {
      /* already gone */
    }
  }

  // --- 1. try to create ---
  const appA = mkApp()
  try {
    const cred = await createUserWithEmailAndPassword(getAuthOf(appA), email, password)
    return { uid: cred.user.uid, created: true }
  } catch (err) {
    const code = err?.code ?? ''
    if (code !== 'auth/email-already-in-use') throw err
    // fall through: the account exists, check the password below
  } finally {
    await dispose(appA)
  }

  // --- 2. account exists: does the password match? ---
  const appB = mkApp()
  try {
    const cred = await signInWithEmailAndPassword(getAuthOf(appB), email, password)
    return { uid: cred.user.uid, created: false }
  } catch (err) {
    const code = err?.code ?? ''
    if (
      code === 'auth/invalid-login-credentials' ||
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential'
    ) {
      const e = new Error('login exists with a different password')
      e.code = 'login-exists-wrong-password'
      throw e
    }
    throw err
  } finally {
    // Never signOut() - it would sign the owner out too.
    await dispose(appB)
  }
}
