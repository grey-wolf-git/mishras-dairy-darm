import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useExpensesInRange, useIncomeInRange, useMilkInRange, useCollection } from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INCOME_SOURCES, labelFor } from '../constants'
import { boundsFor, todayISO, formatDate, formatMoney, repo } from '../db'
import { Empty, Spinner, useToast } from '../components/UI'

const sum = (rows) => rows.reduce((a, r) => a + (Number(r.amount) || 0), 0)

export default function Money() {
  const { t, lang } = useApp()
  const { toastNode } = useToast()

  // Period filter. A month-only view meant the page showed zero on the 1st of
  // every month even though the farm had plenty of records.
  const [range, setRange] = useState('month') // month | year | day
  const [offset, setOffset] = useState(0)
  const [day, setDay] = useState(todayISO())

  const bounds = useMemo(() => {
    if (range === 'day') return [day, day]
    return boundsFor({ kind: range, offset })
  }, [range, offset, day])

  // Default to expenses, but if we arrived from "Add income" or an income
  // link, show that tab - otherwise a just-saved income looks like it vanished.
  const loc = useLocation()
  const [tab, setTab] = useState(
    new URLSearchParams(loc.search).get('tab') === 'income' ? 'income' : 'expense',
  )

  const { rows: expenses, loading: l1 } = useExpensesInRange(bounds)
  const { rows: incomes, loading: l2 } = useIncomeInRange(bounds)
  // Milk money is earned from milk records, not written to `income`. It must be
  // counted here or this page disagrees with Home and Reports.
  const { rows: milk, loading: l3 } = useMilkInRange(bounds)
  const { rows: animals } = useCollection('animals')

  // Deleting a wrong entry has to be possible; a typo otherwise inflates the
  // month's totals forever.
  const remove = async (collection, row) => {
    const isExpense = collection === 'expenses'
    const amount = `₹${formatMoney(row.amount)}`
    const what = isExpense
      ? t('confirmDeleteExpense', { amount })
      : t('confirmDeleteIncome', { amount })
    // The button below says exactly which entry it removes; this confirms it.
    if (!window.confirm(what)) return
    await repo.remove(collection, row.id)
  }

  const milkIncome = sum(milk)
  // On the income tab, show milk sales too - otherwise the tab lists nothing
  // while the total above it says money came in.
  const milkRows = milk.map((m) => ({ ...m, __milk: true }))
  const rows = tab === 'expense' ? expenses : [...milkRows, ...incomes]
  const totalExpense = sum(expenses)
  // Same definition as Home and Reports: milk sales + other income.
  const totalIncome = milkIncome + sum(incomes)

  // Human label for whatever period is selected.
  const periodLabel =
    range === 'day'
      ? formatDate(day, lang)
      : range === 'year'
        ? String(new Date(bounds[0]).getFullYear())
        : new Date(bounds[0]).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
            month: 'long',
            year: 'numeric',
          })

  const animalName = (id) => {
    const a = animals.find((x) => x.id === id)
    return a ? a.name || `#${a.tagNo}` : ''
  }

  return (
    <div className="screen">
      {toastNode}
      <div className="section-title">
        <h2>{t('money')}</h2>
      </div>

      {/* ---- period filter ---- */}
      <div className="segmented" role="group" style={{ marginBottom: 8 }}>
        {/* Switching period type resets to "this", otherwise the old offset
            carries over and "By year" can silently mean last year. */}
        <button
          type="button"
          aria-pressed={range === 'day'}
          onClick={() => { setRange('day'); setOffset(0) }}
        >
          {t('byDay')}
        </button>
        <button
          type="button"
          aria-pressed={range === 'month'}
          onClick={() => { setRange('month'); setOffset(0) }}
        >
          {t('byMonth')}
        </button>
        <button
          type="button"
          aria-pressed={range === 'year'}
          onClick={() => { setRange('year'); setOffset(0) }}
        >
          {t('byYear')}
        </button>
      </div>

      {range === 'day' ? (
        <div className="field">
          <label>{t('date')}</label>
          <input type="date" value={day} max={todayISO()} onChange={(e) => setDay(e.target.value)} />
        </div>
      ) : (
        <div className="segmented" role="group" style={{ marginBottom: 12 }}>
          <button type="button" aria-pressed={offset === 0} onClick={() => setOffset(0)}>
            {range === 'year' ? t('thisYear') : t('thisMonth')}
          </button>
          <button type="button" aria-pressed={offset === -1} onClick={() => setOffset(-1)}>
            {range === 'year' ? t('lastYear') : t('lastMonth')}
          </button>
        </div>
      )}

      <p className="muted center" style={{ marginBottom: 12 }}>
        {periodLabel}
      </p>

      <div className="stat-grid">
        <div className="stat amber">
          <div className="stat-label">↓ {t('expense')}</div>
          <div className="stat-value">₹{formatMoney(totalExpense)}</div>
        </div>
        <div className="stat blue">
          <div className="stat-label">↑ {t('income')}</div>
          <div className="stat-value">₹{formatMoney(totalIncome)}</div>
        </div>
      </div>

      <div className="quick-actions" style={{ gridTemplateColumns: '1fr 1fr' }}>
        <Link to="/money/expense/new" className="action-btn expense" style={{ minHeight: 52 }}>
          <span className="emoji" aria-hidden="true">💸</span>
          {t('addExpense')}
        </Link>
        <Link to="/money/income/new" className="action-btn income" style={{ minHeight: 52 }}>
          <span className="emoji" aria-hidden="true">💰</span>
          {t('addIncome')}
        </Link>
      </div>

      <div className="chips" style={{ marginTop: 16 }} role="group">
        <button type="button" className="chip" aria-pressed={tab === 'expense'} onClick={() => setTab('expense')}>
          {t('expense')} ({expenses.length})
        </button>
        <button type="button" className="chip" aria-pressed={tab === 'income'} onClick={() => setTab('income')}>
          {t('income')} ({incomes.length + milk.length})
        </button>
      </div>

      {(tab === 'expense' ? l1 : l2 || l3) ? (
        <Spinner />
      ) : rows.length === 0 ? (
        <Empty
          emoji={tab === 'expense' ? '💸' : '💰'}
          text={tab === 'expense' ? t('noExpensesYet') : t('noIncomeYet')}
        />
      ) : (
        <div className="list-card">
          {rows.map((r) => (
            <div key={r.id} className="row">
              <div className="row-main">
                <div className="row-title">
                  {tab === 'expense'
                    ? labelFor(EXPENSE_CATEGORIES, r.category, t)
                    : r.__milk
                      ? t('srcMilk')
                      : labelFor(INCOME_SOURCES, r.source, t)}
                  {r.__milk && <span className="badge type">{t('fromMilkRecords')}</span>}
                  {tab === 'expense' && r.scope === 'animal' && r.animalId && (
                    <span className="badge type">{animalName(r.animalId)}</span>
                  )}
                  {tab === 'expense' && r.scope === 'shared' && (
                    <span className="badge type">{t('scopeShared')}</span>
                  )}
                </div>
                <div className="row-sub">
                  {formatDate(r.date, lang)}
                  {r.__milk
                    ? ` · ${r.litres} ${t('litresShort')}${r.soldTo ? ` · ${r.soldTo}` : ''}`
                    : r.note
                      ? ` · ${r.note}`
                      : ''}
                </div>
              </div>
              <span className={`row-amount ${tab === 'expense' ? 'neg' : 'pos'}`}>
                {tab === 'expense' ? '−' : '+'}₹{formatMoney(r.amount)}
              </span>
              {/* Milk rows are edited on the Milk screen, not here. */}
              {r.__milk ? (
                <Link to="/milk/records" className="row-icon" title={t('editMilk')} aria-label={t('editMilk')}>
                  ✎
                </Link>
              ) : (
                <button
                  type="button"
                  className="row-delete"
                  aria-label={`${t('delete')} ₹${formatMoney(r.amount)}`}
                  title={`${t('delete')} ₹${formatMoney(r.amount)}`}
                  onClick={() => remove(tab === 'expense' ? 'expenses' : 'income', r)}
                >
                  ✕
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
