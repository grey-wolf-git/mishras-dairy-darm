import { useState } from 'react'
import { useApp } from '../context/AppContext'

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
        { value: 'yes', label: `✓ ${t('yes')}` },
        { value: 'no', label: `✗ ${t('no')}` },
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
      {msg}
    </div>
  ) : null

  return { show, toastNode: node }
}

export function Empty({ emoji = '🌾', text }) {
  return (
    <div className="empty">
      <span className="emoji" aria-hidden="true">
        {emoji}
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
        <span className="more-chevron" aria-hidden="true">
          {open ? '−' : '+'}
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
      {lactating ? `🥛 ${t('lactating')}` : t('notLactating')}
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
    calving_soon: { labelKey: 'closeToCalving', icon: '📅' },
    dry_off_due: { labelKey: 'dueForDryOff', icon: '⏳' },
  }
  return (
    <>
      {flags.map((f) => {
        const m = map[f]
        if (!m) return null
        return (
          <span key={f} className="badge flag">
            {m.icon} {t(m.labelKey)}
          </span>
        )
      })}
    </>
  )
}
