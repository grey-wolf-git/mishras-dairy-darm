import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  useMilkInRange,
  useExpensesInRange,
  useIncomeInRange,
  useCollection,
} from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INACTIVE_STATUSES } from '../constants'
import { formatMoney } from '../db'
import { Empty } from '../components/UI'
import {
  ChartIcon,
  ExpenseIcon,
  MilkIcon,
  MoonIcon,
  ScaleIcon,
  SunIcon,
} from '../components/icons'
import DateRange from '../components/DateRange'

const sum = (rows, f = 'amount') => rows.reduce((a, r) => a + (Number(r[f]) || 0), 0)

/**
 * Reports with three independent filters:
 *
 *   period  - any range: presets, a month, a year, or custom from/to
 *   animal  - whole farm, or one animal
 *   profit  - total
 *
 * Filtering by an animal answers "is this buffalo actually earning?".
 * Filtering by year answers "how did the whole year go?".
 */
export default function Reports() {
  const { t } = useApp()

  // Defaults to This year. One date range drives the whole report - the same control as the Money
  // page, so presets, months, years and custom ranges all work here too.
  const [span, setSpan] = useState(() => {
    const n = new Date()
    const pad = (v) => String(v).padStart(2, '0')
    const first = `${n.getFullYear()}-01-01`
    const today = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`
    return { key: 'thisYear', from: first, to: today }
  })
  const [animalFilter, setAnimalFilter] = useState('all') // 'all' | animalId
  // Four tabs cover every analytical view; each fits one screen.
  const [tab, setTab] = useState('summary') // summary | animals | milk | expenses

  const bounds = useMemo(() => [span.from, span.to], [span])

  const { rows: milkAll } = useMilkInRange(bounds)
  const { rows: expensesAll } = useExpensesInRange(bounds)
  const { rows: incomesAll } = useIncomeInRange(bounds)
  const { rows: animals } = useCollection('animals')

  const active = animals.filter((a) => !INACTIVE_STATUSES.includes(a.status))
  const selectedAnimal = animalFilter === 'all' ? null : animals.find((a) => a.id === animalFilter)
  const isFarmWide = !selectedAnimal

  // ---- filter the raw rows down to what this view is about ----
  //
  // When looking at one animal, its income is the milk tagged to it, and its
  // cost is its own expenses plus a fair share of the shared ones. Bulk-tank
  // milk (animalId = null) cannot belong to an animal, so it is excluded and
  // called out below.
  const sharedTotalAll = sum(expensesAll.filter((e) => e.scope === 'shared' || !e.scope))
  const activeCount = active.length || 1
  const sharedPerAnimal = sharedTotalAll / activeCount

  const milk = selectedAnimal
    ? milkAll.filter((m) => m.animalId === selectedAnimal.id)
    : milkAll

  const expenses = selectedAnimal
    ? expensesAll.filter((e) => e.animalId === selectedAnimal.id)
    : expensesAll

  // Other income (animal sales etc.) belongs to the farm, not to one animal's
  // milk production, so it is only included in the farm-wide view.
  const otherIncome = isFarmWide ? incomesAll : []

  // Animals bought inside this range. In the farm-wide view every purchase
  // counts; for one animal only its own price does.
  const purchasedInRange = animals.filter(
    (a) =>
      Number(a.purchasePrice) > 0 &&
      a.purchaseDate &&
      a.purchaseDate >= bounds[0] &&
      a.purchaseDate <= bounds[1] &&
      (selectedAnimal ? a.id === selectedAnimal.id : true),
  )
  const purchasesInRange = purchasedInRange.reduce(
    (t, a) => t + (Number(a.purchasePrice) || 0),
    0,
  )

  const milkIncome = sum(milk)
  const totalIncome = milkIncome + sum(otherIncome)
  const ownExpenses = sum(expenses)
  const sharedShare = selectedAnimal ? sharedPerAnimal : 0
  // Buying the animal is part of what it cost to keep, so an animal's own
  // profit has to account for its purchase price.
  // Farm-wide: every purchase in the range. One animal: just its own price.
  const purchaseCost = purchasesInRange
  const totalExpense = ownExpenses + sharedShare + purchaseCost
  const profit = totalIncome - totalExpense

  const totalLitres = sum(milk, 'litres')
  const avgRate = totalLitres > 0 ? (milkIncome / totalLitres).toFixed(2) : '0'

  const bulkLitres = selectedAnimal
    ? sum(milkAll.filter((m) => !m.animalId), 'litres')
    : 0

  // ---- expense breakdown ----
  // Animal purchases bought inside this range form their own category, so the
  // breakdown accounts for every rupee the expense total includes.
  const byCategory = [
    ...EXPENSE_CATEGORIES.map((c) => ({
      ...c,
      total: sum(expenses.filter((e) => e.category === c.value)),
    })),
    { value: '__purchase', labelKey: 'purchaseCost', total: purchasesInRange },
  ]
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)

  // ---- per-animal comparison (farm-wide view only) ----
  const perAnimal = active
    .map((a) => {
      const ownMilk = milkAll.filter((m) => m.animalId === a.id)
      const ownIncome = sum(ownMilk)
      const ownCost =
        sum(expensesAll.filter((e) => e.animalId === a.id)) +
        sharedPerAnimal +
        (Number(a.purchasePrice) || 0)
      return {
        ...a,
        litres: sum(ownMilk, 'litres'),
        income: ownIncome,
        cost: ownCost,
        profit: ownIncome - ownCost,
        hasIncome: ownMilk.length > 0,
        hasData: ownMilk.length > 0 || sum(expensesAll.filter((e) => e.animalId === a.id)) > 0,
      }
    })
    .sort((a, b) => b.profit - a.profit)

  const bulkLitresAll = sum(milkAll.filter((m) => !m.animalId), 'litres')

  // ---- session split: two numbers, no chart ----
  const morningLitres = sum(milkAll.filter((m) => m.session === 'morning'), 'litres')
  const eveningLitres = sum(milkAll.filter((m) => m.session === 'evening'), 'litres')

  // ---- period label ----
  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('reports')}</h2>
      </div>

      <DateRange value={span} onChange={setSpan} />

      {/* The animal picker only matters on the summary tab, where it narrows
          the figures to one animal. "By animal" is its own tab. */}
      {tab === 'summary' && (
        <div className="field">
          <label>{t('filterByAnimal')}</label>
          <select value={animalFilter} onChange={(e) => setAnimalFilter(e.target.value)}>
            <option value="all">{t('wholeFarm')}</option>
            {active.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
              </option>
            ))}
          </select>
        </div>
      )}

      {/* ---- tabs: each view fits one screen ---- */}
      <div className="segmented" role="group" style={{ marginBottom: 12 }}>
        <button type="button" aria-pressed={tab === 'summary'} onClick={() => setTab('summary')}>
          {t('tabSummary')}
        </button>
        <button type="button" aria-pressed={tab === 'animals'} onClick={() => setTab('animals')}>
          {t('tabAnimals')}
        </button>
        <button type="button" aria-pressed={tab === 'milk'} onClick={() => setTab('milk')}>
          {t('tabMilk')}
        </button>
        <button type="button" aria-pressed={tab === 'expenses'} onClick={() => setTab('expenses')}>
          {t('tabExpenses')}
        </button>
      </div>

      {/* ===== SUMMARY ===== */}
      {tab === 'summary' && (
        <>
          <div className="stat-grid">
            <div className="stat green">
              <div className="stat-label">
                <MilkIcon size={15} /> {t('milkPeriod')}
              </div>
              <div className="stat-value">
                {totalLitres} <small>{t('litresShort')}</small>
              </div>
            </div>
            <div className="stat">
              <div className="stat-label">
                <ScaleIcon size={15} /> {t('avgRate')}
              </div>
              <div className="stat-value">
                ₹{avgRate} <small>/{t('litresShort')}</small>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('income')}</span>
              <strong className="num" style={{ color: 'var(--green-700)' }}>
                ₹{formatMoney(totalIncome)}
              </strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('expense')}</span>
              <strong className="num" style={{ color: 'var(--red-600)' }}>
                −₹{formatMoney(totalExpense)}
              </strong>
            </div>

            {selectedAnimal && (sharedShare > 0 || purchaseCost > 0) && (
              <p className="muted" style={{ fontSize: '0.74rem', marginTop: 2, lineHeight: 1.4 }}>
                {t('ownExpenses')}: ₹{formatMoney(ownExpenses)}
                {sharedShare > 0 ? ` · ${t('sharedShare')}: ₹${formatMoney(sharedShare)}` : ''}
                {purchaseCost > 0 ? ` · ${t('purchaseCost')}: ₹${formatMoney(purchaseCost)}` : ''}
              </p>
            )}

            <div className="divider" style={{ margin: '10px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>{profit >= 0 ? t('profit') : t('loss')}</strong>
              <strong
                className="num"
                style={{ fontSize: '1.35rem', color: profit >= 0 ? 'var(--green-700)' : 'var(--red-600)' }}
              >
                ₹{formatMoney(Math.abs(profit))}
              </strong>
            </div>
          </div>

          {selectedAnimal && bulkLitres > 0 && (
            <div className="card" style={{ background: 'var(--amber-50)', borderColor: '#fde68a', marginTop: 10 }}>
              <p style={{ fontSize: '0.76rem', color: '#92400e', lineHeight: 1.4 }}>
                {t('bulkNotIncluded', { litres: bulkLitres })}
              </p>
            </div>
          )}
        </>
      )}

      {/* ===== BY ANIMAL ===== */}
      {tab === 'animals' && (
        <>
          {bulkLitresAll > 0 && (
            <div className="card" style={{ background: 'var(--amber-50)', borderColor: '#fde68a', marginBottom: 10 }}>
              <p style={{ fontSize: '0.76rem', color: '#92400e', lineHeight: 1.4 }}>
                {t('bulkMilkNote', { litres: bulkLitresAll })}
              </p>
            </div>
          )}

          {perAnimal.length === 0 ? (
            <Empty icon={ChartIcon} text={t('noReportsYet')} />
          ) : (
            <div className="list-card">
              {perAnimal.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="row row-btn"
                  onClick={() => {
                    setAnimalFilter(a.id)
                    setTab('summary')
                  }}
                >
                  <div className="row-main">
                    <div className="row-title">
                      <span className="row-label">{a.name || `#${a.tagNo}`}</span>
                      {!a.hasData && <span className="badge type">{t('noData')}</span>}
                    </div>
                    <div className="row-sub">
                      {a.litres > 0 ? `${a.litres} ${t('litresShort')} · ` : ''}
                      {t('costOfKeeping')}: ₹{formatMoney(a.cost)}
                      {a.purchasePrice ? ` · ${t('purchaseCost')}: ₹${formatMoney(a.purchasePrice)}` : ''}
                    </div>
                  </div>
                  {a.hasIncome ? (
                    <span className={`row-amount ${a.profit >= 0 ? 'pos' : 'neg'}`}>
                      {a.profit >= 0 ? '+' : '−'}₹{formatMoney(Math.abs(a.profit))}
                    </span>
                  ) : (
                    <span className="row-amount neg">−₹{formatMoney(a.cost)}</span>
                  )}
                </button>
              ))}
            </div>
          )}

          <p className="muted" style={{ marginTop: 10, fontSize: '0.74rem', textAlign: 'center' }}>
            {t('tapAnimalHint')}
          </p>
        </>
      )}

      {/* ===== MILK ===== */}
      {tab === 'milk' && (
        <>
          <div className="stat-grid">
            <div className="stat green">
              <div className="stat-label">
                <SunIcon size={15} /> {t('morning')}
              </div>
              <div className="stat-value">
                {morningLitres} <small>{t('litresShort')}</small>
              </div>
            </div>
            <div className="stat green">
              <div className="stat-label">
                <MoonIcon size={15} /> {t('evening')}
              </div>
              <div className="stat-value">
                {eveningLitres} <small>{t('litresShort')}</small>
              </div>
            </div>
          </div>

          <div className="card" style={{ marginTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('milkPeriod')}</span>
              <strong className="num">{totalLitres} {t('litresShort')}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('avgRate')}</span>
              <strong className="num">₹{avgRate}/{t('litresShort')}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('milkIncome')}</span>
              <strong className="num" style={{ color: 'var(--green-700)' }}>
                ₹{formatMoney(milkIncome)}
              </strong>
            </div>
            {bulkLitresAll > 0 && (
              <>
                <div className="divider" style={{ margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                  <span className="muted">{t('bulkTank')}</span>
                  <strong className="num">{bulkLitresAll} {t('litresShort')}</strong>
                </div>
              </>
            )}
          </div>

          <div className="card" style={{ marginTop: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('countedAnimals')}</span>
              <strong className="num">{active.length}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('lactating')}</span>
              <strong className="num">{active.filter((a) => a.lactating).length}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
              <span className="muted">{t('pregnant')}</span>
              <strong className="num">{active.filter((a) => a.pregnant).length}</strong>
            </div>
          </div>
        </>
      )}

      {/* ===== EXPENSES ===== */}
      {tab === 'expenses' && (
        <>
          {byCategory.length === 0 ? (
            <Empty icon={ExpenseIcon} text={t('noExpensesYet')} />
          ) : (
            <div className="card">
              {byCategory.map((c) => (
                <div
                  key={c.value}
                  style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}
                >
                  <span className="muted">{t(c.labelKey)}</span>
                  <strong className="num">₹{formatMoney(c.total)}</strong>
                </div>
              ))}
              <div className="divider" />
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span className="muted">{t('total')}</span>
                <strong className="num">
                  ₹{formatMoney(sum(expenses) + purchasesInRange)}
                </strong>
              </div>
            </div>
          )}
        </>
      )}

      {selectedAnimal && (
        <button
          type="button"
          className="btn"
          style={{ width: '100%', marginTop: 16 }}
          onClick={() => setAnimalFilter('all')}
        >
          {t('backToWholeFarm')}
        </button>
      )}
    </div>
  )
}
