import { useEffect, useMemo, useState } from 'react'
import { repo } from '../db'

/**
 * Subscribe to a collection, backed by whichever repo is active.
 *
 * `where` is an array of [field, op, value] tuples, e.g.
 *   [['date', '==', '2025-01-14']]
 * Callers may build that array inline on every render; it is serialised to a
 * string to derive a stable dependency, so an equal query never re-subscribes.
 */
export function useCollection(name, { where, limitN } = {}) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)

  const spec = JSON.stringify({ where: where ?? null, limitN: limitN ?? null })

  const subscription = useMemo(() => JSON.parse(spec), [spec])

  useEffect(() => {
    setLoading(true)
    const start = repo.list(name, {
      where: subscription.where ?? undefined,
      limitN: subscription.limitN ?? undefined,
    })
    const stop = start((next) => {
      setRows(next)
      setLoading(false)
    })
    return () => stop?.()
  }, [name, subscription])

  return { rows, loading }
}

/** Today's milk rows, morning and evening. */
export function useMilkForDate(date) {
  return useCollection('milk', { where: [['date', '==', date]] })
}

/** Milk rows inside a month: [first, last] ISO strings. */
export function useMilkForMonth(bounds) {
  const [first, last] = bounds
  return useCollection('milk', {
    where: [
      ['date', '>=', first],
      ['date', '<=', last],
    ],
  })
}

// Range hooks. These work for a month OR a year - the caller passes bounds.
export function useMilkInRange(bounds) {
  const [first, last] = bounds
  return useCollection('milk', {
    where: [
      ['date', '>=', first],
      ['date', '<=', last],
    ],
  })
}

export function useExpensesInRange(bounds) {
  const [first, last] = bounds
  return useCollection('expenses', {
    where: [
      ['date', '>=', first],
      ['date', '<=', last],
    ],
  })
}

export function useIncomeInRange(bounds) {
  const [first, last] = bounds
  return useCollection('income', {
    where: [
      ['date', '>=', first],
      ['date', '<=', last],
    ],
  })
}

export function useExpensesForMonth(bounds) {
  const [first, last] = bounds
  return useCollection('expenses', {
    where: [
      ['date', '>=', first],
      ['date', '<=', last],
    ],
  })
}

export function useIncomeForMonth(bounds) {
  const [first, last] = bounds
  return useCollection('income', {
    where: [
      ['date', '>=', first],
      ['date', '<=', last],
    ],
  })
}

/** Care events due on or before a date - the reminder list. */
export function useCareDue(onOrBefore) {
  return useCollection('careEvents', {
    where: [['nextDueDate', '<=', onOrBefore]],
  })
}

/**
 * All-time total of a numeric field in a collection.
 *
 * Uses a Firestore aggregate (one document read, regardless of how many records
 * exist), so "total profit since day one" stays cheap forever.
 */
export function useTotal(name, field) {
  const [total, setTotal] = useState(0)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    repo
      .sumField(name, field)
      .then((v) => {
        if (!cancelled) {
          setTotal(v)
          setLoading(false)
        }
      })
      .catch(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [name, field])

  return { total, loading }
}
