import { createContext, useCallback, useContext, useId, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { AnimatePresence, m } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { DUR_FAST, EASE_OUT, SPRING_SNAPPY } from '../lib/motion'
import {
  CalendarIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  CloseIcon,
  HourglassIcon,
  PlusIcon,
  SproutIcon,
} from './icons'

export function Segmented({ value, options, onChange, label }) {
  // Each control gets its own layoutId so the white pill slides between
  // options; two segmented rows on the same screen never share a pill.
  const pillId = useId()
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((opt) => {
        const active = value === opt.value
        return (
          <m.button
            key={opt.value}
            type="button"
            aria-pressed={active}
            onClick={() => onChange(opt.value)}
            whileTap={{ scale: 0.97 }}
          >
            {active && (
              <m.span
                className="segmented-pill"
                layoutId={pillId}
                transition={SPRING_SNAPPY}
              />
            )}
            <span className="segmented-label">{opt.label}</span>
          </m.button>
        )
      })}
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

/**
 * Snackbar host (Material 3 style).
 *
 * One snackbar for the whole app, mounted once in the shell above the bottom
 * navigation, so a save on one screen survives the route change that follows
 * it. Screens call `show(text)` from useToast(); the old per-screen
 * `toastNode` render is kept as a harmless null so existing call sites need
 * no change. An optional action button ("Undo", "View") is supported.
 */
const SnackbarContext = createContext(null)

export function SnackbarProvider({ children }) {
  const [snack, setSnack] = useState(null) // { id, text, actionLabel, onAction } | null
  const timerRef = useRef(null)

  const hide = useCallback(() => {
    window.clearTimeout(timerRef.current)
    setSnack(null)
  }, [])

  const show = useCallback((text, opts = {}) => {
    if (!text) return
    window.clearTimeout(timerRef.current)
    setSnack({
      id: Date.now(),
      text,
      actionLabel: opts.actionLabel ?? null,
      onAction: opts.onAction ?? null,
      tone: opts.tone ?? 'default',
    })
    timerRef.current = window.setTimeout(() => setSnack(null), opts.duration ?? 2600)
  }, [])

  const value = useMemo(() => ({ show, hide }), [show, hide])

  const node = (
    <AnimatePresence>
      {snack && (
        <div className="snackbar-layer" aria-live="polite" aria-atomic="true">
          <m.div
            key={snack.id}
            className={`snackbar${snack.tone === 'error' ? ' is-error' : ''}`}
            role="status"
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: SPRING_SNAPPY }}
            exit={{ opacity: 0, y: 10, scale: 0.96, transition: { duration: DUR_FAST, ease: EASE_OUT } }}
          >
            <span className="snackbar-icon" aria-hidden="true">
              {snack.tone === 'error' ? <CloseIcon size={16} /> : <CheckIcon size={16} />}
            </span>
            <span className="snackbar-text">{snack.text}</span>
            {snack.actionLabel && (
              <button
                type="button"
                className="snackbar-action"
                onClick={() => {
                  snack.onAction?.()
                  hide()
                }}
              >
                {snack.actionLabel}
              </button>
            )}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  )

  return (
    <SnackbarContext.Provider value={value}>
      {children}
      {node}
    </SnackbarContext.Provider>
  )
}

/** Snackbar that auto-hides. Pass `show(msg, opts?)` in. */
export function useToast() {
  const ctx = useContext(SnackbarContext)
  const [msg, setMsg] = useState(null)
  const localTimer = useRef(null)

  const showLocal = useCallback((text) => {
    setMsg(text)
    window.clearTimeout(localTimer.current)
    localTimer.current = window.setTimeout(() => setMsg(null), 2200)
  }, [])

  // Inside the provider every screen shares the one shell snackbar; the
  // standalone fallback keeps the hook safe to use outside it (tests, stories).
  const show = ctx ? ctx.show : showLocal

  const node =
    !ctx && msg ? (
      <div className="snackbar-layer" role="status" aria-live="polite">
        <div className="snackbar">
          <span className="snackbar-icon" aria-hidden="true">
            <CheckIcon size={16} />
          </span>
          <span className="snackbar-text">{msg}</span>
        </div>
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

/** One shimmering placeholder block. */
export function Skeleton({ w = '100%', h = 14, r = 8, className = '', style }) {
  return (
    <span
      className={`skeleton${className ? ` ${className}` : ''}`}
      style={{ width: w, height: h, borderRadius: r, ...style }}
      aria-hidden="true"
    />
  )
}

/**
 * List-row skeleton: avatar block, two text lines, an amount on the right -
 * the same shape as a real .row, so the layout does not jump when data lands.
 */
export function SkeletonRows({ count = 4 }) {
  return (
    <div className="list-card skeleton-card" role="status" aria-label="loading">
      {Array.from({ length: count }, (_, i) => (
        <div className="row skeleton-row" key={i}>
          <Skeleton w={44} h={44} r={14} />
          <div className="row-main">
            <Skeleton w={`${55 + ((i * 13) % 30)}%`} h={14} r={7} />
            <div style={{ marginTop: 8 }}>
              <Skeleton w={`${35 + ((i * 17) % 25)}%`} h={11} r={6} />
            </div>
          </div>
          <Skeleton w={64} h={18} r={9} />
        </div>
      ))}
    </div>
  )
}

/** Animal grid skeleton: nine photo cards in the 3x3 layout. */
export function SkeletonAnimalGrid() {
  return (
    <div className="animal-grid skeleton-grid" role="status" aria-label="loading">
      {Array.from({ length: 9 }, (_, i) => (
        <div className="animal-card skeleton-animal-card" key={i}>
          <span className="animal-card-photo skeleton-block" />
          <span className="animal-card-body">
            <Skeleton w={`${55 + ((i * 11) % 30)}%`} h={13} r={6} />
            <div style={{ marginTop: 6 }}>
              <Skeleton w="45%" h={10} r={5} />
            </div>
            <div style={{ marginTop: 7 }}>
              <Skeleton w="62%" h={16} r={8} />
            </div>
          </span>
        </div>
      ))}
    </div>
  )
}

/** Form skeleton: grouped card with label/input pairs. */
export function SkeletonForm({ groups = 2, fields = 3 }) {
  return (
    <div className="skeleton-form" role="status" aria-label="loading">
      {Array.from({ length: groups }, (_, g) => (
        <div className="form-group skeleton-group" key={g}>
          <div className="form-group-head">
            <Skeleton w={24} h={24} r={8} />
            <Skeleton w={120} h={14} r={7} />
          </div>
          <div className="form-group-body">
            {Array.from({ length: fields }, (_, f) => (
              <div key={f} style={{ marginBottom: 10 }}>
                <Skeleton w={`${30 + ((f * 17) % 25)}%`} h={11} r={6} />
                <div style={{ marginTop: 6 }}>
                  <Skeleton w="100%" h={40} r={14} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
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
        <m.span
          className="more-chevron"
          aria-hidden="true"
          animate={{ rotate: open ? 45 : 0 }}
          transition={SPRING_SNAPPY}
        >
          <PlusIcon size={15} />
        </m.span>
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            className="more-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1, transition: { duration: 0.22, ease: EASE_OUT } }}
            exit={{ height: 0, opacity: 0, transition: { duration: 0.16, ease: EASE_OUT } }}
            style={{ overflow: 'hidden' }}
          >
            {children}
          </m.div>
        )}
      </AnimatePresence>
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
 * A 7-day milk bar chart — one bar per day, height against that week's peak.
 *
 * Bars rather than a line: each bar is one day's own total, so the height can
 * be read directly against the weekday under it. A line implied a continuous
 * reading between days, which milk is not — nothing is being measured between
 * Tuesday evening and Wednesday morning.
 *
 * Tapping a bar prints that day's litres above it. The peak is labelled until
 * something is tapped, so the chart still answers "what was the best day?"
 * without any interaction. Tapping the selected day again clears back to the
 * peak label.
 *
 * Built from buttons and divs rather than SVG rects. Two reasons: a 22px-wide
 * rect is a poor touch target, while the whole column — bar, gap and weekday —
 * can be tappable; and an interactive thing cannot be aria-hidden, so each
 * column is a real button carrying "Tue 22 L" for a screen reader instead of
 * being an invisible shape.
 *
 * `data` is already folded to [{ key, label, value }] by the caller, so this
 * stays a drawing component and never touches records.
 */
export function MilkChart({ data, emptyText, unit = '', labelSeparator = ', ' }) {
  const [picked, setPicked] = useState(null)

  if (!data?.length) return null

  const values = data.map((d) => Number(d.value) || 0)
  const peak = Math.max(...values)
  if (peak <= 0) {
    return <p className="muted">{emptyText}</p>
  }

  // The selected bar, falling back to the peak so there is always one number
  // on the chart. Guarded against a stale index if the data length changes
  // while the screen is open.
  const selected = picked !== null && picked < values.length ? picked : null
  const labelled = selected !== null ? selected : values.indexOf(peak)

  const fmt = (v) => `${v}${unit ? ` ${unit}` : ''}`

  // A dense axis (twelve months) cannot wear a weekday-sized label under every
  // bar without the digits running together on a 320px phone, so the axis text
  // shrinks with the bar count. Seven days keep the comfortable size.
  const dense = data.length > 8

  return (
    <div className="chart">
      <div className="chart-bars">
        {data.map((d, i) => {
          const v = values[i]
          const isLabelled = i === labelled
          return (
            <button
              key={d.key}
              type="button"
              className={`chart-col${isLabelled ? ' is-labelled' : ''}${
                dense ? ' is-dense' : ''
              }`}
              aria-label={`${d.label} ${fmt(v)}`}
              aria-pressed={selected === i}
              onClick={() => setPicked((p) => (p === i ? null : i))}
            >
              {/* Reserved space whether or not this bar is labelled, so the
                  bars never shift as the number moves between them. */}
              <span className="chart-col-value">{isLabelled ? fmt(v) : ''}</span>

              {/* A zero day keeps a faint stub so the axis stays readable and
                  the gap reads as "no milk", not as a missing day. */}
              <span className="chart-col-track">
                <span
                  className={`chart-col-fill${v > 0 ? '' : ' is-empty'}`}
                  style={{ height: `${Math.max((v / peak) * 100, 2)}%` }}
                />
              </span>

              <span className="chart-col-label">{d.label}</span>
            </button>
          )
        })}
      </div>

      <p className="sr-only">
        {data.map((d) => `${d.label} ${d.value}`).join(labelSeparator)}
      </p>
    </div>
  )
}

/**
 * A swipeable strip of slides — one on screen at a time, with dots underneath.
 *
 * Native CSS scroll-snap does the swiping, so the gesture is the same one the
 * phone already uses for every other horizontal list, and it keeps working
 * without JavaScript (and with a trackpad on desktop). The dots are real
 * buttons for anyone who would rather tap than swipe.
 *
 * This is a carousel, not a tab strip: the slides are peers being browsed, and
 * keeping both mounted means the second chart is already laid out when it
 * scrolls into view. Nothing here is focus-trapped or hidden from a screen
 * reader; both slides stay in the document and both stay reachable.
 *
 * `slides` is [{ key, label, node }].
 *
 * `onIndexChange` is called with the new slide index whenever the visible
 * slide changes, whether by swipe or by tapping a dot.
 *
 * `fit` makes the carousel take the height its parent has spare and scroll a
 * long slide inside itself instead of growing past the bottom of the screen -
 * see `.carousel.is-fit` in src/styles/components/carousel.css. Off by
 * default, because a chart slide should be as tall as the chart needs, not as
 * tall as the viewport allows.
 */
export function Carousel({ slides, label, fit = false, onIndexChange }) {
  const [index, setIndex] = useState(0)
  const trackRef = useRef(null)
  const lastIndexRef = useRef(0)

  if (!slides?.length) return null

  // Jump rather than animate. A smooth programmatic scroll is skipped entirely
  // by some engines (headless ones, and anything that drops compositor
  // frames), which leaves the dot a dead control. An instant jump is what a
  // dot is for anyway - the fluid gesture is the swipe, and the dots are the
  // shortcut for people who would rather tap.
  const goTo = (i) => {
    const track = trackRef.current
    if (!track) return
    const clamped = Math.max(0, Math.min(slides.length - 1, i))
    track.scrollLeft = clamped * track.clientWidth
    if (fit) track.scrollTop = 0
    lastIndexRef.current = clamped
    setIndex(clamped)
    onIndexChange?.(clamped)
  }

  // Read the index back from the scroll position rather than trusting a
  // counter: the user can fling past a slide, and this way the dots always
  // match what is actually on screen.
  const onScroll = () => {
    const track = trackRef.current
    if (!track || !track.clientWidth) return
    const next = Math.round(track.scrollLeft / track.clientWidth)
    if (next === index) return
    setIndex(next)
    onIndexChange?.(next)
    // In fit mode one element - the track - scrolls in both directions, so
    // arriving at a slide has to start that slide at its top. Only a real
    // change of slide resets it, so scrolling within a slide is kept.
    if (fit && next !== lastIndexRef.current) track.scrollTop = 0
    lastIndexRef.current = next
  }

  return (
    <div className={`carousel${slides.length < 2 ? ' is-single' : ''}${fit ? ' is-fit' : ''}`}>
      <div
        className="carousel-track"
        ref={trackRef}
        onScroll={onScroll}
        role="group"
        aria-label={label}
      >
        {slides.map((s) => (
          <div className="carousel-slide" key={s.key}>
            {s.node}
          </div>
        ))}
      </div>

      {slides.length > 1 && (
        <div className="carousel-dots">
          {slides.map((s, i) => (
            <button
              key={s.key}
              type="button"
              className="carousel-dot"
              aria-label={s.label}
              aria-current={i === index ? 'true' : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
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

/**
 * A segmented control that pages through the sections of one screen.
 *
 * Reports has more material per tab than one phone screen can hold - a tab
 * like Trends carries a chart, two ranked lists and a table. Rather than
 * letting the tab scroll, its cards are split across pages: this control
 * picks the page, and a page (with the prev/next arrows) is one screenful.
 *
 * The arrows live on the page row itself (see `.pager` in Reports), so the
 * control is only the list of page names. `pages` is [{ key, label }].
 */
export function PagedTabs({ pages, value, onChange, label }) {
  return (
    <div className="segmented paged-tabs" role="tablist" aria-label={label}>
      {pages.map((p) => (
        <button
          key={p.key}
          type="button"
          role="tab"
          aria-selected={value === p.key}
          aria-pressed={value === p.key}
          className={value === p.key ? 'is-on' : undefined}
          onClick={() => onChange(p.key)}
        >
          {p.label}
        </button>
      ))}
    </div>
  )
}


/**
 * Material-style back arrow for pushed screens (forms, editors, People).
 *
 * Uses real history so it returns to wherever the user came from - the
 * Animals list, a popup, Reports - and falls back to the screen's own parent
 * when the page was opened directly from a link or notification.
 */
export function BackButton({ fallback = '/', label }) {
  const { t } = useApp()
  const nav = useNavigate()
  return (
    <button
      type="button"
      className="back-btn"
      aria-label={label ?? t('back')}
      title={label ?? t('back')}
      onClick={() => {
        if (window.history.length > 1) nav(-1)
        else nav(fallback, { replace: true })
      }}
    >
      <ChevronLeftIcon size={22} />
    </button>
  )
}
