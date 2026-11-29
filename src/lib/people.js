// People management: create a login + profile, change role, remove.
//
// Creating a login needs the secondary Firebase app so the signed-in owner is
// not replaced by the new user.
import { doc, getDoc, setDoc, deleteDoc, updateDoc } from 'firebase/firestore'
import { db, createOrAttachAuthUser } from '../firebase'
import { isDemo, repo } from '../db'

export const EMPTY = {
  displayName: '',
  email: '',
  password: '',
  phone: '',
  role: 'worker',
}

/**
 * Login identifiers.
 *
 * People can sign in with any of these, all free and offline-friendly:
 *   - a mobile number   9876543210
 *   - a short name      ramesh
 *   - a real email      ramesh@example.com
 *
 * Whatever they type is turned into a single internal address (see
 * toLoginEmail) which is never emailed anywhere - it is only a key.
 */
export const LOGIN_DOMAIN = 'mishradairyfarm.local'

/** Digits only, with the India country code stripped. Accepts +91, 0 prefixes. */
export function normalisePhone(input) {
  const digits = String(input || '').replace(/\D/g, '')
  if (!digits) return ''
  // 919876543210 -> 9876543210
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2)
  // 09876543210 -> 9876543210
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1)
  return digits
}

/** True for any 10-digit Indian mobile number (starting 6-9). */
export function isValidPhone(input) {
  return /^[6-9]\d{9}$/.test(normalisePhone(input))
}

/** Turn whatever they typed into a valid login address. */
export function toLoginEmail(input) {
  const raw = String(input || '').trim()
  if (!raw) return ''
  if (raw.includes('@')) return raw.toLowerCase()

  // A phone number becomes ph-<digits>, so it can never collide with a name.
  const digits = normalisePhone(raw)
  const looksLikePhone = /^\+?[\d\s-]{10,}$/.test(raw) && digits.length >= 10
  if (looksLikePhone) return `ph-${digits}@${LOGIN_DOMAIN}`

  return `${raw.toLowerCase().replace(/\s+/g, '')}@${LOGIN_DOMAIN}`
}

/** True when the input can become a login (phone, simple name, or email). */
export function isValidLogin(input) {
  const raw = String(input || '').trim()
  if (!raw) return false
  if (raw.includes('@')) return /^\S+@\S+\.\S+$/.test(raw)
  // Ten or more digits: treat as a phone number.
  const digits = normalisePhone(raw)
  if (/^\+?[\d\s-]{10,}$/.test(raw)) return isValidPhone(raw)
  // Otherwise a simple username: letters, digits, dot, underscore, hyphen.
  return /^[a-zA-Z0-9._-]{3,}$/.test(raw.replace(/\s+/g, '')) && digits.length < 10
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
  // `email` here is what the person typed: a mobile number, a name, or an email.
  const cleanEmail = toLoginEmail(email)
  // Their contact number is the number they sign in with.
  const contactPhone = phone?.trim() || normalisePhone(email)

  if (isDemo) {
    await repo.add('profiles', {
      email: cleanEmail,
      displayName: displayName.trim(),
      phone: contactPhone,
      role,
    })
    return
  }

  // A login for this number may already exist from a person who was removed
  // earlier: removing a person deletes their profile, not their login (that
  // needs the Admin SDK). Rather than failing with "already in use", attach a
  // fresh profile to the existing login.
  const { uid } = await createOrAttachAuthUser(cleanEmail, password)

  // 2. Create the profile document tied to that uid. setDoc overwrites, so a
  //    re-added person simply gets their details back.
  await setDoc(doc(db, 'profiles', uid), {
    email: cleanEmail,
    displayName: displayName.trim(),
    phone: contactPhone,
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