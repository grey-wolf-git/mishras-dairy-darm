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
  getAggregateFromServer,
  sum,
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

  /**
   * Total of a numeric field, optionally restricted to specific source values.
   * Used for purchase cost: animals bought vs. animals born on the farm.
   */
  async sumFieldWhere(name, field, clauses = []) {
    try {
      const parts = clauses.map(([f, op, v]) => where(f, op, v))
      const q = query(colRef(name), ...parts)
      const snap = await getAggregateFromServer(q, { total: sum(field) })
      return Number(snap.data().total) || 0
    } catch (err) {
      console.error(`[firestore] aggregate ${name}.${field} failed`, err)
      return 0
    }
  },

  /**
   * Total of a numeric field across a whole collection, computed by Firestore.
   *
   * This is how "all time" totals stay cheap: one aggregate query is billed as
   * a single document read rather than downloading every record. Without it,
   * an all-time profit figure would get slower and costlier every month.
   */
  async sumField(name, field) {
    try {
      const snap = await getAggregateFromServer(colRef(name), {
        total: sum(field),
      })
      return Number(snap.data().total) || 0
    } catch (err) {
      console.error(`[firestore] aggregate ${name}.${field} failed`, err)
      return 0
    }
  },
}
