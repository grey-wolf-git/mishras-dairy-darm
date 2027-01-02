import { useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useMilkForDate, useMilkInRange, useCollection, useTotal } from '../hooks/useCollection'
import { todayISO, formatMoney } from '../db'
import { REPORT_START } from '../lib/period'
import { animalState, needsAttention } from '../lib/animalState'
import { ANIMAL_TYPES, labelFor, typeEmoji } from '../constants'
import {
  ChevronRightIcon,
  ExpenseIcon,
  HealthIcon,
  IncomeIcon,
  MilkIcon,
} from '../components/icons'
import {
  Carousel,
  Empty,
  MilkChart,
  StateFlagBadges,
  StatusBadge,
} from '../components/UI'

const sum = (rows, field) => rows.reduce((a, r) => a + (Number(r[field]) || 0), 0)

/** 'YYYY-MM-DD' shifted by `days`, without any timezone drift. */
function shiftISO(iso, days) {
  const [y, m, d] = iso.split('-').map(Number)
  const dt = new Date(y, m - 1, d + days)
  const p = (n) => String(n).padStart(2, '0')
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`
}

/**
 * One square per day of the month.
 *
 * Every day of the month is drawn, including days still to come, so the
 * month reads as a whole month and a gap is visible rather than the chart
 * simply ending early. Three states:
 *   - has milk: green, shaded from light to deep by the day's litres against
 *     the month's best day, so the strong days stand out at a glance;
 *   - no milk recorded (a past day): a plain white box with a faint outline -
 *     a missed day is a blank, not a loud red flag;
 *   - a day still to come: grey and disabled, because there is nothing to
 *     record there yet and it is not a missed day.
 * Tapping a square reads its litres out underneath - the same "pick one bar"
 * gesture MilkChart uses.
 *
 * The whole month must be visible without any scrolling, so the box size is
 * worked out from the space the grid actually has: try every column count
 * from 3 to 12 and keep whichever gives the largest square that still fits
 * all the days. A wide, short card picks 8 across; a narrow phone picks fewer.
 */
function bestDayGrid(width, height, count) {
  const gap = width < 300 ? 4 : 6
  let best = { size: 0, cols: 7, gap }
  for (let cols = 3; cols <= 12; cols++) {
    const rows = Math.ceil(count / cols)
    const size = Math.floor(
      Math.min(
        (width - gap * (cols - 1)) / cols,
        (height - gap * (rows - 1)) / rows,
      ),
    )
    if (size > best.size) best = { size, cols, gap }
  }
  return best
}

function DayMatrix({ days, today, emptyText, unit }) {
  const [picked, setPicked] = useState(null)
  const gridRef = useRef(null)
  const [layout, setLayout] = useState({ size: 0, cols: 7, gap: 6 })

  // Measure the grid's own box (which flex sizes to the space left in the
  // card) and size the squares to fit it exactly. Re-measure when the wrap's
  // width or the slide's height changes: the ResizeObserver alone only sees
  // the grid's own box, and a first measurement taken while the Home screen
  // is still fading in can be stale.
  useLayoutEffect(() => {
    const el = gridRef.current
    if (!el) return
    const wrap = el.parentElement
    const slide = wrap?.parentElement
    const measure = () => {
      // clientWidth/Height include the grid's padding; the squares have to
      // fit inside it so the today ring never spills into a neighbouring
      // carousel slide.
      const cs = getComputedStyle(el)
      const w =
        el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)
      const h =
        el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom)
      if (!w || !h) return
      const next = bestDayGrid(w, h, days.length)
      setLayout((prev) =>
        prev.size === next.size && prev.cols === next.cols && prev.gap === next.gap
          ? prev
          : next,
      )
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    if (wrap) ro.observe(wrap)
    if (slide) ro.observe(slide)
    window.addEventListener('resize', measure)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', measure)
    }
  }, [days.length])

  const values = days.map((d) => Number(d.value) || 0)
  const peak = Math.max(...values, 0)
  // No milk yet this month: the month is still drawn (all boxes, all grey for
  // days to come) so the slide keeps its shape, with the empty note in the
  // readout line instead of replacing the grid.
  const empty = peak <= 0

  const todayIdx = days.findIndex((d) => d.key === today)
  const selected =
    picked !== null && picked < days.length
      ? picked
      : Math.max(0, todayIdx)

  // Light green to deep green: low days stay readable with dark text, strong
  // days take white text once the fill is dark enough.
  const shade = (v) => {
    const t = Math.max(0.12, Math.min(1, v / peak))
    const lo = [227, 242, 229]
    const hi = [1, 89, 34]
    const c = lo.map((a, i) => Math.round(a + (hi[i] - a) * t))
    return {
      background: `rgb(${c[0]}, ${c[1]}, ${c[2]})`,
      color: t > 0.45 ? '#fff' : 'var(--green-900)',
    }
  }

  return (
    <div className="day-matrix-wrap">
      <div
        className="day-matrix"
        role="group"
        ref={gridRef}
        style={{
          '--day-box-size': `${layout.size || 40}px`,
          gridTemplateColumns: layout.size
            ? `repeat(${layout.cols}, ${layout.size}px)`
            : undefined,
          gridAutoRows: layout.size ? `${layout.size}px` : undefined,
          gap: `${layout.gap}px`,
        }}
      >
        {days.map((d, i) => {
          const v = values[i]
          const isToday = d.key === today
          const future = todayIdx >= 0 && i > todayIdx
          return (
            <button
              key={d.key}
              type="button"
              className={`day-box${v > 0 ? ' has-milk' : future ? ' is-future' : ' is-empty'}${
                isToday ? ' is-today' : ''
              }${i === selected ? ' is-picked' : ''}`}
              style={v > 0 ? shade(v) : undefined}
              disabled={future}
              aria-label={
                future ? `${d.label}` : `${d.label}: ${v} ${unit}`
              }
              aria-pressed={future ? undefined : picked === i}
              onClick={() => !future && setPicked((p) => (p === i ? null : i))}
            >
              <span className="day-box-num">{d.label}</span>
            </button>
          )
        })}
      </div>

      <div className="day-matrix-readout" aria-live="polite">
        {empty ? (
          <span>{emptyText}</span>
        ) : (
          <>
            <strong>{days[selected]?.label}</strong>
            <span>
              {values[selected]} {unit}
            </span>
          </>
        )}
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { t, lang } = useApp()
  const today = todayISO()

  const { rows: todayMilk } = useMilkForDate(today)
  const { rows: animals } = useCollection('animals')

  // All-time money, not just this month. A new month starts with zero records,
  // so a month-only figure made the farm look like it had lost everything on
  // the 1st. These are Firestore aggregates - one document read each.
  // Profit and loss are counted from the reporting period start (1 Jan 2027):
  // milk, income and expenses dated before it do not count towards the profit
  // card. Expenses are kept on record but only from that date onward.
  const { total: milkIncomeAll } = useTotal('milk', 'amount', REPORT_START)
  const { total: otherIncomeAll } = useTotal('income', 'amount', REPORT_START)
  const { total: expenseAll } = useTotal('expenses', 'amount', REPORT_START)
  // Buying an animal is an investment, not a monthly bill - but it IS money
  // spent, so it has to count or the profit figure is fiction.
  // Animal purchases are dated by purchaseDate, not date.
  const { total: purchaseAll } = useTotal('animals', 'purchasePrice', REPORT_START, 'purchaseDate')

  // Rounded to a tenth of a litre, and the total is the sum of the two
  // rounded halves so the tile's three figures always add up and never print
  // floating-point noise (38.099999999999994).
  const round1 = (v) => Math.round(v * 10) / 10
  const morning = round1(sum(todayMilk.filter((m) => m.session === 'morning'), 'litres'))
  const evening = round1(sum(todayMilk.filter((m) => m.session === 'evening'), 'litres'))
  const todayTotal = round1(morning + evening)

  const activeAnimals = animals.filter(
    (a) => a.status !== 'sold' && a.status !== 'died',
  )
  const attention = activeAnimals.filter((a) => needsAttention(a, today))

  const totalIncome = milkIncomeAll + otherIncomeAll
  const totalExpense = expenseAll + purchaseAll
  const profit = totalIncome - totalExpense

  // Margin only means something on a profit. On a loss the ratio goes negative
  // and past -100%, which reads as nonsense (-343% on a farm that has simply
  // just bought an animal), so the chip is hidden until there is a profit.
  const margin =
    totalIncome > 0 && profit > 0 ? Math.round((profit / totalIncome) * 100) : null

  // ---- 7-day milk trend ----
  // One bar per day for the last seven days. Days with no record are shown as
  // zero rather than skipped, otherwise a missed evening looks like a shorter
  // week instead of a gap.
  const weekStart = shiftISO(today, -6)
  const { rows: weekMilk } = useMilkInRange([weekStart, today])
  const weekdays = ['wdSun', 'wdMon', 'wdTue', 'wdWed', 'wdThu', 'wdFri', 'wdSat']
  const dayTotals = new Map()
  for (const m of weekMilk) {
    dayTotals.set(m.date, (dayTotals.get(m.date) || 0) + (Number(m.litres) || 0))
  }
  const weekTrend = Array.from({ length: 7 }, (_, i) => {
    const iso = shiftISO(weekStart, i)
    const [y, mo, d] = iso.split('-').map(Number)
    const weekday = new Date(y, mo - 1, d).getDay()
    return {
      key: iso,
      label: t(weekdays[weekday]),
      value: Math.round((dayTotals.get(iso) || 0) * 10) / 10,
    }
  })
  const thisWeek = weekMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)

  // ---- this month's milk, day by day ----
  // One square per day of the month, the whole month including days still to
  // come. Days with no record are kept as zero rather than skipped, otherwise
  // a missed day looks like a shorter month instead of a gap.
  const monthStart = `${today.slice(0, 7)}-01`
  const { rows: monthMilk } = useMilkInRange([monthStart, today])
  const monthDayTotals = new Map()
  for (const m of monthMilk) {
    monthDayTotals.set(m.date, (monthDayTotals.get(m.date) || 0) + (Number(m.litres) || 0))
  }
  const daysInMonth = new Date(
    Number(today.slice(0, 4)),
    Number(today.slice(5, 7)),
    0,
  ).getDate()
  const daysElapsed = Number(today.slice(8, 10)) || daysInMonth
  // Every day of the month is drawn; days still to come are marked disabled
  // by the matrix so a not-yet-recorded day is not mistaken for a missed one.
  const monthDays = Array.from({ length: daysInMonth }, (_, i) => {
    const iso = `${today.slice(0, 7)}-${String(i + 1).padStart(2, '0')}`
    return {
      key: iso,
      label: String(i + 1),
      value: Math.round((monthDayTotals.get(iso) || 0) * 10) / 10,
    }
  })
  const thisMonthTotal = monthMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)

  // ---- 12-month trend ----
  // The same chart, zoomed out: one bar per month of the running year, so the
  // farm can see a season rather than a week. One range query covers the whole
  // year; the rows are then folded by their year-month prefix, which is why
  // the dates are stored as 'YYYY-MM-DD' strings in the first place.
  const year = today.slice(0, 4)
  const { rows: yearMilk } = useMilkInRange([`${year}-01-01`, today])
  const monthTotals = new Map()
  for (const m of yearMilk) {
    const key = String(m.date).slice(0, 7)
    monthTotals.set(key, (monthTotals.get(key) || 0) + (Number(m.litres) || 0))
  }
  // Only months that have started. A year half-lived should not draw six empty
  // bars for the months still to come, which would read as six months of no
  // milk rather than six months of no data yet.
  const thisMonth = Number(today.slice(5, 7))
  const months = Array.from({ length: thisMonth }, (_, i) => {
    const key = `${year}-${String(i + 1).padStart(2, '0')}`
    return {
      key,
      label: new Date(Number(year), i, 1).toLocaleDateString(
        lang === 'hi' ? 'hi-IN' : 'en-IN',
        { month: 'short' },
      ),
      value: Math.round((monthTotals.get(key) || 0) * 10) / 10,
    }
  })

  // The year slide's two figures. Summed from the same rows the bars are drawn
  // from, so the legend can never disagree with the chart. The per-day divisor
  // is days elapsed this year, not 365: an average over days that have not
  // happened yet would read far too low.
  const yearTotal = yearMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const yearDays = Math.max(
    1,
    Math.round(
      (Date.UTC(Number(year), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10))) -
        Date.UTC(Number(year), 0, 1)) /
        86400000,
    ) + 1,
  )
  const yearPerDay = yearTotal / yearDays

  // This month's per-day amount is over days elapsed, not the whole month:
  // dividing by 30 on the 3rd would read far too low.
  const monthPerDay = thisMonthTotal / Math.max(1, daysElapsed)

  // The same stretch of the previous month (days 1..today's date), so the
  // comparison is like for like and not a part-month judged against a full one.
  const prevMonthLast = shiftISO(monthStart, -1)
  const { rows: prevMonthMilk } = useMilkInRange([
    `${prevMonthLast.slice(0, 7)}-01`,
    `${prevMonthLast.slice(0, 7)}-${String(daysElapsed).padStart(2, '0')}`,
  ])
  const prevMonthTotal = prevMonthMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  // With no record at all last month there is nothing to compare against, so
  // say "first month" rather than claiming the farm is "same as last month" —
  // which would be a false statement on a brand-new farm.
  const trendToneFor = (dir) =>
    dir === 'up'
      ? { background: 'var(--green-50)', color: 'var(--green-800)' }
      : dir === 'down'
        ? { background: 'var(--red-50)', color: 'var(--red-600)' }
        : { background: 'var(--cream-deep)', color: 'var(--text-soft)' }
  const trendDirOf = (curr, prev) =>
    prev === 0 ? 'none' : curr > prev ? 'up' : curr < prev ? 'down' : 'flat'
  const trendPctOf = (curr, prev) => (prev > 0 ? Math.round(Math.abs((curr - prev) / prev) * 100) : null)

  // Week slide: this week vs the 7 days before it.
  const { rows: prevWeekMilk } = useMilkInRange([shiftISO(today, -13), shiftISO(today, -7)])
  const prevWeek = prevWeekMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const weekTrendDir = trendDirOf(thisWeek, prevWeek)
  const weekTrendPct = trendPctOf(thisWeek, prevWeek)
  // With no record at all last week there is nothing to compare against, so say
  // "first week" rather than claiming the farm is "same as last week" — which
  // would be a false statement on a brand-new farm.
  const weekTrendText =
    weekTrendDir === 'up'
      ? `↑ ${weekTrendPct}% ${t('trendUp')}`
      : weekTrendDir === 'down'
        ? `↓ ${weekTrendPct}% ${t('trendDown')}`
        : weekTrendDir === 'flat'
          ? t('trendFlat')
          : t('trendFirstWeek')
  const weekTrendTone = trendToneFor(weekTrendDir)

  // Month slide: this month so far vs the same stretch of last month.
  const monthTrendDir = trendDirOf(thisMonthTotal, prevMonthTotal)
  const monthTrendPct = trendPctOf(thisMonthTotal, prevMonthTotal)
  const monthTrendText =
    monthTrendDir === 'up'
      ? `↑ ${monthTrendPct}% ${t('trendMonthUp')}`
      : monthTrendDir === 'down'
        ? `↓ ${monthTrendPct}% ${t('trendMonthDown')}`
        : monthTrendDir === 'flat'
          ? t('trendMonthFlat')
          : t('trendMonthFirst')
  const monthTrendTone = trendToneFor(monthTrendDir)

  const dateLabel = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="screen dashboard-screen">
      <div className="section-title">
        <h2>{t('today')}</h2>
        <span className="hint">{dateLabel}</span>
      </div>

      {/* The profit figure leads. It is the one number the farm opens the app
          for, and it used to sit in a plain row indistinguishable from
          "active animals" three cards down the page. */}
      <section
        className={`profit-card${profit < 0 ? ' is-loss' : ''}`}
        aria-labelledby="profit-label"
      >
        <div className="profit-top">
          <h3 className="profit-label" id="profit-label">
            {profit >= 0 ? t('allTimeProfit') : t('allTimeLoss')}
          </h3>
          {margin !== null && (
            <span className="profit-chip">{t('marginLabel')} {margin}%</span>
          )}
        </div>

        {/* The amount gets its own block. It used to be written inline beside
            the label, which is what squeezed the two bottom figures onto one
            cramped line. */}
        <p className="profit-value">₹{formatMoney(Math.abs(profit))}</p>

        <hr className="profit-divider" />

        {/* Two equal columns, label above amount. minmax(0,1fr) lets a long
            label wrap rather than forcing the row wider than the card on a
            320px phone. */}
        <dl className="profit-meta">
          <div className="profit-col">
            <dt>
              <IncomeIcon size={15} />
              <span>{t('totalIncome')}</span>
            </dt>
            <dd>₹{formatMoney(totalIncome)}</dd>
          </div>
          <div className="profit-col">
            <dt>
              <ExpenseIcon size={15} />
              <span>{t('totalExpense')}</span>
            </dt>
            <dd>₹{formatMoney(totalExpense)}</dd>
          </div>
        </dl>
      </section>

      {/* Today's milk and the care list, side by side. Both tiles are links:
          they show a number and then answer "which records is that?" on tap. */}
      <div className="stat-grid dashboard-tiles">
        <Link
          to="/milk/records?range=today"
          className="stat green"
          style={{ color: 'inherit', textDecoration: 'none', display: 'block' }}
        >
          <div className="stat-label">
            <MilkIcon size={15} /> {t('todayMilk')}
          </div>
          <div className="stat-value">
            {todayTotal} <small>{t('litresShort')}</small>
          </div>
          {/* One line, two halves: each figure keeps its own nowrap group so
              a narrow tile never breaks "Morning: 21.8" across two lines. */}
          <div className="row-sub stat-split" style={{ marginTop: 4 }}>
            <span>
              {t('morning')}: <strong className="num">{morning}</strong>
            </span>
            <span>
              {t('evening')}: <strong className="num">{evening}</strong>
            </span>
          </div>
        </Link>

        <Link
          to="/animals"
          className={`stat ${attention.length ? 'amber' : ''}`}
          style={{ color: 'inherit', textDecoration: 'none', display: 'block' }}
        >
          <div className="stat-label">
            <HealthIcon size={15} /> {t('needsCare')}
          </div>
          <div className="stat-value">{attention.length}</div>
          <div className="row-sub stat-split" style={{ marginTop: 4 }}>
            <span>
              {t('activeAnimals')}: <strong className="num">{activeAnimals.length}</strong>
            </span>
          </div>
        </Link>
      </div>

      {/* ---- milk trend: this week, this month day by day, and the year ----
          Three slides so the same chart can answer "this week", "this month"
          and "this year" without a filter control. Swiping is the gesture the
          phone already uses for horizontal lists, and all slides stay in the
          DOM, so each view is laid out before it scrolls into view. */}
      <div className="card dashboard-trend-card">
        <Carousel
          label={t('milkTrend')}
          slides={[
            {
              key: 'week',
              label: t('last7Days'),
              node: (
                <>
                  <div className="hero-head" style={{ marginBottom: 2 }}>
                    <span className="stat-label" style={{ fontSize: '0.8rem' }}>
                      <MilkIcon size={15} /> {t('last7Days')}
                    </span>
                    <span className="badge" style={{ ...weekTrendTone, border: 0 }}>
                      {weekTrendText}
                    </span>
                  </div>

                  <MilkChart
                    data={weekTrend}
                    emptyText={t('noMilkThisWeek')}
                    unit={t('litresShort')}
                    labelSeparator=" · "
                  />

                  <div className="chart-legend">
                    <span>
                      {t('weekTotal')}:{' '}
                      <strong className="num" style={{ color: 'var(--green-800)' }}>
                        {Math.round(thisWeek * 10) / 10} {t('litresShort')}
                      </strong>
                    </span>
                    <span>
                      {t('perDay')}:{' '}
                      <strong className="num">
                        {Math.round((thisWeek / 7) * 10) / 10}
                      </strong>{' '}
                      {t('litresShort')}
                    </span>
                  </div>
                </>
              ),
            },
            {
              key: 'month',
              label: t('thisMonth'),
              node: (
                <>
                  <div className="hero-head" style={{ marginBottom: 2 }}>
                    <span className="stat-label" style={{ fontSize: '0.8rem' }}>
                      <MilkIcon size={15} /> {t('thisMonth')}
                    </span>
                    <span className="badge" style={{ ...monthTrendTone, border: 0 }}>
                      {monthTrendText}
                    </span>
                  </div>

                  <DayMatrix
                    days={monthDays}
                    today={today}
                    emptyText={t('noMilkThisMonth')}
                    unit={t('litresShort')}
                  />

                  <div className="chart-legend">
                    <span>
                      {t('thisMonth')}:{' '}
                      <strong className="num" style={{ color: 'var(--green-800)' }}>
                        {Math.round(thisMonthTotal * 10) / 10} {t('litresShort')}
                      </strong>
                    </span>
                    <span>
                      {t('perDay')}:{' '}
                      <strong className="num">
                        {Math.round(monthPerDay * 10) / 10}
                      </strong>{' '}
                      {t('litresShort')}
                    </span>
                  </div>
                </>
              ),
            },
            {
              key: 'year',
              label: t('thisYear'),
              node: (
                <>
                  <div className="hero-head" style={{ marginBottom: 2 }}>
                    <span className="stat-label" style={{ fontSize: '0.8rem' }}>
                      <MilkIcon size={15} /> {t('thisYear')}
                    </span>
                  </div>

                  <MilkChart
                    data={months}
                    emptyText={t('noMilkThisYear')}
                    unit={t('litresShort')}
                    labelSeparator=" · "
                  />

                  <div className="chart-legend">
                    <span>
                      {t('yearTotal')}:{' '}
                      <strong className="num" style={{ color: 'var(--green-800)' }}>
                        {Math.round(yearTotal * 10) / 10} {t('litresShort')}
                      </strong>
                    </span>
                    <span>
                      {t('perDay')}:{' '}
                      <strong className="num">
                        {Math.round(yearPerDay * 10) / 10}
                      </strong>{' '}
                      {t('litresShort')}
                    </span>
                  </div>
                </>
              ),
            },
          ]}
        />
      </div>

      {/* ---- quick actions ----
          All four in one row. They used to be a 2x2 grid under a "what do you
          want to add?" heading, which cost 207px for four short labels. The
          buttons announce themselves; the heading only restated them. */}
      <div className="quick-actions">
        <Link to="/milk/new" className="action-btn milk">
          <span className="emoji" aria-hidden="true">
            <MilkIcon size={17} />
          </span>
          <span className="action-label">{t('quickAddMilk')}</span>
        </Link>
        <Link to="/money/expense/new" className="action-btn expense">
          <span className="emoji" aria-hidden="true">
            <ExpenseIcon size={17} />
          </span>
          <span className="action-label">{t('quickAddExpense')}</span>
        </Link>
        <Link to="/money/income/new" className="action-btn income">
          <span className="emoji" aria-hidden="true">
            <IncomeIcon size={17} />
          </span>
          <span className="action-label">{t('quickAddIncome')}</span>
        </Link>
        <Link to="/animals/new" className="action-btn animal">
          <span className="emoji emoji-glyph" aria-hidden="true">
            🐄
          </span>
          <span className="action-label">{t('quickAddAnimal')}</span>
        </Link>
      </div>

      {attention.length > 0 && (
        <>
          <div className="section-title">
            <h2>
              <HealthIcon size={17} style={{ verticalAlign: '-3px', marginRight: 6 }} />
              {t('needsCare')}
            </h2>
            <Link to="/animals" className="btn add">
              {t('all')} <ChevronRightIcon size={14} />
            </Link>
          </div>
          <div className="list-card">
            {attention.map((a) => {
              const state = animalState(a, today)
              const reason =
                a.status === 'ill' || a.status === 'needs_care'
                  ? a.statusNote
                  : state.flags.includes('calving_soon')
                    ? t('closeToCalving')
                    : t('dueForDryOff')
              return (
                <Link
                  key={a.id}
                  to={`/animals/${a.id}`}
                  className="row"
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  <span className="row-avatar row-avatar-emoji" aria-hidden="true">
                    {typeEmoji(a)}
                  </span>
                  <div className="row-main">
                    {/* This list answers one question: why does this animal
                        need attention? Milking state is irrelevant here, so it
                        is deliberately left out - it made the row noisy and
                        pushed the actual reason out of view. */}
                    <div className="row-title">
                      <span className="row-label">{a.name || `#${a.tagNo}`}</span>
                      <StatusBadge status={a.status} />
                      <StateFlagBadges flags={state.flags} />
                    </div>
                    <div className="row-sub">
                      {labelFor(ANIMAL_TYPES, a.type, t)}
                      {a.tagNo ? ` · #${a.tagNo}` : ''}
                      {reason ? ` · ${reason}` : ''}
                    </div>
                  </div>
                  <ChevronRightIcon size={16} style={{ color: 'var(--text-faint)', flex: '0 0 auto' }} />
                </Link>
              )
            })}
          </div>
        </>
      )}

      {animals.length === 0 && (
        <div className="dashboard-empty" style={{ marginTop: 16 }}>
          <Empty emoji="🐄" text={t('noData')} />
          <Link to="/animals/new" className="btn add-wide" style={{ textDecoration: 'none' }}>
            <span className="emoji-glyph emoji-glyph-sm" aria-hidden="true">
              🐄
            </span>{' '}
            {t('addAnimal')}
          </Link>
        </div>
      )}
    </div>
  )
}
