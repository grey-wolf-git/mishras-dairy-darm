import { useMemo, useState } from 'react'
import { useApp } from '../context/AppContext'
import {
  useMilkInRange,
  useExpensesInRange,
  useIncomeInRange,
  useCollection,
} from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INACTIVE_STATUSES } from '../constants'
import { boundsFor, formatMoney } from '../db'
import { Empty } from '../components/UI'

const sum = (rows, f = 'amount') => rows.reduce((a, r) => a + (Number(r[f]) || 0), 0)

/**
 * Reports with three independent filters:
 *
 *   period  - this month / last month / this year / last year
 *   animal  - whole farm, or one animal
 *   profit  - total
 *
 * Filtering by an animal answers "is this buffalo actually earning?".
 * Filtering by year answers "how did the whole year go?".
 */
export default function Reports() {
  const { t, lang } = useApp()

  const [kind, setKind] = useState('month') // month | year
  const [offset, setOffset] = useState(0)
  const [animalFilter, setAnimalFilter] = useState('all') // 'all' | animalId

  const bounds = useMemo(() => boundsFor({ kind, offset }), [kind, offset])
  const [first] = bounds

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

  const milkIncome = sum(milk)
  const totalIncome = milkIncome + sum(otherIncome)
  const ownExpenses = sum(expenses)
  const sharedShare = selectedAnimal ? sharedPerAnimal : 0
  const totalExpense = ownExpenses + sharedShare
  const profit = totalIncome - totalExpense

  const totalLitres = sum(milk, 'litres')
  const avgRate = totalLitres > 0 ? (milkIncome / totalLitres).toFixed(2) : '0'

  const bulkLitres = selectedAnimal
    ? sum(milkAll.filter((m) => !m.animalId), 'litres')
    : 0

  // ---- expense breakdown ----
  const byCategory = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    total: sum(expenses.filter((e) => e.category === c.value)),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)
  const maxCat = byCategory[0]?.total ?? 1

  // ---- per-animal comparison (farm-wide view only) ----
  const perAnimal = active
    .map((a) => {
      const ownMilk = milkAll.filter((m) => m.animalId === a.id)
      const ownIncome = sum(ownMilk)
      const ownCost =
        sum(expensesAll.filter((e) => e.animalId === a.id)) + sharedPerAnimal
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

  // ---- period label ----
  const periodLabel =
    kind === 'year'
      ? String(new Date(first).getFullYear())
      : new Date(first).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
          month: 'long',
          year: 'numeric',
        })

  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('reports')}</h2>
      </div>

      {/* ---- period: month or year ---- */}
      <div className="segmented" role="group" style={{ marginBottom: 8 }}>
        <button type="button" aria-pressed={kind === 'month'} onClick={() => { setKind('month'); setOffset(0) }}>
          {t('byMonth')}
        </button>
        <button type="button" aria-pressed={kind === 'year'} onClick={() => { setKind('year'); setOffset(0) }}>
          {t('byYear')}
        </button>
      </div>

      <div className="segmented" role="group" style={{ marginBottom: 12 }}>
        <button type="button" aria-pressed={offset === 0} onClick={() => setOffset(0)}>
          {kind === 'year' ? t('thisYear') : t('thisMonth')}
        </button>
        <button type="button" aria-pressed={offset === -1} onClick={() => setOffset(-1)}>
          {kind === 'year' ? t('lastYear') : t('lastMonth')}
        </button>
      </div>

      <p className="muted center" style={{ marginBottom: 12 }}>
        {periodLabel}
      </p>

      {/* ---- animal filter ---- */}
      <div className="field">
        <label>{t('filterByAnimal')}</label>
        <select value={animalFilter} onChange={(e) => setAnimalFilter(e.target.value)}>
          <option value="all">{t('wholeFarm')}</option>
          {animals.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
            </option>
          ))}
        </select>
      </div>

      {/* ---- headline numbers ---- */}
      <div className="stat-grid">
        <div className="stat green">
          <div className="stat-label">🥛 {t('milkPeriod')}</div>
          <div className="stat-value">
            {totalLitres} <small>{t('litresShort')}</small>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">⚖️ {t('avgRate')}</div>
          <div className="stat-value">
            ₹{avgRate} <small>/{t('litresShort')}</small>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 12 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
          <span className="muted">{t('income')}</span>
          <strong className="num" style={{ color: 'var(--green-700)' }}>
            ₹{formatMoney(totalIncome)}
          </strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
          <span className="muted">
            {t('expense')}
            {selectedAnimal && sharedShare > 0 ? ` + ${t('sharedShare')}` : ''}
          </span>
          <strong className="num" style={{ color: 'var(--red-600)' }}>
            −₹{formatMoney(totalExpense)}
          </strong>
        </div>

        {selectedAnimal && sharedShare > 0 && (
          <p className="muted" style={{ fontSize: '0.76rem', marginTop: 2 }}>
            {t('ownExpenses')}: ₹{formatMoney(ownExpenses)} · {t('sharedShare')}: ₹{formatMoney(sharedShare)}
          </p>
        )}

        <div className="divider" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>{profit >= 0 ? t('profit') : t('loss')}</strong>
          <strong
            className="num"
            style={{ fontSize: '1.3rem', color: profit >= 0 ? 'var(--green-700)' : 'var(--red-600)' }}
          >
            ₹{formatMoney(Math.abs(profit))}
          </strong>
        </div>
      </div>

      {/* The honest caveat when looking at one animal: bulk milk can't be
          attributed to it, so its income may look lower than reality. */}
      {selectedAnimal && bulkLitres > 0 && (
        <div className="card" style={{ background: 'var(--amber-50)', borderColor: '#fde68a', marginTop: 12 }}>
          <p style={{ fontSize: '0.8rem', color: '#92400e', lineHeight: 1.45 }}>
            {t('bulkNotIncluded', { litres: bulkLitres })}
          </p>
        </div>
      )}

      {/* ---- expense breakdown ---- */}
      {byCategory.length > 0 && (
        <>
          <div className="section-title">
            <h2>{t('expensesByCategory')}</h2>
          </div>
          <div className="card">
            {byCategory.map((c) => (
              <div key={c.value} style={{ marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span>{t(c.labelKey)}</span>
                  <strong className="num">₹{formatMoney(c.total)}</strong>
                </div>
                <div className="bar-track">
                  <div
                    className="bar-fill"
                    style={{
                      width: `${Math.max(4, (c.total / maxCat) * 100)}%`,
                      background: 'var(--amber-600)',
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* ---- per-animal comparison, farm-wide only ---- */}
      {isFarmWide && (
        <>
          <div className="section-title">
            <h2>{t('perAnimalProfit')}</h2>
          </div>

          {bulkLitresAll > 0 && (
            <div className="card" style={{ background: 'var(--amber-50)', borderColor: '#fde68a', marginBottom: 12 }}>
              <p style={{ fontSize: '0.8rem', color: '#92400e', lineHeight: 1.45 }}>
                {t('bulkMilkNote', { litres: bulkLitresAll })}
              </p>
            </div>
          )}

          {perAnimal.length === 0 ? (
            <Empty emoji="📊" text={t('noReportsYet')} />
          ) : (
            <div className="list-card">
              {perAnimal.map((a) => (
                <button
                  key={a.id}
                  type="button"
                  className="row row-btn"
                  onClick={() => setAnimalFilter(a.id)}
                >
                  <div className="row-main">
                    <div className="row-title">
                      <span className="row-label">{a.name || `#${a.tagNo}`}</span>
                      {!a.hasData && <span className="badge type">{t('noData')}</span>}
                    </div>
                    <div className="row-sub">
                      {a.litres > 0 ? `${a.litres} ${t('litresShort')} · ` : ''}
                      {t('costOfKeeping')}: ₹{formatMoney(a.cost)}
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

          <p className="muted" style={{ marginTop: 12, fontSize: '0.76rem', textAlign: 'center' }}>
            {t('tapAnimalHint')}
          </p>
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
