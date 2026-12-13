import { useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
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
 * A bar chart of milk over a period — one bar per bucket, height against the
 * period's peak.
 *
 * Bars rather than a line: each bar is one bucket's own total, so the height
 * can be read directly against the label under it. A line implied a continuous
 * reading between points, which milk is not — nothing is being measured
 * between Tuesday evening and Wednesday morning.
 *
 * Domains: a day (one bar), a month (up to 31 bars), or a year (12 bars, one
 * per month). The caller folds the rows into `data` — [{ label, value }] — so
 * this stays a drawing component and never touches records.
 *
 * Deliberately not a charting library: the app ships to phones on patchy
 * signal, and a dependency for a dozen bars is not worth the bytes. It is not
 * interactive either — the exact numbers live in the legend under it, so this
 * only has to answer "is milk going up or down?" at a glance.
 *
 * The numbers are repeated in a screen-reader-only sentence, because the shape
 * of a bar means nothing to someone who cannot see it.
 */
export function MilkChart({ data, emptyText, unit = '', labelSeparator = ', ' }) {
  if (!data?.length) return null

  const values = data.map((d) => Number(d.value) || 0)
  const peak = Math.max(...values)
  if (peak <= 0) {
    return <p className="muted">{emptyText}</p>
  }

  // Geometry. 300×108, stretched to the card width by CSS. Bars are laid out
  // in equal slots rather than at points, so a bar can never be narrower than
  // the gap beside it and a zero bucket still gets its own slot on the axis.
  const W = 300
  const H = 108
  const padX = 6
  const padTop = 20 // room for the value written above the tallest bar
  const padBottom = 19 // room for the label under each bar
  const usableW = W - padX * 2
  const usableH = H - padTop - padBottom
  const slot = usableW / data.length
  // Between 46% and 78% of the slot: few bars should look like blocks, many
  // bars need the gap to read as separate days rather than a solid band.
  const barW = Math.max(1.6, Math.min(22, slot * (data.length > 20 ? 0.72 : 0.58)))

  const bars = values.map((v, i) => {
    const cx = padX + slot * i + slot / 2
    const h = peak > 0 ? (v / peak) * usableH : 0
    return {
      cx,
      x: cx - barW / 2,
      y: padTop + usableH - h,
      h,
      v,
      dim: data[i],
      // The peak bar is the one worth labelling; labelling every bar at this
      // width collides in Hindi and English alike.
      isPeak: v === peak,
    }
  })

  const baseline = padTop + usableH

  // A month is up to 31 bars, which cannot all be labelled: at a phone width
  // each slot is under 10px, so digits overlap. Print every fifth day plus the
  // first and last. A year has twelve month names, which fit as they are.
  //
  // Thinning is keyed on position, not on the label text: the labels are
  // numeric for a month and month names for a year, and Number('Jan') is NaN,
  // which would have hidden every month name but the first and last.
  const sparse = data.length > 20
  const showLabelAt = (i) =>
    !sparse || i === 0 || i === data.length - 1 || i % 5 === 0

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="presentation" aria-hidden="true">
        <defs>
          <linearGradient id="milk-bar" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--green-500)" />
            <stop offset="100%" stopColor="var(--green-700)" />
          </linearGradient>
        </defs>

        {/* baseline */}
        <line
          x1={padX}
          y1={baseline}
          x2={W - padX}
          y2={baseline}
          stroke="var(--border)"
          strokeWidth="1"
        />

        {bars.map((b, i) => {
          const label = b.dim.label
          const showLabel = showLabelAt(i)

          return (
            <g key={b.dim.key ?? i}>
              {/* A zero bucket keeps a faint stub so the axis stays readable
                  and the gap reads as "no milk", not as a missing day. */}
              <rect
                x={b.x}
                y={b.h > 0 ? b.y : baseline - 1.2}
                width={barW}
                height={b.h > 0 ? b.h : 1.2}
                rx={Math.min(3, barW / 2)}
                fill={b.h > 0 ? 'url(#milk-bar)' : 'var(--border-strong)'}
              />
              {/* The peak value, written above its bar with the unit, so the
                  axis reads as litres against time without a legend. */}
              {b.isPeak && (
                <text
                  x={b.cx}
                  y={b.y - 6}
                  textAnchor="middle"
                  fontSize="10"
                  fontWeight="700"
                  fill="var(--green-800)"
                >
                  {b.v}
                {unit ? ` ${unit}` : ''}
                </text>
              )}
              {showLabel && (
                <text
                  x={b.cx}
                  y={H - 4}
                  textAnchor="middle"
                  fontSize={data.length > 20 ? 8 : 9.5}
                  fontWeight="600"
                  fill="var(--text-faint)"
                >
                  {label}
                </text>
              )}
            </g>
          )
        })}
      </svg>

      <p className="sr-only">
        {data.map((d) => `${d.label} ${d.value}`).join(labelSeparator)}
      </p>
    </div>
  )
}

/**
 * Page controls for a long list.
 *
 * Shared by every paginated screen so they all page the same way. The page
 * numbers are *windowed* rather than all printed: one animal with a year of
 * records is 180+ pages, and rendering every button overflowed the row (18
 * buttons is 695px against a 288px pager on a 320px phone). A window of five
 * around the current page, with ellipses for the ends, always fits.
 *
 * `page` is 0-based; the buttons show 1-based numbers.
 */
export function Pager({ page, pageCount, onChange, label }) {
  const { t } = useApp()
  if (pageCount <= 1) return null

  // Up to 5 numbers, sliding to keep the current page centred, always
  // including the first and last so the user can jump to either end.
  const WINDOW = 5
  const start = Math.max(0, Math.min(page - Math.floor(WINDOW / 2), pageCount - WINDOW))
  const end = Math.min(pageCount, start + WINDOW)
  const numbers = []
  for (let i = start; i < end; i++) numbers.push(i)
  const showStartGap = start > 0
  const showEndGap = end < pageCount

  return (
    <div className="pager" role="group" aria-label={label ?? t('page')}>
      <button
        type="button"
        className="pager-btn"
        disabled={page === 0}
        onClick={() => onChange(Math.max(0, page - 1))}
        aria-label={t('previous')}
      >
        <ChevronLeftIcon size={17} />
      </button>

      <div className="pager-dots">
        {showStartGap && (
          <>
            <button
              type="button"
              className="pager-dot"
              onClick={() => onChange(0)}
              aria-label={`${t('page')} 1`}
            >
              1
            </button>
            {start > 1 && <span className="pager-gap" aria-hidden="true">…</span>}
          </>
        )}

        {numbers.map((i) => (
          <button
            key={i}
            type="button"
            className="pager-dot"
            aria-current={i === page ? 'true' : undefined}
            aria-label={`${t('page')} ${i + 1}`}
            onClick={() => onChange(i)}
          >
            {i + 1}
          </button>
        ))}

        {showEndGap && (
          <>
            {end < pageCount - 1 && <span className="pager-gap" aria-hidden="true">…</span>}
            <button
              type="button"
              className="pager-dot"
              onClick={() => onChange(pageCount - 1)}
              aria-label={`${t('page')} ${pageCount}`}
            >
              {pageCount}
            </button>
          </>
        )}
      </div>

      <button
        type="button"
        className="pager-btn"
        disabled={page >= pageCount - 1}
        onClick={() => onChange(Math.min(pageCount - 1, page + 1))}
        aria-label={t('next')}
      >
        <ChevronRightIcon size={17} />
      </button>
    </div>
  )
}
