// Derived animal state.
//
// Nothing here is stored twice: `lactating` and `pregnant` are saved on the
// animal, and everything else (due for dry-off, calving soon, days remaining)
// is computed from those flags plus dates, so it can never go stale.

import { CALVING_SOON_DAYS, DRY_OFF_DAYS_BEFORE_CALVING } from '../constants'

const DAY_MS = 24 * 60 * 60 * 1000

/** Whole days from `from` to `to` (both 'YYYY-MM-DD'). Negative if past. */
export function daysBetween(from, to) {
  if (!from || !to) return null
  const [y1, m1, d1] = from.split('-').map(Number)
  const [y2, m2, d2] = to.split('-').map(Number)
  const a = Date.UTC(y1, m1 - 1, d1)
  const b = Date.UTC(y2, m2 - 1, d2)
  return Math.round((b - a) / DAY_MS)
}

/** Subtract days from a 'YYYY-MM-DD' string. */
export function minusDays(iso, days) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d) - days * DAY_MS)
  return dt.toISOString().slice(0, 10)
}

/** Add days to a 'YYYY-MM-DD' string. */
export function plusDays(iso, days) {
  if (!iso) return ''
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d) + days * DAY_MS)
  return dt.toISOString().slice(0, 10)
}

// A cow carries for about 283 days and a buffalo for about 310. The farm
// keeps only these two, so the expected calving date is predicted from the
// pregnancy (service) date with the right one of the two.
export const GESTATION_DAYS = { cow: 283, buffalo: 310 }

// A cow/buffalo comes back into heat roughly every three weeks, and the farm
// deworms about every three months. Both are steady rules of thumb, so the
// next date is derived from the last one the farmer recorded.
export const HEAT_CYCLE_DAYS = 21
export const DEWORM_INTERVAL_DAYS = 90

/** Next expected heat, about three weeks after the last one recorded. */
export function nextHeatDate(lastHeat) {
  return lastHeat ? plusDays(lastHeat, HEAT_CYCLE_DAYS) : ''
}

/** Next deworming due, about three months after the last one recorded. */
export function nextDewormDate(lastDeworm) {
  return lastDeworm ? plusDays(lastDeworm, DEWORM_INTERVAL_DAYS) : ''
}

/** Predicted calving date from the date the animal was bred and its type. */
export function predictCalvingDate(serviceDate, type) {
  if (!serviceDate) return ''
  return plusDays(serviceDate, GESTATION_DAYS[type === 'buffalo' ? 'buffalo' : 'cow'])
}

/** Age from date of birth, as { years, months, totalMonths }. */
export function ageFromDob(dob, today) {
  if (!dob) return null
  const totalDays = daysBetween(dob, today)
  if (totalDays == null || totalDays < 0) return null
  const totalMonths = Math.floor(totalDays / 30.4375)
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    totalMonths,
  }
}

/**
 * The animal's practical state, for badges and the dashboard.
 *
 * Returns:
 *   breeding  - 'pregnant' | 'not_pregnant' | 'unknown'
 *   milk      - 'lactating' | 'dry'
 *   flags     - array of short attention flags: 'calving_soon', 'dry_off_due'
 *   daysToCalving - number | null
 */
export function animalState(animal, today) {
  const pregnant = Boolean(animal.pregnant)
  const lactating = Boolean(animal.lactating)

  const daysToCalving = pregnant ? daysBetween(today, animal.expectedCalvingDate) : null

  const flags = []
  if (pregnant && daysToCalving != null) {
    if (daysToCalving >= 0 && daysToCalving <= CALVING_SOON_DAYS) flags.push('calving_soon')
    // Dry-off is due when we are inside the dry period window and still milking.
    const dryOffDueAt = minusDays(animal.expectedCalvingDate, DRY_OFF_DAYS_BEFORE_CALVING)
    const daysToDryOff = daysBetween(today, dryOffDueAt)
    if (lactating && daysToDryOff != null && daysToDryOff <= 0 && daysToCalving >= 0) {
      flags.push('dry_off_due')
    }
  }

  return {
    pregnant,
    lactating,
    breeding: pregnant ? 'pregnant' : 'not_pregnant',
    milk: lactating ? 'lactating' : 'dry',
    daysToCalving,
    flags,
  }
}

/**
 * Animals that should appear in milk-entry pickers.
 *
 * One place, so every screen agrees: an animal counts as milking only if it is
 * marked lactating, still on the farm, and not a bull. Previously the pickers
 * only checked status, so an animal marked "not milking" could still be
 * selected - which made the flag look like it did nothing.
 */
export function milkingAnimals(animals) {
  return (animals || []).filter(
    (a) =>
      a.lactating === true &&
      a.status !== 'sold' &&
      a.status !== 'died' &&
      a.type !== 'bull',
  )
}

/** True if the animal needs attention today. */
export function needsAttention(animal, today) {
  if (animal.status === 'ill' || animal.status === 'needs_care') return true
  const state = animalState(animal, today)
  return state.flags.includes('calving_soon') || state.flags.includes('dry_off_due')
}
