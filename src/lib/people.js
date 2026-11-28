// People management: create a login + profile, change role, remove.
//
// Creating a login needs the secondary Firebase app so the signed-in owner is
// not replaced by the new user.
import { doc, getDoc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore'
import { db, createAuthUser } from '../firebase'
import { isDemo, repo } from '../db'

export const EMPTY = {
  displayName: '',
  email: '',
  password: '',
  phone: '',
  role: 'worker',
}

/**
 * Workers often have no email. They type a simple name ("ramesh") and the app
 * turns it into a real address by appending this domain. Nothing is ever sent
 * to it - it is only a login identifier.
 */
export const LOGIN_DOMAIN = 'mishradairyfarm.local'

/** Turn what the user typed into a valid login address. */
export function toLoginEmail(input) {
  const v = String(input || '').trim().toLowerCase().replace(/\s+/g, '')
  if (!v) return ''
  return v.includes('@') ? v : `${v}@${LOGIN_DOMAIN}`
}

/** True when the input can become a login (an email, or a simple username). */
export function isValidLogin(input) {
  const raw = String(input || '').trim()
  if (!raw) return false
  if (raw.includes('@')) return /^\S+@\S+\.\S+$/.test(raw)
  // A simple username: letters, digits, dot, underscore, hyphen.
  return /^[a-zA-Z0-9._-]{3,}$/.test(raw.replace(/\s+/g, ''))
}

/** Claim the owner role for the very first account. */
export async function claimOwnerIfFirst(uid) {
  if (isDemo) return
  try {
    const owners = await getOwnerIndex()
    if (owners) return
    await updateDoc(doc(db, 'profiles', uid), { role: 'owner' })
    // Marker so rules can answer "does an owner exist" cheaply.
    await setDoc(doc(db, 'roleIndex', 'owner'), { uid, at: new Date().toISOString() })
  } catch (err) {
    console.error('[people] claimOwner failed', err)
  }
}

async function getOwnerIndex() {
  const snap = await getDoc(doc(db, 'roleIndex', 'owner'))
  return snap.exists()
}

export async function createPerson({ displayName, email, password, phone, role }) {
  const cleanEmail = toLoginEmail(email)

  if (isDemo) {
    await repo.add('profiles', {
      email: cleanEmail,
      displayName: displayName.trim(),
      phone: phone.trim(),
      role,
    })
    return
  }

  // 1. Create the login (owner stays signed in - secondary app instance).
  const uid = await createAuthUser(cleanEmail, password)

  // 2. Create the profile document tied to that uid.
  await setDoc(doc(db, 'profiles', uid), {
    email: cleanEmail,
    displayName: displayName.trim(),
    phone: phone.trim(),
    role,
    createdAt: new Date().toISOString(),
  })

  return uid
}

export async function changeRole(uid, role) {
  if (isDemo) return
  await updateDoc(doc(db, 'profiles', uid), { role })
  if (role === 'owner') {
    await setDoc(doc(db, 'roleIndex', 'owner'), { uid, at: new Date().toISOString() })
  }
}

/**
 * Removes the person's profile. The login itself must be removed in the
 * Firebase console - deleting another user's auth account requires the Admin
 * SDK, which needs a paid plan. The profile removal is what removes them from
 * the app; their login then has no data access beyond creating a fresh
 * 'worker' profile for itself.
 */
export async function deletePerson(profile) {
  if (isDemo) return
  await deleteDoc(doc(db, 'profiles', profile.id))
}

/** True when this uid owns the farm. */
export async function isOwnerUid(uid) {
  if (isDemo) return true
  const snap = await getDoc(doc(db, 'profiles', uid))
  return snap.exists() && snap.data().role === 'owner'
}