import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useMilkForDate, useMilkInRange, useCollection, useTotal } from '../hooks/useCollection'
import { todayISO, formatMoney } from '../db'
import { animalState, needsAttention } from '../lib/animalState'
import { ANIMAL_TYPES, labelFor, typeEmoji } from '../constants'
import {
  ChartIcon,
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
  const weekStart = shiftISO(today, -6)

  const { rows: todayMilk } = useMilkForDate(today)
  const { rows: weekMilk } = useMilkInRange([weekStart, today])
  const { rows: animals } = useCollection('animals')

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

  // ---- 7-day trend ----
  // Built from a range query the app already needs, so this adds no reads.
  // Days with no record are shown as zero rather than skipped, otherwise a
  // missed evening looks like a shorter week instead of a gap.
  const weekdays = ['wdSun', 'wdMon', 'wdTue', 'wdWed', 'wdThu', 'wdFri', 'wdSat']
  const dayTotals = new Map()
  for (const m of weekMilk) {
    dayTotals.set(m.date, (dayTotals.get(m.date) || 0) + (Number(m.litres) || 0))
  }
  const trend = Array.from({ length: 7 }, (_, i) => {
    const iso = shiftISO(weekStart, i)
    const [y, mo, d] = iso.split('-').map(Number)
    const weekday = new Date(y, mo - 1, d).getDay()
    return {
      date: iso,
      weekday: t(weekdays[weekday]),
      litres: Math.round((dayTotals.get(iso) || 0) * 10) / 10,
    }
  })

  // This week (7d) vs the 7 days before it, for the one-line trend sentence.
  const thisWeek = trend.reduce((a, d) => a + d.litres, 0)
  const { rows: prevWeekMilk } = useMilkInRange([
    shiftISO(today, -13),
    shiftISO(today, -7),
  ])
  const prevWeek = prevWeekMilk.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  // With no record at all last week there is nothing to compare against, so say
  // "first week" rather than claiming the farm is "same as last week" — which
  // would be a false statement on a brand-new farm.
  const trendDir =
    prevWeek === 0 ? 'none' : thisWeek > prevWeek ? 'up' : thisWeek < prevWeek ? 'down' : 'flat'
  const trendPct =
    prevWeek > 0 ? Math.round(Math.abs((thisWeek - prevWeek) / prevWeek) * 100) : null
  const trendText =
    trendDir === 'up'
      ? `↑ ${trendPct}% ${t('trendUp')}`
      : trendDir === 'down'
        ? `↓ ${trendPct}% ${t('trendDown')}`
        : trendDir === 'flat'
          ? t('trendFlat')
          : t('trendFirstWeek')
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

      {/* ---- 7-day milk trend ---- */}
      <div className="card" style={{ marginTop: 10 }}>
        <div className="hero-head" style={{ marginBottom: 2 }}>
          <span className="stat-label" style={{ fontSize: '0.8rem' }}>
            <MilkIcon size={15} /> {t('last7Days')}
          </span>
          <span className="badge" style={{ ...trendTone, border: 0 }}>
            {trendText}
          </span>
        </div>

        <MilkChart days={trend} emptyText={t('noMilkThisWeek')} labelSeparator=" · " />

        <div className="chart-legend">
          <span>
            {t('weekTotal')}:{' '}
            <strong className="num" style={{ color: 'var(--green-800)' }}>
              {Math.round(thisWeek * 10) / 10} {t('litresShort')}
            </strong>
          </span>
          <span>
            {t('perDay')}:{' '}
            <strong className="num">{Math.round((thisWeek / 7) * 10) / 10}</strong>{' '}
            {t('litresShort')}
          </span>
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

      {purchaseAll > 0 && (
        <div className="total-strip" style={{ marginTop: 12, marginBottom: 0 }}>
          <span>
            <span className="emoji-glyph emoji-glyph-sm" aria-hidden="true">
              🐄
            </span>{' '}
            {t('purchaseCost')}
          </span>
          <strong className="num">₹{formatMoney(purchaseAll)}</strong>
        </div>
      )}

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
