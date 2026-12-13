import { todayISO } from '../db'

/**
 * Period maths for the dashboard summary card.
 *
 * The card can show a day, a month or a year. All three resolve to the same
 * shape — a [from, to] ISO range for the query, plus the buckets the chart
 * draws — so the screen never branches on which period is active.
 */

const pad = (n) => String(n).padStart(2, '0')

export const isoOf = (d) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** The [from, to] ISO range a (kind, date) pair covers. */
export function boundsFor(kind, date, today) {
  switch (kind) {
    case 'day':
      return [date, date]
    case 'month': {
      const first = new Date(date.y, date.m, 1)
      const last = new Date(date.y, date.m + 1, 0)
      // Never run past today: a month half-lived has half a month of bars.
      const to = isoOf(last) < today ? isoOf(last) : today
      return [isoOf(first), to]
    }
    case 'year': {
      const from = `${date.y}-01-01`
      const to = `${date.y}-12-31` < today ? `${date.y}-12-31` : today
      return [from, to]
    }
    default:
      return [today, today]
  }
}

/**
 * Buckets for the chart.
/**
 * Buckets for the chart, trimmed to the range the period actually covers.
 *
 * Day is one bar. Month is one bar per day so far this month. Year is one bar
 * per month so far this year — 365 bars in a 300-unit viewBox would be 0.8px
 * each, which is a grey smear rather than a chart, so a year answers "which
 * months carried the farm" at month resolution. The totals under the chart
 * stay exact because they are summed from the same rows, not from the bars.
 *
 * `to` trims future buckets: on the 15th, a month view is 15 bars, not 31 with
 * sixteen empty ones. Empty bars ahead of today would read as "no milk" when
 * the days simply have not happened.
 */
export function bucketsFor(kind, date, to, locale = 'en-IN') {
  const all = (() => {
    if (kind === 'day') {
      const [, , d] = date.split('-').map(Number)
      return [{ key: date, label: String(d) }]
    }

    if (kind === 'month') {
      const last = new Date(date.y, date.m + 1, 0).getDate()
      return Array.from({ length: last }, (_, i) => {
        const day = i + 1
        const iso = `${date.y}-${pad(date.m + 1)}-${pad(day)}`
        // A one-digit day number keeps the axis from crowding at 31 bars.
        return { key: iso, label: String(day) }
      })
    }

    // Year: twelve month buckets. Short names ("Jan", "Feb") rather than
    // initials — three Js and two As on one axis is a puzzle, and twelve bars
    // leave room for the extra letters.
    return Array.from({ length: 12 }, (_, m) => {
      const first = new Date(date.y, m, 1)
      return {
        key: `${date.y}-${pad(m + 1)}`,
        label: first.toLocaleDateString(locale, { month: 'short' }),
      }
    })
  })()

  if (!to) return all
  // Month keys are prefixes of day keys, so a plain string compare works for
  // both: '2025-03' <= '2025-03-15' keeps March, '2025-04' does not.
  const kept = all.filter((b) => b.key <= to)
  return kept.length ? kept : all.slice(0, 1)
}

/**
 * Fold milk rows into the buckets. `rows` are raw records with `date` and
 * `litres`; each is dropped into the bucket its date (or month) falls in.
 * Returns { labels, values } with one entry per bucket, in order, zero-filled.
 */
export function foldMilk(kind, buckets, rows) {
  const totals = new Map()
  for (const b of buckets) totals.set(b.key, 0)
  for (const r of rows) {
    const key = kind === 'year' ? String(r.date).slice(0, 7) : r.date
    if (totals.has(key)) {
      totals.set(key, totals.get(key) + (Number(r.litres) || 0))
    }
  }
  return buckets.map((b) => ({
    label: b.label,
    value: Math.round((totals.get(b.key) || 0) * 10) / 10,
  }))
}

/** A default anchor for each kind, pointing at the current period. */
export function anchorForToday() {
  const today = todayISO()
  const [y, m] = today.split('-').map(Number)
  return { day: today, month: { y, m: m - 1 }, year: { y } }
}
