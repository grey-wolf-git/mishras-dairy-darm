import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, getDoc, setDoc, updateDoc, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase'
import { isDemo } from '../db'

const AuthContext = createContext(null)

const DEMO_UID = 'demo-user'

/**
 * Auth + profile.
 *
 * Every user has a document in the Firestore `profiles` collection:
 *   profiles/{uid} = { email, displayName, role, phone, createdAt }
 *
 * Every account is a super_owner for now: full access to records and people.
 * The role is still stored in the database, so finer roles can be introduced
 * later without changing the data model.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(true)

  // ---- demo mode: a fake local user so the app is usable without Firebase ----
  useEffect(() => {
    if (!isDemo) return
    setUser({ uid: DEMO_UID, email: 'demo@farm.local' })
    setAuthReady(true)
  }, [])

  useEffect(() => {
    if (isDemo) return
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setAuthReady(true)
      if (!u) {
        setProfile(null)
        setProfileLoading(false)
      }
    })
  }, [])

  // ---- load the profile, creating it on first sign-in ----
  useEffect(() => {
    if (!user) return

    if (isDemo) {
      setProfile({
        id: user.uid,
        email: user.email,
        displayName: 'Demo User',
        role: 'owner',
        phone: '',
      })
      setProfileLoading(false)
      return
    }

    let cancelled = false
    let unsub = null

    async function loadOrCreate() {
      setProfileLoading(true)
      const ref = doc(db, 'profiles', user.uid)

      try {
        const snap = await getDoc(ref)
        if (cancelled) return

        if (!snap.exists()) {
          const fresh = {
            email: user.email,
            displayName: user.email.split('@')[0],
            role: 'super_owner',
            phone: '',
            createdAt: new Date().toISOString(),
          }
          await setDoc(ref, fresh)
          if (cancelled) return
          setProfile({ id: user.uid, ...fresh })
        } else {
          setProfile({ id: user.uid, ...snap.data() })
        }

        // Live updates, so a role change by the owner appears immediately.
        unsub = onSnapshot(
          ref,
          (s) => {
            if (s.exists() && !cancelled) setProfile({ id: user.uid, ...s.data() })
          },
          () => {},
        )
      } catch (err) {
        console.error('[profile] failed', err)
        if (!cancelled) {
          setProfile({
            id: user.uid,
            email: user.email,
            displayName: user.email.split('@')[0],
            role: 'worker',
            phone: '',
          })
        }
      } finally {
        if (!cancelled) setProfileLoading(false)
      }
    }

    loadOrCreate()
    return () => {
      cancelled = true
      if (unsub) unsub()
    }
  }, [user])

  /** Anyone may edit their own display name and phone. */
  const saveProfile = useCallback(
    async (patch) => {
      if (!user) return
      setProfile((p) => ({ ...p, ...patch }))
      if (isDemo) return
      await updateDoc(doc(db, 'profiles', user.uid), patch)
    },
    [user],
  )

  /** Owner-only: change another user's role. */
  const setUserRole = useCallback(async (uid, role) => {
    if (isDemo) return
    await updateDoc(doc(db, 'profiles', uid), { role })
  }, [])

  const value = useMemo(
    () => ({
      user,
      authReady,
      profile,
      profileLoading,
      role: profile?.role ?? null,
      // Owner-level access: edit and delete records.
      // Single-role model: every account has full access.
      isOwner: true,
      isSuperOwner: true,
      displayName: profile?.displayName || user?.email?.split('@')[0] || '',
      saveProfile,
      setUserRole,
    }),
    [user, authReady, profile, profileLoading, saveProfile, setUserRole],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}
