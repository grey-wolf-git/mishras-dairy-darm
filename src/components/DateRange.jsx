import { useMemo, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { todayISO } from '../db'
import { DUR_FAST, EASE_OUT } from '../lib/motion'
import { CalendarIcon, CloseIcon } from './icons'

/**
 * A single date-range control, in the manner of Metabase's date filter.
 *
 * Collapsed it shows one line ("This month", "Last 7 days", "1 Nov – 15 Nov").
 * Tapping it opens presets plus a custom start/end range. Everything resolves
 * to a [from, to] pair of 'YYYY-MM-DD' strings, so callers never deal with
 * months, years or offsets themselves.
 */

const pad = (n) => String(n).padStart(2, '0')
const iso = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

function startOfWeek(d) {
  // Monday-based week, which is how farms think about "this week".
  const copy = new Date(d)
  const day = copy.getDay()
  const diff = day === 0 ? 6 : day - 1
  copy.setDate(copy.getDate() - diff)
  return copy
}

function daysAgo(n) {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return d
}

/** All the presets, each returning { key, labelKey|label, bounds() }. */
function buildPresets(t) {
  return [
    {
      key: 'today',
      label: t('presetToday'),
      bounds: () => [todayISO(), todayISO()],
    },
    {
      key: 'yesterday',
      label: t('presetYesterday'),
      bounds: () => {
        const d = iso(daysAgo(1))
        return [d, d]
      },
    },
    {
      key: 'last7',
      label: t('presetLast7'),
      bounds: () => [iso(daysAgo(6)), todayISO()],
    },
    {
      key: 'last30',
      label: t('presetLast30'),
      bounds: () => [iso(daysAgo(29)), todayISO()],
    },
    {
      key: 'thisWeek',
      label: t('presetThisWeek'),
      bounds: () => [iso(startOfWeek(new Date())), todayISO()],
    },
    {
      key: 'thisMonth',
      label: t('presetThisMonth'),
      bounds: () => {
        const n = new Date()
        return [iso(new Date(n.getFullYear(), n.getMonth(), 1)), todayISO()]
      },
    },
    {
      key: 'lastMonth',
      label: t('presetLastMonth'),
      bounds: () => {
        const n = new Date()
        const first = new Date(n.getFullYear(), n.getMonth() - 1, 1)
        const last = new Date(n.getFullYear(), n.getMonth(), 0)
        return [iso(first), iso(last)]
      },
    },
    {
      key: 'thisYear',
      label: t('presetThisYear'),
      bounds: () => [`${new Date().getFullYear()}-01-01`, todayISO()],
    },
    {
      key: 'lastYear',
      label: t('presetLastYear'),
      bounds: () => {
        const y = new Date().getFullYear() - 1
        return [`${y}-01-01`, `${y}-12-31`]
      },
    },
    {
      key: 'all',
      label: t('presetAllTime'),
      bounds: () => ['1970-01-01', todayISO()],
    },
  ]
}

export default function DateRange({ value, onChange }) {
  const { t, lang } = useApp()
  const [open, setOpen] = useState(false)

  const presets = useMemo(() => buildPresets(t), [t])

  const activePreset = presets.find(
    (p) => value.key === p.key || (value.from === p.bounds()[0] && value.to === p.bounds()[1]),
  )

  const label = (() => {
    if (value.key === 'custom') {
      const f = new Date(value.from)
      const tt = new Date(value.to)
      const opts = { day: 'numeric', month: 'short' }
      const loc = lang === 'hi' ? 'hi-IN' : 'en-IN'
      return `${f.toLocaleDateString(loc, opts)} – ${tt.toLocaleDateString(loc, opts)}`
    }
    return activePreset ? activePreset.label : t('customRange')
  })()

  const apply = (preset) => {
    const [from, to] = preset.bounds()
    onChange({ key: preset.key, from, to })
    setOpen(false)
  }

  const applyCustom = (from, to) => {
    onChange({ key: 'custom', from, to })
  }

  return (
    <div className="daterange">
      <button
        type="button"
        className="daterange-btn"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="daterange-icon" aria-hidden="true">
          <CalendarIcon size={17} />
        </span>
        <span className="daterange-label">{label}</span>
        <span className="daterange-chevron" aria-hidden="true">
          {open ? <CloseIcon size={14} /> : <CalendarIcon size={14} />}
        </span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <m.div
            className="daterange-panel"
            initial={{ opacity: 0, height: 0, marginTop: 0 }}
            animate={{ opacity: 1, height: 'auto', marginTop: 8, transition: { duration: 0.2, ease: EASE_OUT } }}
            exit={{ opacity: 0, height: 0, marginTop: 0, transition: { duration: DUR_FAST, ease: EASE_OUT } }}
            style={{ overflow: 'hidden' }}
          >
          <div className="daterange-presets">
            {presets.map((p) => (
              <button
                key={p.key}
                type="button"
                className="daterange-chip"
                aria-pressed={value.key === p.key}
                onClick={() => apply(p)}
              >
                {p.label}
              </button>
            ))}
          </div>

          <div className="daterange-custom">
            <span className="daterange-custom-label">{t('customRange')}</span>
            <div className="field-row">
              <div className="field" style={{ marginBottom: 0 }}>
                <label>{t('from')}</label>
                <input
                  type="date"
                  value={value.from}
                  max={value.to || todayISO()}
                  onChange={(e) => applyCustom(e.target.value, value.to)}
                />
              </div>
              <div className="field" style={{ marginBottom: 0 }}>
                <label>{t('to')}</label>
                <input
                  type="date"
                  value={value.to}
                  min={value.from}
                  max={todayISO()}
                  onChange={(e) => applyCustom(value.from, e.target.value)}
                />
              </div>
            </div>
          </div>

          <button type="button" className="btn primary" style={{ marginTop: 12 }} onClick={() => setOpen(false)}>
            {t('done')}
          </button>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
