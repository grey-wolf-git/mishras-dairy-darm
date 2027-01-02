import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  useMilkInRange,
  useExpensesInRange,
  useIncomeInRange,
  useCollection,
} from '../hooks/useCollection'
import {
  EXPENSE_CATEGORIES,
  INACTIVE_STATUSES,
  INCOME_SOURCES,
  typeEmoji,
  typeLabelKey,
} from '../constants'
import { formatDate, formatMoney } from '../db'
import { Empty, MilkChart, PagedTabs, Pager } from '../components/UI'
import {
  ChartIcon,
  ExpenseIcon,
  IncomeIcon,
  MilkIcon,
  MoonIcon,
  SunIcon,
} from '../components/icons'
import DateRange from '../components/DateRange'
import MultiSelect from '../components/MultiSelect'
import { REPORT_START, clampToReportStart } from '../lib/period'

const num = (v) => Number(v) || 0
const sum = (rows, f = 'amount') => rows.reduce((a, r) => a + num(r[f]), 0)
const pct = (part, whole) => (whole > 0 ? Math.round((part / whole) * 100) : null)
const round1 = (v) => Math.round(v * 10) / 10
// Money with an explicit minus in front of the rupee sign: "-₹1,200" reads as
// a loss at a glance, whereas the locale's "₹-1,200" puts the sign where the
// eye skips it.
const signedMoney = (v) => `${v < 0 ? '−' : ''}₹${formatMoney(Math.abs(v))}`

/** Whole days between two 'YYYY-MM-DD' strings, inclusive. */
function daysInclusive(from, to) {
  if (!from || !to) return 0
  const [y1, m1, d1] = from.split('-').map(Number)
  const [y2, m2, d2] = to.split('-').map(Number)
  const a = Date.UTC(y1, m1 - 1, d1)
  const b = Date.UTC(y2, m2 - 1, d2)
  return Math.max(0, Math.round((b - a) / 86400000) + 1)
}

/** 'YYYY-MM' of a 'YYYY-MM-DD' date. */
const monthKey = (iso) => String(iso || '').slice(0, 7)

/**
 * Every month touched by a [from, to] range, oldest first. A single-day or
 * single-month range still returns one month, so the monthly tables always
 * have a column to show.
 */
function monthsBetween(from, to) {
  const keys = []
  const [y, m] = from.split('-').map(Number)
  const [ey, em] = to.split('-').map(Number)
  const start = y * 12 + (m - 1)
  const end = ey * 12 + (em - 1)
  for (let i = start; i <= end; i++) {
    keys.push(`${Math.floor(i / 12)}-${String((i % 12) + 1).padStart(2, '0')}`)
  }
  return keys
}

/**
 * Short "Jan" style month label for a 'YYYY-MM' key, in the app's language.
 * A range that crosses a year boundary adds the year ("Jan 26") so two Januaries
 * never read as the same row.
 */
function monthLabel(key, lang, withYear = false) {
  const [y, m] = key.split('-').map(Number)
  const opts = withYear ? { month: 'short', year: '2-digit' } : { month: 'short' }
  return new Date(y, m - 1, 1).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', opts)
}

/**
 * Tinted bar list, used for every "how much did each X cost" ranking.
 * Each row: label on the left, amount on the right, bar underneath showing
 * the share of the largest row. Bars are one colour per tone so a list never
 * turns into a patchwork, and the amount is always printed - the bar is the
 * glance, the number is the fact.
 */
function BarList({ rows, tone = 'green', emptyText }) {
  const max = Math.max(...rows.map((r) => r.value), 0)
  if (!rows.length || max <= 0) return <p className="muted">{emptyText}</p>
  return (
    <div className="bar-list">
      {rows.map((r) => (
        <div key={r.key} className="bar-row">
          <div className="bar-row-head">
            <span className="bar-row-label">{r.label}</span>
            <strong className={`bar-row-value${r.tone ? ` is-${r.tone}` : ` is-${tone}`}`}>
              {r.display ?? `₹${formatMoney(r.value)}`}
              {r.share !== undefined && <small className="muted"> · {r.share}%</small>}
            </strong>
          </div>
          <div className="bar-track">
            <div
              className={`bar-fill is-${r.tone ?? tone}`}
              style={{ width: `${Math.max((r.value / max) * 100, 2)}%` }}
            />
          </div>
        </div>
      ))}
    </div>
  )
}

/** KPI grid: 2 per row on phones, 3 when there is room. */
function Kpis({ items }) {
  return (
    <div className="kpi-grid">
      {items.map((k) => (
        <div key={k.label} className={`kpi${k.tone ? ` is-${k.tone}` : ''}`}>
          <div className="kpi-label">{k.label}</div>
          <div className="kpi-value">{k.value}</div>
          {k.sub && <div className="kpi-sub">{k.sub}</div>}
        </div>
      ))}
    </div>
  )
}

/** A simple card with a heading line, so report cards read as one family.
 *
 * `fill` lets the card take the height the page has left over (a long list of
 * months, a table) and scroll its own body instead of pushing the page taller
 * than the screen - the same idea as the animal record's carousel. */
function Section({ title, hint, fill = false, children }) {
  return (
    <section className={`card report-card${fill ? ' report-card-fill' : ''}`}>
      <div className="hero-head" style={{ marginBottom: 8 }}>
        <h3 className="report-card-title">{title}</h3>
        {hint && <span className="hint">{hint}</span>}
      </div>
      {fill ? <div className="report-scroll">{children}</div> : children}
    </section>
  )
}

/** Compact table. Scrolls horizontally rather than squeezing columns together. */
function Table({ head, rows, emptyText }) {
  if (!rows.length) return <p className="muted">{emptyText}</p>
  return (
    <div className="report-table-wrap">
      <table className="report-table">
        <thead>
          <tr>
            {head.map((h) => (
              <th key={h} scope="col">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.key}>
              {r.cells.map((c, j) => (
                <td key={j} className={j === 0 ? 'is-label' : 'num'}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default function Reports() {
  const { t, lang } = useApp()

  // Defaults to This year — the same control, and same default, as Money.
  const [span, setSpan] = useState(() => {
    const n = new Date()
    const pad = (v) => String(v).padStart(2, '0')
    const first = `${n.getFullYear()}-01-01`
    const today = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`
    return { key: 'thisYear', from: first, to: today }
  })
  // Metabase-style multi-select: any number of animals can be picked at once
  // (or none = the whole farm). Kept as an array of ids.
  const [animalFilter, setAnimalFilter] = useState([]) // [] | [animalId, ...]
  // The per-animal profit list pages like every other list in the app: the
  // card lives inside one screen, so a long herd is browsed a page at a time
  // rather than pushing the screen into a scroll.
  const [animalPage, setAnimalPage] = useState(0)
  // Five tabs. Each is one question the farm actually asks:
  //   profit  - is the farm making money in this period?
  //   trends  - how is it moving month to month, which days stand out?
  //   animals - which animals pay for themselves?
  //   milk    - how much, at what rate, from whom?
  //   money   - where did the money come from and go to?
  const [tab, setTab] = useState('profit')
  // Each tab can have more material than one phone screen holds, so its
  // cards are split into pages (see TABS in the render). The page is kept per
  // tab and reset when the tab changes - landing back mid-way through a
  // different tab's pages would be confusing.
  const [page, setPage] = useState(0)
  const changeTab = (key) => {
    setTab(key)
    setPage(0)
  }
  // Jumping from the per-animal list to that animal's profit page is itself a
  // tab change, so it goes through the same reset.
  const openAnimalProfit = (id) => {
    setAnimalFilter([id])
    changeTab('profit')
  }

  // Profit and loss are counted from 1 Jan 2027 onwards: a range that reaches
  // back before it (All time, or a custom range starting earlier) is clamped
  // to the reporting period start.
  const spanFrom = clampToReportStart(span.from)
  const bounds = useMemo(() => [spanFrom, span.to], [spanFrom, span.to])

  const { rows: milkAll } = useMilkInRange(bounds)
  const { rows: expensesAll } = useExpensesInRange(bounds)
  const { rows: incomesAll } = useIncomeInRange(bounds)
  const { rows: animals } = useCollection('animals')

  const active = animals.filter((a) => !INACTIVE_STATUSES.includes(a.status))
  const selectedAnimals = active.filter((a) => animalFilter.includes(a.id))
  const selectedIds = new Set(selectedAnimals.map((a) => a.id))
  const isFarmWide = selectedAnimals.length === 0

  // ---- shared (whole-farm) expenses, split equally across active animals ----
  const sharedExpensesAll = expensesAll.filter((e) => e.scope === 'shared' || !e.scope)
  const animalScopedAll = expensesAll.filter((e) => e.scope === 'animal')
  const sharedTotalAll = sum(sharedExpensesAll)
  const activeCount = Math.max(active.length, 1)
  const sharedPerAnimal = sharedTotalAll / activeCount

  // ---- rows scoped to the chosen view ----
  // With animals picked, milk and animal-scoped expenses are narrowed to those
  // animals; each picked animal also carries an equal share of shared costs.
  const milk = isFarmWide ? milkAll : milkAll.filter((m) => selectedIds.has(m.animalId))
  const expenses = isFarmWide
    ? expensesAll
    : expensesAll.filter((e) => selectedIds.has(e.animalId))
  // Other income (animal sales etc.) is farm-wide only: it is not this animal's
  // milk production.
  const otherIncome = isFarmWide ? incomesAll : []

  // Animals bought inside this range. Farm-wide: every purchase in range; one
  // animal: its own purchase price.
  const purchasedInRange = animals.filter(
    (a) =>
      num(a.purchasePrice) > 0 &&
      a.purchaseDate &&
      a.purchaseDate >= bounds[0] &&
      a.purchaseDate <= bounds[1] &&
      (isFarmWide ? true : selectedIds.has(a.id)),
  )
  const purchasesInRange = purchasedInRange.reduce((tt, a) => tt + num(a.purchasePrice), 0)

  // ---- headline totals ----
  const milkIncome = sum(milk)
  const totalIncome = milkIncome + sum(otherIncome)
  const ownExpenses = sum(expenses)
  // One picked animal gets one share of shared costs; several picked animals
  // get one share each.
  const sharedShare = isFarmWide ? 0 : sharedPerAnimal * selectedAnimals.length
  const totalExpense = ownExpenses + sharedShare + purchasesInRange
  const profit = totalIncome - totalExpense
  // Profit that came from milk alone: milk income minus every cost counted in
  // this view (other income such as animal sales is left out).
  const milkProfit = milkIncome - totalExpense
  const totalLitres = sum(milk, 'litres')
  // Profit per litre is taken against the milk-only profit so the two figures
  // on the tile agree (and an animal sale does not inflate the per-litre rate).
  const profitPerLitreMilk = totalLitres > 0 ? milkProfit / totalLitres : null
  const avgRate = totalLitres > 0 ? milkIncome / totalLitres : 0
  const margin = totalIncome > 0 ? Math.round((profit / totalIncome) * 100) : null
  const bulkLitres = isFarmWide ? 0 : sum(milkAll.filter((m) => !m.animalId), 'litres')
  const bulkLitresAll = isFarmWide ? sum(milkAll.filter((m) => !m.animalId), 'litres') : 0

  // ---- period facts ----
  // "All time" starts at 1970-01-01 in the range picker. Spreading averages
  // over 56 empty years and drawing hundreds of empty months would bury the
  // real records, so for All time the reporting calendar starts at the first
  // record in view (today when there is none yet).
  // The farm's calendar starts on the day its first record was entered:
  // day counts and per-day averages never include days before the farm
  // existed (or before the earliest record in the chosen range).
  const dataStart = (() => {
    let first = bounds[1]
    const consider = (rows, field = 'date') => {
      for (const r of rows) {
        if (r[field] && r[field] < first) first = r[field]
      }
    }
    consider(milk)
    consider(expenses)
    consider(otherIncome)
    consider(purchasedInRange, 'purchaseDate')
    // Never count days before the chosen range starts (or, for "all time",
    // before the very first record on the farm).
    if (span.key !== 'all' && first < bounds[0]) first = bounds[0]
    return first
  })()
  const days = daysInclusive(dataStart, bounds[1])
  const milkDays = new Set(milk.map((m) => m.date)).size
  const perDayLitres = days > 0 ? totalLitres / days : 0
  const perDayProfit = days > 0 ? profit / days : 0
  const costPerLitre = totalLitres > 0 ? totalExpense / totalLitres : null
  const countBasis = isFarmWide ? active.length : selectedAnimals.length
  const costPerAnimal = countBasis > 0 ? totalExpense / countBasis : null
  const profitPerAnimal = countBasis > 0 ? profit / countBasis : null

  // Fat / SNF averages: only rows that carry a reading contribute, so a farm
  // that stopped recording fat does not drag the average down.
  const fatRows = milk.filter((m) => num(m.fat) > 0)
  const snfRows = milk.filter((m) => num(m.snf) > 0)
  const avgFat = fatRows.length ? sum(fatRows, 'fat') / fatRows.length : null
  const avgSnf = snfRows.length ? sum(snfRows, 'snf') / snfRows.length : null

  // ---- time buckets (oldest first, every month/year in the range) ----
  // Month columns are the useful grain for anything up to two years. A longer
  // stretch (typically All time) is rolled up by year so the chart and the
  // table stay readable instead of growing a 60-column scroll.
  const monthKeys = monthsBetween(dataStart, bounds[1])
  const byYear = monthKeys.length > 24
  const bucketKey = byYear ? (iso) => String(iso || '').slice(0, 4) : monthKey
  // Across a new year, month names alone repeat ("Jan" twice). Adding the
  // year only then keeps the common single-year table as narrow as before.
  const crossYear =
    !byYear &&
    new Set(monthKeys.map((k) => k.slice(0, 4))).size > 1
  const bucketDefs = byYear
    ? Array.from(
        { length: Number(bounds[1].slice(0, 4)) - Number(dataStart.slice(0, 4)) + 1 },
        (_, i) => {
          const y = String(Number(dataStart.slice(0, 4)) + i)
          return { key: y, label: y }
        },
      )
    : monthKeys.map((key) => ({ key, label: monthLabel(key, lang, crossYear) }))

  const monthBuckets = bucketDefs.map((b) => {
    const inBucket = (iso) => bucketKey(iso) === b.key
    const m = milk.filter((r) => inBucket(r.date))
    const e = expenses.filter((r) => inBucket(r.date))
    const i = isFarmWide ? incomesAll.filter((r) => inBucket(r.date)) : []
    const p = purchasedInRange.filter((a) => inBucket(a.purchaseDate))
    // One animal carries an equal share of each period's shared expenses -
    // not its whole-period share once per month, which would multiply its
    // cost by the number of months on screen.
    const sharedSharePeriod = isFarmWide
      ? 0
      : (sum(sharedExpensesAll.filter((r) => inBucket(r.date))) / activeCount) *
        selectedAnimals.length
    const income = sum(m) + sum(i)
    const expense = sum(e) + sum(p) + sharedSharePeriod
    const litres = sum(m, 'litres')
    const milkIncome = sum(m)
    return {
      key: b.key,
      label: b.label,
      litres,
      avgRate: litres > 0 ? milkIncome / litres : null,
      income,
      expense,
      profit: income - expense,
    }
  })

  // Best month only means something when there is more than one to compare.
  const monthsWithData = monthBuckets.filter((b) => b.income > 0 || b.expense > 0)
  const bestMonth =
    monthsWithData.length > 1
      ? monthsWithData.reduce((a, b) => (b.profit > a.profit ? b : a))
      : null
  const lowestMonth =
    monthsWithData.length > 1
      ? monthsWithData.reduce((a, b) => (b.profit < a.profit ? b : a))
      : null

  // ---- best milk day ----
  const dayTotals = new Map()
  for (const m of milk) {
    dayTotals.set(m.date, (dayTotals.get(m.date) || 0) + num(m.litres))
  }
  let peakDay = null
  for (const [date, litres] of dayTotals) {
    if (!peakDay || litres > peakDay.litres) peakDay = { date, litres }
  }

  // ---- expense breakdown: every category plus purchases, biggest first ----
  // On one animal the shared-cost share is part of its total expense but has
  // no expense row of its own, so it gets its own line here - otherwise the
  // category shares would be percentages of a total they do not add up to.
  const byCategory = [
    ...EXPENSE_CATEGORIES.map((c) => ({
      key: c.value,
      label: t(c.labelKey),
      value: sum(expenses.filter((e) => e.category === c.value)),
    })),
    { key: '__purchase', label: t('purchaseCost'), value: purchasesInRange },
    ...(!isFarmWide && sharedShare > 0
      ? [{ key: '__shared', label: t('sharedShare'), value: sharedShare }]
      : []),
  ]
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((c) => ({ ...c, share: pct(c.value, totalExpense) }))
  const expenseCatsTotal = byCategory.reduce((a, c) => a + c.value, 0)

  // Shared vs animal-specific vs purchases (farm-wide view only makes sense:
  // on one animal its own costs are already isolated).
  const expenseSplit = isFarmWide
    ? [
        { key: 'shared', label: t('sharedExpenses'), value: sharedTotalAll },
        { key: 'animal', label: t('animalExpenses'), value: sum(animalScopedAll) },
        { key: 'purchase', label: t('purchaseCost'), value: purchasesInRange },
      ]
        .filter((r) => r.value > 0)
        .map((r) => ({ ...r, share: pct(r.value, totalExpense) }))
    : []

  // ---- income split ----
  const otherIncomeRows = isFarmWide ? incomesAll : []
  const knownSources = INCOME_SOURCES.filter((s) => s.value !== 'milk')
  const incomeSplit = [
    // Milk records plus any hand-entered income row marked as milk sales.
    {
      key: 'milk',
      label: t('milkSaleIncome'),
      value: milkIncome + sum(otherIncomeRows.filter((r) => r.source === 'milk')),
    },
    ...knownSources.map((s) => ({
      key: s.value,
      label: t(s.labelKey),
      // Rows with no source at all fold into "Other" so the split adds up to
      // what was earned instead of silently dropping them.
      value: sum(
        otherIncomeRows.filter(
          (r) => r.source === s.value || (s.value === 'other' && !r.source),
        ),
      ),
    })),
  ]
    .filter((r) => r.value > 0)
    .sort((a, b) => b.value - a.value)
    .map((r) => ({ ...r, share: pct(r.value, totalIncome) }))

  // ---- milk buyers ----
  const buyerTotals = new Map()
  for (const m of milk) {
    if (!m.soldTo) continue
    const key = String(m.soldTo).trim()
    if (!key) continue
    buyerTotals.set(key, (buyerTotals.get(key) || 0) + num(m.amount))
  }
  const buyers = Array.from(buyerTotals, ([name, value]) => ({ key: name, label: name, value }))
    .sort((a, b) => b.value - a.value)
    .map((b) => ({ ...b, share: pct(b.value, milkIncome) }))
  const unnamedBuyerIncome = sum(milk.filter((m) => !String(m.soldTo || '').trim()))

  // ---- biggest individual expenses ----
  const topExpenses = [
    ...expenses.map((e) => ({
      key: `e-${e.id}`,
      date: e.date,
      label: t(
        (EXPENSE_CATEGORIES.find((c) => c.value === e.category) || { labelKey: 'catOther' })
          .labelKey,
      ),
      note: e.note || '',
      value: num(e.amount),
    })),
    ...purchasedInRange.map((a) => ({
      key: `p-${a.id}`,
      date: a.purchaseDate,
      label: t('purchaseCost'),
      note: a.name || `#${a.tagNo || '—'}`,
      value: num(a.purchasePrice),
    })),
  ]
    .sort((a, b) => b.value - a.value)
    .slice(0, 5)

  // ---- per-animal comparison (always farm-wide, whatever the picker says) ----
  // Purchases in the range are collected independently of the animal filter so
  // this list never changes shape when one animal is selected elsewhere.
  const farmPurchasesInRange = animals.filter(
    (a) =>
      num(a.purchasePrice) > 0 &&
      a.purchaseDate &&
      a.purchaseDate >= bounds[0] &&
      a.purchaseDate <= bounds[1],
  )
  const perAnimal = active
    .map((a) => {
      const ownMilk = milkAll.filter((m) => m.animalId === a.id)
      const ownIncome = sum(ownMilk)
      const ownExpense = sum(expensesAll.filter((e) => e.animalId === a.id))
      // Purchase price counts as that animal's cost when bought inside the
      // selected range; an animal bought earlier has already been paid for.
      const ownPurchase = farmPurchasesInRange.some((p) => p.id === a.id)
        ? num(a.purchasePrice)
        : 0
      const cost = ownExpense + sharedPerAnimal + ownPurchase
      const litres = sum(ownMilk, 'litres')
      return {
        ...a,
        litres,
        income: ownIncome,
        ownExpense,
        ownPurchase,
        sharedShare: sharedPerAnimal,
        cost,
        profit: ownIncome - cost,
        hasIncome: ownMilk.length > 0,
        // True when this animal has any record of its own in the period. Its
        // share of shared expenses is not a record, so an animal with nothing
        // recorded still says "no data" instead of looking like a real loss.
        hasData: ownMilk.length > 0 || ownExpense > 0 || ownPurchase > 0,
      }
    })
    .sort((a, b) => b.profit - a.profit)

  // Five per page: the card's rows are two lines each, so five of them plus
  // the card's heading, the pager and the hint is one phone screenful.
  const ANIMALS_PER_PAGE = 5
  const animalPageCount = Math.max(1, Math.ceil(perAnimal.length / ANIMALS_PER_PAGE))
  const animalPageSafe = Math.min(animalPage, animalPageCount - 1)
  const visibleAnimals = perAnimal.slice(
    animalPageSafe * ANIMALS_PER_PAGE,
    animalPageSafe * ANIMALS_PER_PAGE + ANIMALS_PER_PAGE,
  )

  // Milk attributed to a named animal. Bulk-tank rows (animalId = null) are
  // real litres but cannot belong to any one animal, so per-animal shares and
  // per-animal averages are taken against this figure, not totalLitres.
  const animalLitres = sum(perAnimal, 'litres')

  // Animals that actually produced milk this period, for the milk tab.
  const milkByAnimal = perAnimal
    .filter((a) => a.litres > 0)
    .sort((a, b) => b.litres - a.litres)
    .map((a) => ({
      ...a,
      value: a.litres,
      label: a.name || `#${a.tagNo || '—'}`,
      display: `${round1(a.litres)} ${t('litresShort')}`,
      share: pct(a.litres, animalLitres),
    }))

  // ---- animal status counts (always whole farm) ----
  const lactating = active.filter((a) => a.lactating === true)
  const pregnantCount = active.filter((a) => a.pregnant === true).length
  const soldOrDied = animals.filter((a) => a.status === 'sold' || a.status === 'died')
  const cows = active.filter((a) => a.type === 'cow' || a.type === 'calf').length
  const buffaloes = active.filter((a) => a.type === 'buffalo').length
  const avgYield = lactating.length > 0 ? round1(animalLitres / lactating.length) : null

  // ---- morning / evening ----
  const morningLitres = sum(milk.filter((m) => m.session === 'morning'), 'litres')
  const eveningLitres = sum(milk.filter((m) => m.session === 'evening'), 'litres')

  // ---- trend chart data: one bar per month (or year) in the range ----
  const milkTrendData = monthBuckets.map((b) => ({
    key: b.key,
    label: b.label,
    value: round1(b.litres),
  }))
  // A single bucket has nothing to trend, so the chart shows when there are at
  // least two in the range.
  const showTrend = monthBuckets.length > 1

  // ---- previous period comparison, same number of days ----
  // Compares the range against the stretch immediately before it, of equal
  // length. Off for "All time" (no defined previous stretch) and for ranges
  // longer than a year, where the prior year would be a heavy extra read.
  const prevBounds = useMemo(() => {
    if (span.key === 'all' || !span.from || !span.to) return null
    const len = daysInclusive(span.from, span.to)
    if (len <= 0 || len > 400) return null
    const shift = (iso, delta) => {
      const [y, m, d] = iso.split('-').map(Number)
      const dt = new Date(Date.UTC(y, m - 1, d) + delta)
      return dt.toISOString().slice(0, 10)
    }
    const prevFrom = shift(spanFrom, -len)
    if (prevFrom < REPORT_START) return null
    return [prevFrom, shift(spanFrom, -1)]
  }, [span.key, span.from, spanFrom, span.to])

  const EMPTY_BOUNDS = ['0000-01-01', '0000-01-01']
  const { rows: prevMilk, loading: prevMilkLoading } = useMilkInRange(
    prevBounds ?? EMPTY_BOUNDS,
  )
  const { rows: prevExpenses, loading: prevExpensesLoading } = useExpensesInRange(
    prevBounds ?? EMPTY_BOUNDS,
  )
  const { rows: prevIncome, loading: prevIncomeLoading } = useIncomeInRange(
    prevBounds ?? EMPTY_BOUNDS,
  )

  // While the previous-period queries are still arriving, a partial set would
  // read as "profit fell from near zero", so the comparison waits for all
  // three to have reported.
  const prevLoaded = !prevMilkLoading && !prevExpensesLoading && !prevIncomeLoading

  let prevProfit = null
  if (prevBounds && prevLoaded) {
    const pm = isFarmWide ? prevMilk : prevMilk.filter((m) => selectedIds.has(m.animalId))
    const pe = isFarmWide
      ? prevExpenses
      : prevExpenses.filter((e) => selectedIds.has(e.animalId))
    const pi = isFarmWide ? prevIncome : []
    const peShared = isFarmWide
      ? 0
      : (sum(prevExpenses.filter((e) => e.scope === 'shared' || !e.scope)) / activeCount) *
        selectedAnimals.length
    const pPurchase = animals
      .filter(
        (a) =>
          num(a.purchasePrice) > 0 &&
          a.purchaseDate &&
          a.purchaseDate >= prevBounds[0] &&
          a.purchaseDate <= prevBounds[1] &&
          (isFarmWide ? true : selectedIds.has(a.id)),
      )
      .reduce((tt, a) => tt + num(a.purchasePrice), 0)
    const pIncome = sum(pm) + sum(pi)
    const pExpense = sum(pe) + peShared + pPurchase
    // With no records at all in the previous stretch there is nothing to
    // compare against, so say so rather than showing a fake +100%.
    if (pm.length || sum(pe) > 0 || pi.length || pPurchase > 0) {
      prevProfit = { income: pIncome, expense: pExpense, profit: pIncome - pExpense }
    }
  }

  const compareText = (() => {
    if (!prevBounds || !prevLoaded) return null
    if (!prevProfit) return t('noPreviousData')
    const delta = profit - prevProfit.profit
    if (prevProfit.profit === 0) {
      return delta === 0 ? t('sameAsPrevious') : `${delta > 0 ? '↑' : '↓'} ${signedMoney(Math.abs(delta))}`
    }
    const p = Math.round(Math.abs((delta / Math.abs(prevProfit.profit)) * 100))
    if (delta > 0) return `↑ ${p}%`
    if (delta < 0) return `↓ ${p}%`
    return t('sameAsPrevious')
  })()

  const animalLabel = (a) => a.name || `#${a.tagNo || '—'}`
  const scopeLabel = isFarmWide
    ? t('wholeFarm')
    : selectedAnimals.length === 1
      ? animalLabel(selectedAnimals[0])
      : t('selectedCount', { n: selectedAnimals.length })

  // ---- tab pages ------------------------------------------------------------
  // A phone screen holds roughly one chart card plus one list, so each tab's
  // content is grouped into pages of that size. The page control sits under
  // the tabs, and the prev/next pager under the content, so the whole tab is
  // browsed the same way the lists elsewhere in the app are paged.
  //
  // Only the active page is rendered, which is what keeps the screen to one
  // viewport: mounting every page and hiding the rest would still cost the
  // height of the tallest one.
  const TAB_PAGES = {
    profit: [{ key: 'overview', label: t('pageOverview') }],
    trends: [
      { key: 'milk', label: t('pageMilk') },
      { key: 'money', label: t('pageMoney') },
      { key: 'table', label: t('pageTable') },
    ],
    animals: [
      { key: 'overview', label: t('pageOverview') },
      { key: 'perAnimal', label: t('perAnimalProfit') },
    ],
    milk: [
      { key: 'overview', label: t('pageOverview') },
      { key: 'animals', label: t('pageAnimals') },
    ],
    money: [
      { key: 'expenses', label: t('pageExpenses') },
      { key: 'income', label: t('pageIncome') },
      { key: 'top', label: t('topExpenses') },
    ],
  }

  const pages = TAB_PAGES[tab]
  // Clamp: switching range or the animal filter can shorten a tab's content
  // (e.g. no trend chart for a single month), which could otherwise leave the
  // page index pointing at a page that no longer exists.
  const safePage = Math.min(page, Math.max(0, pages.length - 1))
  const pageKey = pages[safePage]?.key

  return (
    <div className="screen reports-screen">
      <div className="section-title">
        <h2>{t('reports')}</h2>
      </div>

      {/* The date range and the animal picker share one row. The picker is a
          Metabase-style multi-select: any number of animals can be picked, and
          it narrows every tab except "By animal" (which is always the full farm
          comparison). */}
      <div className={`report-filters${tab === 'animals' ? ' is-single' : ''}`}>
        <DateRange value={span} onChange={setSpan} />
        {tab !== 'animals' && (
          <MultiSelect
            label={t('filterByAnimal')}
            allLabel={t('wholeFarm')}
            options={active.map((a) => ({
              value: a.id,
              label: animalLabel(a),
              hint: `#${a.tagNo || '—'} · ${t(typeLabelKey(a))}`,
              emoji: typeEmoji(a),
            }))}
            selected={animalFilter}
            onChange={(next) => {
              setAnimalFilter(next)
              setPage(0)
              setAnimalPage(0)
            }}
          />
        )}
      </div>

      {/* Tabs are chips rather than a segmented control: five labels in Hindi
          cannot share one row at 320px without shrinking past readable. */}
      <div className="chips report-tabs" role="tablist" aria-label={t('reports')}>
        {[
          ['profit', t('tabSummary')],
          ['trends', t('tabTrend')],
          ['animals', t('tabAnimals')],
          ['milk', t('tabMilk')],
          ['money', t('tabMoney')],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            className="chip"
            aria-selected={tab === key}
            aria-pressed={tab === key}
            onClick={() => changeTab(key)}
          >
            {label}
          </button>
        ))}
      </div>

      {/* A tab with more than one page gets its page control right here, and
          the arrows move between pages; with a single page neither is shown
          so the tab reads exactly as it did before. */}
      {pages.length > 1 && (
        <PagedTabs
          pages={pages}
          value={pageKey}
          onChange={(key) => setPage(Math.max(0, pages.findIndex((p) => p.key === key)))}
          label={t('tabPages', { tab: t('reports') })}
        />
      )}

      {/* ================================================================
          PROFIT — is this period making money, and where is the margin?
         ================================================================ */}
      {tab === 'profit' && (
        <>
          <section className={`profit-card report-profit${profit < 0 ? ' is-loss' : ''}`}>
            <div className="profit-top">
              <h3 className="profit-label">
                {profit >= 0 ? t('netProfit') : t('loss')}
                <span className="profit-scope"> · {scopeLabel}</span>
              </h3>
              {margin !== null && (
                <span className="profit-chip">
                  {t('marginLabel')} {margin}%
                </span>
              )}
            </div>
            <p className="profit-value">₹{formatMoney(Math.abs(profit))}</p>

            {compareText && (
              <p className="report-compare">
                {compareText === t('sameAsPrevious') ||
                compareText === t('noPreviousData')
                  ? compareText
                  : `${t('comparePrevious')}: ${compareText}`}
              </p>
            )}

            <hr className="profit-divider" />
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
            <div className="profit-milk-line">
              <MilkIcon size={15} />
              <span>{t('profitFromMilk')}</span>
              <strong>{signedMoney(milkProfit)}</strong>
            </div>
          </section>

          {!isFarmWide && (sharedShare > 0 || purchasesInRange > 0) && (
            <p className="muted report-note">
              {t('ownExpenses')}: ₹{formatMoney(ownExpenses)}
              {sharedShare > 0 ? ` · ${t('sharedShare')}: ₹${formatMoney(sharedShare)}` : ''}
              {purchasesInRange > 0
                ? ` · ${t('purchaseCost')}: ₹${formatMoney(purchasesInRange)}`
                : ''}
            </p>
          )}

          <Kpis
            items={[
              {
                label: t('milkPeriod'),
                value: `${round1(totalLitres)} ${t('litresShort')}`,
                sub: `${t('perDay')}: ${round1(perDayLitres)} ${t('litresShort')}`,
                tone: 'green',
              },
              {
                label: t('avgRate'),
                value: `₹${avgRate.toFixed(2)}`,
                sub: `${t('milkIncome')}: ₹${formatMoney(milkIncome)}`,
              },
              {
                label: t('costPerLitre'),
                value: costPerLitre === null ? '—' : `₹${costPerLitre.toFixed(2)}`,
                sub:
                  profitPerLitreMilk === null
                    ? undefined
                    : `${t('profitPerLitre')}: ₹${profitPerLitreMilk.toFixed(2)}`,
              },
              // Per-animal averages are farm-wide figures. On one animal the
              // total already is its own figure, so swap the tile for that
              // animal's own spend and its share of the shared costs.
              ...(isFarmWide
                ? [
                    {
                      label: t('profitPerAnimalAvg'),
                      value:
                        profitPerAnimal === null ? '—' : signedMoney(profitPerAnimal),
                      sub:
                        costPerAnimal === null
                          ? undefined
                          : `${t('costPerAnimalAvg')}: ₹${formatMoney(costPerAnimal)}`,
                      tone: profit >= 0 ? 'green' : 'red',
                    },
                  ]
                : [
                    {
                      label: t('ownExpenses'),
                      value: `₹${formatMoney(ownExpenses)}`,
                      sub:
                        sharedShare > 0
                          ? `${t('sharedShare')}: ₹${formatMoney(sharedShare)}`
                          : undefined,
                      tone: 'amber',
                    },
                  ]),
              {
                label: t('profitFromMilk'),
                value: signedMoney(milkProfit),
                sub: `${t('milkIncome')}: ₹${formatMoney(milkIncome)}`,
                tone: milkProfit >= 0 ? 'green' : 'red',
              },
              {
                label: t('averageDailyProfit'),
                value: signedMoney(perDayProfit),
                sub: `${t('daysCovered')}: ${days}`,
              },
              {
                label: t('peakDay'),
                value: peakDay ? `${round1(peakDay.litres)} ${t('litresShort')}` : '—',
                sub: peakDay ? formatDate(peakDay.date, lang) : undefined,
                tone: 'green',
              },
            ]}
          />

          {!isFarmWide && bulkLitres > 0 && (
            <div
              className="card"
              style={{ background: 'var(--amber-50)', borderColor: '#fde68a', marginTop: 10 }}
            >
              <p style={{ fontSize: '0.76rem', color: '#92400e', lineHeight: 1.4 }}>
                {t('bulkNotIncluded', { litres: bulkLitres })}
              </p>
            </div>
          )}
        </>
      )}

      {/* ================================================================
          TRENDS — month by month movement: milk, profit, and the best month
         ================================================================ */}
      {tab === 'trends' && (
        <>
          {pageKey === 'milk' && (
            <>
              <Section
                title={byYear ? t('milkByYear') : t('milkByMonth')}
                hint={`${round1(totalLitres)} ${t('litresShort')}`}
              >
                {/* A single bucket is a number, not a trend: pass no data
                    so the chart prints the "no records" line instead of one
                    lonely bar. */}
                <MilkChart
                  data={showTrend ? milkTrendData : []}
                  emptyText={t('noDataForPeriod')}
                  unit={t('litresShort')}
                  labelSeparator=" · "
                />
              </Section>
              <Kpis
                items={[
                  {
                    label: t('daysWithMilk'),
                    value: `${milkDays} / ${days}`,
                    sub: `${Math.round((milkDays / Math.max(days, 1)) * 100)}%`,
                  },
                  {
                    label: t('averageDailyMilk'),
                    value: `${round1(perDayLitres)} ${t('litresShort')}`,
                    tone: 'green',
                  },
                ]}
              />
            </>
          )}

          {pageKey === 'money' && (
            <>
              <Section title={byYear ? t('profitByYear') : t('profitByMonth')} fill>
            {monthsWithData.length === 0 ? (
              <Empty icon={ChartIcon} text={t('noDataForPeriod')} />
            ) : (
              <BarList
                tone="green"
                rows={monthsWithData.map((b) => ({
                  key: b.key,
                  label: b.label,
                  value: Math.abs(b.profit),
                  display: `${b.profit >= 0 ? '+' : '−'}₹${formatMoney(Math.abs(b.profit))}`,
                  tone: b.profit >= 0 ? 'green' : 'red',
                  share: undefined,
                }))}
                emptyText={t('noDataForPeriod')}
              />
            )}
              </Section>

              <Kpis
                items={[
                  // A single bucket has nothing to compare best/worst against.
                  ...(bestMonth
                    ? [
                        {
                          label: byYear ? t('bestYear') : t('bestMonth'),
                          value: bestMonth.label,
                          sub: signedMoney(bestMonth.profit),
                          tone: 'green',
                        },
                      ]
                    : []),
                  ...(lowestMonth
                    ? [
                        {
                          label: byYear ? t('lowestYear') : t('lowestMonth'),
                          value: lowestMonth.label,
                          sub: signedMoney(lowestMonth.profit),
                          tone: lowestMonth.profit < 0 ? 'red' : undefined,
                        },
                      ]
                    : []),
                ]}
              />
            </>
          )}

          {pageKey === 'table' && (
            <Section title={byYear ? t('moneyByYear') : t('moneyByMonth')} fill>
            <Table
              head={
                byYear
                  ? [t('yearCol'), t('incomeCol'), t('expenseCol'), t('profitCol')]
                  : [
                      t('monthCol'),
                      t('litresCol'),
                      t('avgRateCol'),
                      t('incomeCol'),
                      t('expenseCol'),
                      t('profitCol'),
                    ]
              }
              emptyText={t('noDataForPeriod')}
              rows={monthsWithData.map((b) => ({
                key: b.key,
                cells: [
                  b.label,
                  ...(byYear
                    ? []
                    : [
                        `${round1(b.litres)} ${t('litresShort')}`,
                        b.avgRate === null ? '—' : `₹${b.avgRate.toFixed(2)}`,
                      ]),
                  `₹${formatMoney(b.income)}`,
                  `₹${formatMoney(b.expense)}`,
                  <span key="p" className={b.profit >= 0 ? 'amt-pos' : 'amt-neg'}>
                    {b.profit >= 0 ? '+' : '−'}₹{formatMoney(Math.abs(b.profit))}
                  </span>,
                ],
              }))}
            />
            </Section>
          )}
        </>
      )}

      {/* ================================================================
          BY ANIMAL — who pays for themselves and who does not
         ================================================================ */}
      {tab === 'animals' && (
        <>
          {pageKey === 'overview' && (
            <>
              {bulkLitresAll > 0 && (
                <div
                  className="card report-note-card"
                  style={{ background: 'var(--amber-50)', borderColor: '#fde68a' }}
                >
                  <p style={{ fontSize: '0.76rem', color: '#92400e', lineHeight: 1.4 }}>
                    {t('bulkMilkNote', { litres: bulkLitresAll })}
                  </p>
                </div>
              )}

              <Kpis
                items={[
                  { label: t('countedAnimals'), value: active.length, sub: `${cows} · ${buffaloes}` },
                  { label: t('lactating'), value: lactating.length, tone: 'green' },
                  { label: t('pregnant'), value: pregnantCount },
                  {
                    label: t('avgYieldPerLactating'),
                    value: avgYield === null ? '—' : `${avgYield} ${t('litresShort')}`,
                    sub: `${t('daysCovered')}: ${days}`,
                  },
                ]}
              />

              <Section title={t('typeBreakdown')}>
                <BarList
                  tone="green"
                  emptyText={t('noData')}
                  rows={[
                    { key: 'cow', label: `🐄 ${t('cow')}`, value: cows, display: String(cows) },
                    {
                      key: 'buffalo',
                      label: `🐃 ${t('buffalo')}`,
                      value: buffaloes,
                      display: String(buffaloes),
                    },
                  ]}
                />
                {soldOrDied.length > 0 && (
                  <p className="muted report-foot">
                    {t('soldAnimals')}: {soldOrDied.filter((a) => a.status === 'sold').length} ·{' '}
                    {t('diedAnimals')}: {soldOrDied.filter((a) => a.status === 'died').length}
                  </p>
                )}
              </Section>
            </>
          )}

          {pageKey === 'perAnimal' && (
          <Section title={t('perAnimalProfit')} hint={t('sortedByProfit')} fill>
            {perAnimal.length === 0 ? (
              <Empty icon={ChartIcon} text={t('noReportsYet')} />
            ) : (
              <>
              <div className="list-card report-list">
                {visibleAnimals.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    className="row row-btn"
                    onClick={() => openAnimalProfit(a.id)}
                  >
                    <div className="row-main">
                      <div className="row-title">
                        <span className="row-label">
                          {a.name || `#${a.tagNo}`}
                          <span className="report-animal-type">
                            {t(typeLabelKey(a))}
                          </span>
                        </span>
                        {/* "No data" only when this animal has neither a
                            record of its own nor a shared-cost share. An
                            animal that only carries its share of shared costs
                            has a real cost and must not claim to have no data. */}
                        {!a.hasData && (
                          <span className="badge type">{t('noData')}</span>
                        )}
                      </div>
                      <div className="row-sub">
                        {a.litres > 0 ? `${round1(a.litres)} ${t('litresShort')} · ` : ''}
                        {t('costOfKeeping')}: ₹{formatMoney(a.cost)}
                        {a.ownPurchase > 0
                          ? ` · ${t('purchaseCost')}: ₹${formatMoney(a.ownPurchase)}`
                          : ''}
                      </div>
                    </div>
                    {a.hasIncome ? (
                      <span className={`row-amount ${a.profit >= 0 ? 'pos' : 'neg'}`}>
                        {signedMoney(a.profit)}
                      </span>
                    ) : a.cost > 0 ? (
                      <span className="row-amount neg">−₹{formatMoney(a.cost)}</span>
                    ) : (
                      <span className="row-amount muted">—</span>
                    )}
                  </button>
                ))}
              </div>
              <Pager
                page={animalPageSafe}
                pageCount={animalPageCount}
                onChange={setAnimalPage}
                label={t('perAnimalProfit')}
              />
              </>
            )}
            <p className="muted report-foot">{t('tapAnimalHint')}</p>
          </Section>
          )}
        </>
      )}

      {/* ================================================================
          MILK — volume, quality, session split, per-animal and buyer mix
         ================================================================ */}
      {tab === 'milk' && (
        <>
          {pageKey === 'overview' && (
            <>
          <div className="stat-grid">
            <div className="stat green">
              <div className="stat-label">
                <SunIcon size={15} /> {t('morning')}
              </div>
              <div className="stat-value">
                {round1(morningLitres)} <small>{t('litresShort')}</small>
              </div>
              <div className="kpi-sub">{pct(morningLitres, totalLitres) ?? 0}%</div>
            </div>
            <div className="stat green">
              <div className="stat-label">
                <MoonIcon size={15} /> {t('evening')}
              </div>
              <div className="stat-value">
                {round1(eveningLitres)} <small>{t('litresShort')}</small>
              </div>
              <div className="kpi-sub">{pct(eveningLitres, totalLitres) ?? 0}%</div>
            </div>
          </div>

          <Kpis
            items={[
              {
                label: t('milkPeriod'),
                value: `${round1(totalLitres)} ${t('litresShort')}`,
                tone: 'green',
              },
              { label: t('avgRate'), value: `₹${avgRate.toFixed(2)}` },
              { label: t('milkIncome'), value: `₹${formatMoney(milkIncome)}` },
              {
                label: t('averageDailyMilk'),
                value: `${round1(perDayLitres)} ${t('litresShort')}`,
              },
              ...(avgFat !== null
                ? [{ label: t('averageFat'), value: avgFat.toFixed(1) }]
                : []),
              ...(avgSnf !== null
                ? [{ label: t('averageSnf'), value: avgSnf.toFixed(1) }]
                : []),
            ]}
          />

          {bulkLitresAll > 0 && (
            <div className="amount-strip total-strip" style={{ marginTop: 8, marginBottom: 0 }}>
              <span>{t('bulkTank')}</span>
              <strong className="num">
                {round1(bulkLitresAll)} {t('litresShort')}
              </strong>
            </div>
          )}
            </>
          )}

          {pageKey === 'animals' && (
            <>
          <Section title={t('milkByAnimal')} fill hint={animalLitres > 0 && bulkLitresAll > 0 ? `${round1(animalLitres)} ${t('litresShort')}` : undefined}>
            {milkByAnimal.length === 0 ? (
              <Empty icon={MilkIcon} text={t('noAnimalsWithMilk')} />
            ) : (
              <BarList tone="green" rows={milkByAnimal} emptyText={t('noAnimalsWithMilk')} />
            )}
            {bulkLitresAll > 0 && (
              <p className="muted report-foot">
                {t('bulkTank')}: {round1(bulkLitresAll)} {t('litresShort')} —{' '}
                {t('bulkMilkNote', { litres: round1(bulkLitresAll) })}
              </p>
            )}
          </Section>

          <Section title={t('topBuyers')}>
            {buyers.length === 0 ? (
              <Empty icon={MilkIcon} text={t('noBuyer')} />
            ) : (
              <>
                <BarList tone="green" rows={buyers} emptyText={t('noBuyer')} />
                {unnamedBuyerIncome > 0 && (
                  <p className="muted report-foot">
                    {t('noBuyer')}: ₹{formatMoney(unnamedBuyerIncome)}
                  </p>
                )}
              </>
            )}
          </Section>
            </>
          )}
        </>
      )}

      {/* ================================================================
          MONEY — where money came from and where it went
         ================================================================ */}
      {tab === 'money' && (
        <>
          {pageKey === 'expenses' && (
            <>
          <div className="stat-grid">
            <div className="stat blue">
              <div className="stat-label">
                <IncomeIcon size={15} /> {t('totalIncome')}
              </div>
              <div className="stat-value">₹{formatMoney(totalIncome)}</div>
            </div>
            <div className="stat amber">
              <div className="stat-label">
                <ExpenseIcon size={15} /> {t('totalExpense')}
              </div>
              <div className="stat-value">₹{formatMoney(totalExpense)}</div>
            </div>
          </div>

          <Section title={t('expensesByCategory')} fill hint={`₹${formatMoney(expenseCatsTotal)}`}>
            {byCategory.length === 0 ? (
              <Empty icon={ExpenseIcon} text={t('noDataForPeriod')} />
            ) : (
              <BarList tone="amber" rows={byCategory} emptyText={t('noDataForPeriod')} />
            )}
          </Section>

          {isFarmWide && (
            <Section title={t('expenseSplit')}>
              {expenseSplit.length === 0 ? (
                <p className="muted">{t('noDataForPeriod')}</p>
              ) : (
                <BarList tone="amber" rows={expenseSplit} emptyText={t('noDataForPeriod')} />
              )}
            </Section>
          )}
            </>
          )}

          {pageKey === 'income' && (
          <Section title={t('incomeBySource')} fill hint={`₹${formatMoney(totalIncome)}`}>
            {incomeSplit.length === 0 ? (
              <p className="muted">{t('noDataForPeriod')}</p>
            ) : (
              <BarList tone="green" rows={incomeSplit} emptyText={t('noDataForPeriod')} />
            )}
          </Section>
          )}

          {pageKey === 'top' && (
          <Section title={t('topExpenses')} fill>
            {topExpenses.length === 0 ? (
              <Empty icon={ExpenseIcon} text={t('noDataForPeriod')} />
            ) : (
              <div className="report-table-wrap">
                <table className="report-table">
                  <tbody>
                    {topExpenses.map((r) => (
                      <tr key={r.key}>
                        <td className="is-label">
                          {r.label}
                          <div className="report-table-sub">
                            {formatDate(r.date, lang)}
                            {r.note ? ` · ${r.note}` : ''}
                          </div>
                        </td>
                        <td className="num">₹{formatMoney(r.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Section>
          )}
        </>
      )}

      {/* Bottom row: the page arrows (when this tab has pages) and, if one
          animal is selected, the way back to the whole farm. They share one
          row so neither adds a line of its own. */}
      {(pages.length > 1 || !isFarmWide) && (
        <div className="report-foot-row">
          {pages.length > 1 && (
            <Pager
              page={safePage}
              pageCount={pages.length}
              onChange={setPage}
              label={t('tabPages', { tab: t('reports') })}
            />
          )}
          {!isFarmWide && (
            <button
              type="button"
              className="btn"
              onClick={() => setAnimalFilter([])}
            >
              {t('backToWholeFarm')}
            </button>
          )}
        </div>
      )}
    </div>
  )
}
