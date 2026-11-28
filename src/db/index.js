// Chooses the backend and exposes a tiny, stable API to the rest of the app.
//
// If Firebase config is present -> Firestore (shared, offline-capable).
// Otherwise                     -> localStorage demo mode (this browser only).
import { isConfigured } from '../firebase'
import { demoRepo } from './demo'
import { firestoreRepo } from './firestore'

export const repo = isConfigured ? firestoreRepo : demoRepo
export const isDemo = !isConfigured

export const COLLECTIONS = {
  animals: 'animals',
  milk: 'milk',
  expenses: 'expenses',
  income: 'income',
  careEvents: 'careEvents',
  settings: 'settings',
}

// --- date helpers shared by every screen -------------------------------
// Store dates as 'YYYY-MM-DD' strings: they sort lexicographically, which is
// exactly what Firestore range queries want, and they are timezone-stable
// (no UTC shift putting tonight's milk on tomorrow's date).

export function todayISO() {
  const d = new Date()
  const p = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function monthBounds(year, monthIndex) {
  const p = (n) => String(n).padStart(2, '0')
  const first = `${year}-${p(monthIndex + 1)}-01`
  const lastDay = new Date(year, monthIndex + 1, 0).getDate()
  const last = `${year}-${p(monthIndex + 1)}-${p(lastDay)}`
  return [first, last]
}

export function currentMonthBounds() {
  const now = new Date()
  return monthBounds(now.getFullYear(), now.getMonth())
}

export function formatDate(iso, lang) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d)
  return dt.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

export function formatMoney(n) {
  const v = Number(n) || 0
  return v.toLocaleString('en-IN', { maximumFractionDigits: 0 })
}
