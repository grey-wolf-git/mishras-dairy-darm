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

/** Number input with a big stepper - easier than typing on a phone. */
export function Stepper({ value, onChange, step = 0.5, min = 0, suffix }) {
  const set = (v) => onChange(Math.max(min, Number(v.toFixed(2))))

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <button
        type="button"
        className="btn"
        style={{ minWidth: 52, fontSize: '1.3rem', padding: 0 }}
        onClick={() => set(Number(value || 0) - step)}
        aria-label="decrease"
      >
        −
      </button>
      <div style={{ position: 'relative', flex: 1 }}>
        <input
          type="number"
          inputMode="decimal"
          value={value}
          step={step}
          min={min}
          onChange={(e) => onChange(e.target.value)}
          style={{ textAlign: 'center', fontWeight: 700, fontSize: '1.15rem' }}
        />
        {suffix && (
          <span
            aria-hidden="true"
            style={{
              position: 'absolute',
              right: 12,
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'var(--text-faint)',
              fontSize: '0.8rem',
              pointerEvents: 'none',
            }}
          >
            {suffix}
          </span>
        )}
      </div>
      <button
        type="button"
        className="btn"
        style={{ minWidth: 52, fontSize: '1.3rem', padding: 0 }}
        onClick={() => set(Number(value || 0) + step)}
        aria-label="increase"
      >
        +
      </button>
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
