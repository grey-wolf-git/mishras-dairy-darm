import { useApp } from '../context/AppContext'

/**
 * A small period switch — Day · Month · Year — with the previous/next arrows
 * and the period's name beside it.
 *
 * Deliberately separate from DateRange: that control is a full Metabase-style
 * panel with an overlay, custom from/to fields and ten presets, which is right
 * when someone is picking an arbitrary range for a report. Here the question
 * is much narrower — "show me this day / this month / this year" — and it sits
 * in a card header next to the chart, so it has to stay one or two lines tall
 * and never open a panel over the card.
 *
 * `kind` is 'day' | 'month' | 'year'. `date` is the anchor: an ISO string for
 * 'day', and { y, m } (m 0-based) or { y } for the wider kinds. The parent
 * owns that state and does the bounds arithmetic, so this component stays
 * presentational and has no opinion about where the data comes from.
 */

const pad = (n) => String(n).padStart(2, '0')

function stepDate(kind, date, dir) {
  if (kind === 'day') {
    const [y, m, d] = date.split('-').map(Number)
    const dt = new Date(y, m - 1, d + dir)
    return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`
  }
  if (kind === 'month') {
    const dt = new Date(date.y, date.m + dir, 1)
    return { y: dt.getFullYear(), m: dt.getMonth() }
  }
  return { y: date.y + dir }
}

/**
 * Whether the arrows may advance. There is no milk in the future, so the
 * forward arrow stops at the current period — on today's date, this month, or
 * this year. It used to test only for *past* today, which left the arrow live
 * on today itself and let a tap step into a guaranteed-empty tomorrow.
 */
function atCurrentPeriod(kind, date, today) {
  const [ty, tm] = today.split('-').map(Number)
  if (kind === 'day') return date >= today
  if (kind === 'month') {
    return date.y > ty || (date.y === ty && date.m >= tm - 1)
  }
  return date.y >= ty
}

export default function PeriodFilter({ kind, date, today, onKind, onDate }) {
  const { t, lang } = useApp()
  const loc = lang === 'hi' ? 'hi-IN' : 'en-IN'

  const label = (() => {
    if (kind === 'day') {
      const [y, m, d] = date.split('-').map(Number)
      return new Date(y, m - 1, d).toLocaleDateString(loc, {
        day: 'numeric',
        month: 'short',
      })
    }
    if (kind === 'month') {
      return new Date(date.y, date.m, 1).toLocaleDateString(loc, {
        month: 'short',
        year: 'numeric',
      })
    }
    return String(date.y)
  })()

  const atPresent = atCurrentPeriod(kind, date, today)

  const kinds = [
    { value: 'day', label: t('periodDay') },
    { value: 'month', label: t('periodMonth') },
    { value: 'year', label: t('periodYear') },
  ]

  return (
    <div className="period">
      <div className="period-tabs" role="group" aria-label={t('periodLabel')}>
        {kinds.map((k) => (
          <button
            key={k.value}
            type="button"
            className="period-tab"
            aria-pressed={kind === k.value}
            onClick={() => onKind(k.value)}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div className="period-nav">
        <button
          type="button"
          className="period-arrow"
          aria-label={t('previous')}
          onClick={() => onDate(stepDate(kind, date, -1))}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14.5 5 8 12l6.5 7" />
          </svg>
        </button>

        <span className="period-label" aria-live="polite">
          {label}
        </span>

        <button
          type="button"
          className="period-arrow"
          aria-label={t('next')}
          disabled={atPresent}
          onClick={() => onDate(stepDate(kind, date, 1))}
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9.5 5 16 12l-6.5 7" />
          </svg>
        </button>
      </div>
    </div>
  )
}
