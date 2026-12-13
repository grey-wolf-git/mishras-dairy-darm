import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useMilkForDate, useMilkInRange, useCollection, useTotal } from '../hooks/useCollection'
import { todayISO, formatMoney } from '../db'
import { animalState, needsAttention } from '../lib/animalState'
import { ANIMAL_TYPES, labelFor, typeEmoji } from '../constants'
import { anchorForToday, boundsFor, bucketsFor, foldMilk, isoOf } from '../lib/period'
import PeriodFilter from '../components/PeriodFilter'
import {
  ChevronRightIcon,
  ExpenseIcon,
  HealthIcon,
  IncomeIcon,
  MilkIcon,
} from '../components/icons'
import {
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

export default function Dashboard() {
  const { t, lang } = useApp()
  const today = todayISO()

  const { rows: todayMilk } = useMilkForDate(today)
  const { rows: animals } = useCollection('animals')

  // ---- summary period ----
  // The milk card can be read as a day, a month or a year. All three share one
  // anchor set, so switching Day -> Month -> Year lands on the same date rather
  // than jumping back to today.
  const [kind, setKind] = useState('day')
  const [anchor, setAnchor] = useState(anchorForToday)
  const [from, to] = boundsFor(kind, anchor[kind], today)
  const buckets = bucketsFor(kind, anchor[kind], to, lang === 'hi' ? 'hi-IN' : 'en-IN')
  const { rows: periodMilk } = useMilkInRange([from, to])
  const chartData = foldMilk(kind, buckets, periodMilk)

  // All-time money, not just this month. A new month starts with zero records,
  // so a month-only figure made the farm look like it had lost everything on
  // the 1st. These are Firestore aggregates - one document read each.
  const { total: milkIncomeAll } = useTotal('milk', 'amount')
  const { total: otherIncomeAll } = useTotal('income', 'amount')
  const { total: expenseAll } = useTotal('expenses', 'amount')
  // Buying an animal is an investment, not a monthly bill - but it IS money
  // spent, so it has to count or the profit figure is fiction.
  const { total: purchaseAll } = useTotal('animals', 'purchasePrice')

  const morning = sum(todayMilk.filter((m) => m.session === 'morning'), 'litres')
  const evening = sum(todayMilk.filter((m) => m.session === 'evening'), 'litres')
  const todayTotal = morning + evening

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

  // ---- the selected period's own figures ----
  // Summed from the same rows the chart draws, so the totals under a bar chart
  // always agree with the bars above them.
  const periodLitres = periodMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const periodAmount = periodMilk.reduce((a, r) => a + (Number(r.amount) || 0), 0)

  // How many buckets the period actually covers, for the per-day average. For
  // the current period that is days elapsed, not days in the calendar - an
  // average over days that have not happened yet reads far too low.
  // How many days the period covers so far, for the per-day average. Counted
  // from the range rather than from buckets, because a year's buckets are
  // months (12 of them) and dividing by 12 would give a monthly average under a
  // label that says "per day".
  const periodDays = (() => {
    const [fy, fm, fd] = from.split('-').map(Number)
    const [ty, tm, td] = to.split('-').map(Number)
    const ms = Date.UTC(ty, tm - 1, td) - Date.UTC(fy, fm - 1, fd)
    return Math.max(1, Math.round(ms / 86400000) + 1)
  })()

  // ---- comparison with the period before it ----
  // Same shape, immediately before: yesterday for a day, last month for a
  // month, last year for a year. That is what makes the chip mean something.
  const prevBounds = (() => {
    if (kind === 'day') return [shiftISO(from, -1), shiftISO(from, -1)]
    if (kind === 'month') {
      const first = new Date(anchor.month.y, anchor.month.m - 1, 1)
      const last = new Date(anchor.month.y, anchor.month.m, 0)
      return [isoOf(first), isoOf(last)]
    }
    const y = anchor.year.y - 1
    return [`${y}-01-01`, `${y}-12-31`]
  })()
  const { rows: prevMilk } = useMilkInRange(prevBounds)
  const prevLitres = prevMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)

  // With nothing recorded before, say "first period" rather than claiming the
  // farm is "same as before" - which would be a false statement on a new farm.
  const hasBaseline = prevLitres > 0
  const trendDir = !hasBaseline
    ? 'none'
    : periodLitres > prevLitres
      ? 'up'
      : periodLitres < prevLitres
        ? 'down'
        : 'flat'
  const trendPct = hasBaseline
    ? Math.round(Math.abs((periodLitres - prevLitres) / prevLitres) * 100)
    : null
  const trendText =
    trendDir === 'up'
      ? `↑ ${trendPct}% ${t('trendUpPeriod')}`
      : trendDir === 'down'
        ? `↓ ${trendPct}% ${t('trendDownPeriod')}`
        : trendDir === 'flat'
          ? t('trendFlatPeriod')
          : t('trendFirstPeriod')
  const trendTone =
    trendDir === 'up'
      ? { background: 'var(--green-50)', color: 'var(--green-800)' }
      : trendDir === 'down'
        ? { background: 'var(--red-50)', color: 'var(--red-600)' }
        : { background: 'var(--cream-deep)', color: 'var(--text-soft)' }

  const dateLabel = new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  })

  return (
    <div className="screen">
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

      {/* Today's milk and the care list, side by side. */}
      <div className="stat-grid" style={{ marginTop: 10 }}>
        <div className="stat green">
          <div className="stat-label">
            <MilkIcon size={15} /> {t('todayMilk')}
          </div>
          <div className="stat-value">
            {todayTotal} <small>{t('litresShort')}</small>
          </div>
          <div className="row-sub" style={{ marginTop: 4 }}>
            {t('morning')}: <strong className="num">{morning}</strong> ·{' '}
            {t('evening')}: <strong className="num">{evening}</strong>
          </div>
        </div>

        <Link
          to="/animals"
          className={`stat ${attention.length ? 'amber' : ''}`}
          style={{ color: 'inherit', textDecoration: 'none', display: 'block' }}
        >
          <div className="stat-label">
            <HealthIcon size={15} /> {t('needsCare')}
          </div>
          <div className="stat-value">{attention.length}</div>
          <div className="row-sub" style={{ marginTop: 4 }}>
            {t('activeAnimals')}: <strong className="num">{activeAnimals.length}</strong>
          </div>
        </Link>
      </div>

      {/* ---- milk summary for one period ---- */}
      <div className="card" style={{ marginTop: 10 }}>
        <div className="hero-head" style={{ marginBottom: 2 }}>
          <span className="stat-label" style={{ fontSize: '0.8rem' }}>
            <MilkIcon size={15} /> {t('milkSummary')}
          </span>
          <span className="badge" style={{ ...trendTone, border: 0 }}>
            {trendText}
          </span>
        </div>

        {/* Day / Month / Year and the period it is showing. Small and inline,
            so it sits in the card rather than opening a panel over it. */}
        <PeriodFilter
          kind={kind}
          date={anchor[kind]}
          today={today}
          onKind={setKind}
          onDate={(next) => setAnchor((a) => ({ ...a, [kind]: next }))}
        />

        <MilkChart
          data={chartData.map((d, i) => ({ ...d, key: buckets[i].key }))}
          emptyText={t('noMilkThisPeriod')}
          unit={t('litresShort')}
        />

        <div className="chart-legend">
          <span>
            {t('periodTotal')}:{' '}
            <strong className="num" style={{ color: 'var(--green-800)' }}>
              {Math.round(periodLitres * 10) / 10} {t('litresShort')}
            </strong>
          </span>
          <span>
            {t('perDay')}:{' '}
            <strong className="num">
              {Math.round((periodLitres / periodDays) * 10) / 10}
            </strong>{' '}
            {t('litresShort')}
          </span>
          {periodAmount > 0 && (
            <span>
              {t('amount')}:{' '}
              <strong className="num">₹{formatMoney(periodAmount)}</strong>
            </span>
          )}
        </div>
      </div>

      {/* ---- quick actions ---- */}
      <div className="section-title">
        <h2>{t('quickActions')}</h2>
      </div>
      <div className="quick-actions" style={{ marginTop: 0 }}>
        <Link to="/milk/new" className="action-btn milk">
          <span className="emoji" aria-hidden="true">
            <MilkIcon size={18} />
          </span>
          <span className="action-label">{t('quickAddMilk')}</span>
        </Link>
        <Link to="/money/expense/new" className="action-btn expense">
          <span className="emoji" aria-hidden="true">
            <ExpenseIcon size={18} />
          </span>
          <span className="action-label">{t('quickAddExpense')}</span>
        </Link>
        <Link to="/money/income/new" className="action-btn income">
          <span className="emoji" aria-hidden="true">
            <IncomeIcon size={18} />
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
        <div style={{ marginTop: 16 }}>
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
