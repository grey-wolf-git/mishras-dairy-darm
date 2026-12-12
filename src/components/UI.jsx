import { useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  CalendarIcon,
  CheckIcon,
  CloseIcon,
  HourglassIcon,
  MilkIcon,
  PlusIcon,
  SproutIcon,
} from './icons'

export function Segmented({ value, options, onChange, label }) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  )
}

/** Yes / No segmented control, for boolean flags like lactating/pregnant. */
export function YesNo({ value, onChange, label }) {
  const { t } = useApp()
  return (
    <Segmented
      value={value ? 'yes' : 'no'}
      options={[
        {
          value: 'yes',
          label: (
            <>
              <CheckIcon size={15} /> {t('yes')}
            </>
          ),
        },
        {
          value: 'no',
          label: (
            <>
              <CloseIcon size={15} /> {t('no')}
            </>
          ),
        },
      ]}
      onChange={(v) => onChange(v === 'yes')}
      label={label}
    />
  )
}

/** Toast that auto-hides. Pass `show(msg)` in. */
export function useToast() {
  const [msg, setMsg] = useState(null)

  const show = (text) => {
    setMsg(text)
    window.clearTimeout(show._t)
    show._t = window.setTimeout(() => setMsg(null), 2200)
  }

  const node = msg ? (
    <div className="toast" role="status" aria-live="polite">
      <CheckIcon size={16} />
      <span>{msg}</span>
    </div>
  ) : null

  return { show, toastNode: node }
}

/**
 * Empty state.
 *
 * Takes either an `icon` component from ./icons or a plain `emoji` glyph. The
 * cow/buffalo screens use the emoji on purpose - the farm prefers those two
 * and they are instantly recognisable.
 */
export function Empty({ icon: Icon = SproutIcon, emoji, text }) {
  return (
    <div className="empty">
      <span className="emoji" aria-hidden="true">
        {emoji || <Icon size={26} />}
      </span>
      <p>{text}</p>
    </div>
  )
}

export function Spinner() {
  return <div className="spinner" role="status" aria-label="loading" />
}

export function Field({ label, hint, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {hint && <div className="field-hint">{hint}</div>}
    </div>
  )
}

/**
 * Trash-can icon for delete actions.
 *
 * Drawn as SVG rather than an emoji glyph: 🗑 renders as a variety of unrelated
 * symbols across Android/iOS, and some fonts show a wastebasket that does not
 * read as "delete".
 */
export function TrashIcon({ size = 17 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {/* lid */}
      <path d="M3 6h18" />
      {/* handle */}
      <path d="M8 6V4.5A1.5 1.5 0 0 1 9.5 3h5A1.5 1.5 0 0 1 16 4.5V6" />
      {/* can body */}
      <path d="M5.5 6l1 13a2 2 0 0 0 2 1.9h7a2 2 0 0 0 2-1.9l1-13" />
      {/* ribs */}
      <path d="M10 10.5v6" />
      <path d="M14 10.5v6" />
    </svg>
  )
}

/**
 * A labelled group of related fields.
 *
 * Forms read as a list of boxes without this. Grouping by meaning ("Animal",
 * "Milk", "Money") with a small icon lets someone scan to the part they care
 * about instead of reading every label.
 */
export function FormGroup({ icon, title, children }) {
  return (
    <section className="form-group">
      <header className="form-group-head">
        {icon && (
          <span className="form-group-icon" aria-hidden="true">
            {icon}
          </span>
        )}
        <h2 className="form-group-title">{title}</h2>
      </header>
      <div className="form-group-body">{children}</div>
    </section>
  )
}

/**
 * A collapsible block of optional fields.
 *
 * Village users are put off by a long form. The fields they fill every day stay
 * visible; the rest live behind a single closed row they can ignore forever and
 * still save a valid animal.
 */
export function MoreDetails({ title, hint, defaultOpen = false, children }) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="card more">
      <button
        type="button"
        className="more-head"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="more-title">{title}</span>
        {hint && !open && <span className="more-hint">{hint}</span>}
        <span
          className="more-chevron"
          aria-hidden="true"
          style={{ transform: open ? 'rotate(45deg)' : 'none' }}
        >
          <PlusIcon size={15} />
        </span>
      </button>
      {open && <div className="more-body">{children}</div>}
    </div>
  )
}

/** Status badge, shared by list and detail screens. */
export function StatusBadge({ status }) {
  const { t } = useApp()
  const map = {
    healthy: 'statusHealthy',
    ill: 'statusIll',
    needs_care: 'statusNeedsCare',
    sold: 'statusSold',
    died: 'statusDied',
    // 'pregnant' and 'dry' used to be statuses. They are now their own flags,
    // but older records may still carry them - show them honestly rather than
    // falling back to "healthy", which would be wrong.
    pregnant: 'statusPregnant',
    dry: 'statusDry',
  }
  return (
    <span className={`badge ${status || 'healthy'}`}>
      {t(map[status] ?? 'statusNeedsCare')}
    </span>
  )
}

/** Lactating / dry badge. */
export function MilkBadge({ lactating }) {
  const { t } = useApp()
  return (
    <span className={`badge ${lactating ? 'lactating' : 'dry'}`}>
      {lactating && <MilkIcon size={12} />}
      {lactating ? t('lactating') : t('notLactating')}
    </span>
  )
}

/** Pregnant / open badge. */
export function PregnancyBadge({ pregnant }) {
  const { t } = useApp()
  return (
    <span className={`badge ${pregnant ? 'pregnant' : 'open'}`}>
      {pregnant ? t('pregnant') : t('notPregnant')}
    </span>
  )
}

/** Small warning chips derived from dates (calving soon, dry-off due). */
export function StateFlagBadges({ flags }) {
  const { t } = useApp()
  if (!flags?.length) return null
  const map = {
    calving_soon: { labelKey: 'closeToCalving', Icon: CalendarIcon },
    dry_off_due: { labelKey: 'dueForDryOff', Icon: HourglassIcon },
  }
  return (
    <>
      {flags.map((f) => {
        const m = map[f]
        if (!m) return null
        return (
          <span key={f} className="badge flag">
            <m.Icon size={12} />
            {t(m.labelKey)}
          </span>
        )
      })}
    </>
  )
}

/**
 * A 7-day milk sparkline, drawn as inline SVG.
 *
 * Deliberately not a charting library: the app ships to phones on patchy
 * signal, and a dependency for seven points is not worth the bytes. It is also
 * not interactive — the exact numbers live in the rows below it, so this only
 * has to answer "is milk going up or down this week?" at a glance.
 *
 * The numbers are repeated in a screen-reader-only sentence, because the shape
 * of a line means nothing to someone who cannot see it.
 */
export function MilkChart({ days, labelSeparator = ', ', emptyText }) {
  if (!days?.length) return null

  const values = days.map((d) => Number(d.litres) || 0)
  const peak = Math.max(...values)
  if (peak <= 0) {
    return <p className="muted">{emptyText}</p>
  }

  // Geometry. 300×90 keeps the aspect ratio stable at any card width, since
  // the svg is stretched by CSS to 100% and `overflow: visible` lets the dots
  // sit on the edge without being clipped.
  const W = 300
  const H = 90
  const padX = 10
  const padTop = 12
  const padBottom = 20
  const usableW = W - padX * 2
  const usableH = H - padTop - padBottom
  const step = days.length > 1 ? usableW / (days.length - 1) : 0

  const points = values.map((v, i) => {
    const x = padX + step * i
    const y = padTop + usableH - (v / peak) * usableH
    return { x, y, v, day: days[i] }
  })

  // Smooth the line with a Catmull-Rom-ish curve so it does not look jagged.
  const linePath = points
    .map((p, i) => {
      if (i === 0) return `M ${p.x} ${p.y}`
      const prev = points[i - 1]
      const cx = (prev.x + p.x) / 2
      return `C ${cx} ${prev.y}, ${cx} ${p.y}, ${p.x} ${p.y}`
    })
    .join(' ')

  // Area under the line, faded out towards the baseline.
  const areaPath = `${linePath} L ${points[points.length - 1].x} ${padTop + usableH} L ${points[0].x} ${padTop + usableH} Z`

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="presentation" aria-hidden="true">
        <defs>
          <linearGradient id="milk-area" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--green-600)" stopOpacity="0.26" />
            <stop offset="100%" stopColor="var(--green-600)" stopOpacity="0.02" />
          </linearGradient>
        </defs>

        {/* baseline */}
        <line
          x1={padX}
          y1={padTop + usableH}
          x2={W - padX}
          y2={padTop + usableH}
          stroke="var(--border)"
          strokeWidth="1"
        />

        <path d={areaPath} fill="url(#milk-area)" />
        <path
          d={linePath}
          fill="none"
          stroke="var(--green-600)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {points.map((p) => (
          <g key={p.day.date}>
            <circle cx={p.x} cy={p.y} r="3.4" fill="var(--surface)" stroke="var(--green-600)" strokeWidth="2.2" />
          </g>
        ))}

        {/* Day initials under each point. */}
        {points.map((p) => (
          <text
            key={`t-${p.day.date}`}
            x={p.x}
            y={H - 3}
            textAnchor="middle"
            fontSize="9.5"
            fontWeight="600"
            fill="var(--text-faint)"
          >
            {p.day.weekday}
          </text>
        ))}
      </svg>

      <p className="sr-only">
        {days.map((d) => `${d.weekday} ${d.litres}`).join(labelSeparator)}
      </p>
    </div>
  )
}
