// Firestore backend. Same interface as ./demo.js.
//
// Read-cost discipline (Firestore free tier is 50k reads/day, and a careless
// app can burn that): every screen must query a date range or a single id.
// Nothing here ever lists a whole collection without a bound, except `animals`
// which is bounded by design - a farm has tens of animals, not thousands.
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  limit,
  serverTimestamp,
} from 'firebase/firestore'
import { db } from '../firebase'

function colRef(name) {
  return collection(db, name)
}

export const firestoreRepo = {
  mode: 'live',

  list(name, { where: clauses = [], limitN } = {}) {
    const parts = clauses.map(([field, op, value]) => where(field, op, value))
    if (limitN) parts.push(limit(limitN))
    const q = parts.length ? query(colRef(name), ...parts) : query(colRef(name))

    return (onRows) =>
      onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
          // Sort client-side so we rarely need a composite index.
          rows.sort((a, b) =>
            String(b.date ?? b.createdAt ?? '').localeCompare(
              String(a.date ?? a.createdAt ?? ''),
            ),
          )
          onRows(rows)
        },
        (err) => {
          console.error(`[firestore] ${name} listener failed`, err)
          onRows([])
        },
      )
  },

  async add(name, data) {
    const ref = await addDoc(colRef(name), {
      ...data,
      createdAt: new Date().toISOString(),
      _server: serverTimestamp(),
    })
    return { ...data, id: ref.id }
  },

  async update(name, id, patch) {
    await updateDoc(doc(db, name, id), {
      ...patch,
      updatedAt: new Date().toISOString(),
    })
  },

  async remove(name, id) {
    await deleteDoc(doc(db, name, id))
  },
}
