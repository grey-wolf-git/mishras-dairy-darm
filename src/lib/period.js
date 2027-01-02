// Reporting period helpers.
//
// Profit and loss are counted from 1 January 2027 onwards. Older milk records
// were removed for that reason, and every profit figure that spans "all time"
// (Home's profit card, Reports' All time range) starts from this date instead
// of from the first record ever entered. Expenses and income are not cut off:
// all of them count in the period they are dated.
export const REPORT_START = '2027-01-01'

/** True when a 'YYYY-MM-DD' date falls inside the reporting period. */
export function inReportPeriod(iso) {
  return Boolean(iso) && String(iso) >= REPORT_START
}

/** Clamp a [from, to] range so it never starts before the reporting period. */
export function clampToReportStart(from) {
  return !from || from < REPORT_START ? REPORT_START : from
}
