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
  getDocs,
  writeBatch,
  count,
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
   * Total of a numeric field across a whole collection, computed by Firestore.
   *
   * This is how "all time" totals stay cheap: one aggregate query is billed as
   * a single document read rather than downloading every record. Without it,
   * an all-time profit figure would get slower and costlier every month.
   */
  /**
   * How many records are dated before `cutoff` ('YYYY-MM-DD'), across the
   * whole collection. One aggregate query - a single document read.
   */
  async countBefore(name, field, cutoff) {
    const q = query(colRef(name), where(field, '<', cutoff))
    const snap = await getAggregateFromServer(q, { total: count() })
    return Number(snap.data().total) || 0
  },

  /**
   * Delete every record dated before `cutoff`, across the whole collection,
   * in batches of 400 (Firestore's batch limit is 500 writes). Returns the
   * number of records removed. Used by the "delete old milk records" cleanup.
   */
  async removeBefore(name, field, cutoff) {
    const snap = await getDocs(query(colRef(name), where(field, '<', cutoff)))
    const docs = snap.docs
    let removed = 0
    for (let i = 0; i < docs.length; i += 400) {
      const batch = writeBatch(db)
      for (const d of docs.slice(i, i + 400)) batch.delete(d.ref)
      await batch.commit()
      removed += Math.min(400, docs.length - i)
    }
    return removed
  },

  async sumField(name, field, from = null, dateField = 'date') {
    try {
      const base = from ? query(colRef(name), where(dateField, '>=', from)) : colRef(name)
      const snap = await getAggregateFromServer(base, {
        total: sum(field),
      })
      return Number(snap.data().total) || 0
    } catch (err) {
      console.error(`[firestore] aggregate ${name}.${field} failed`, err)
      return 0
    }
  },
}
