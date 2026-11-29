import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useExpensesForMonth, useIncomeForMonth, useCollection } from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INCOME_SOURCES, labelFor } from '../constants'
import { currentMonthBounds, formatDate, formatMoney, repo } from '../db'
import { Empty, Spinner, useToast } from '../components/UI'

const sum = (rows) => rows.reduce((a, r) => a + (Number(r.amount) || 0), 0)

export default function Money() {
  const { t, lang } = useApp()
  const { toastNode } = useToast()
  const bounds = currentMonthBounds()
  // Default to expenses, but if we arrived from "Add income" or an income
  // link, show that tab - otherwise a just-saved income looks like it vanished.
  const loc = useLocation()
  const [tab, setTab] = useState(
    new URLSearchParams(loc.search).get('tab') === 'income' ? 'income' : 'expense',
  )

  const { rows: expenses, loading: l1 } = useExpensesForMonth(bounds)
  const { rows: incomes, loading: l2 } = useIncomeForMonth(bounds)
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

  const rows = tab === 'expense' ? expenses : incomes
  const totalExpense = sum(expenses)
  const totalIncome = sum(incomes)

  const animalName = (id) => {
    const a = animals.find((x) => x.id === id)
    return a ? a.name || `#${a.tagNo}` : ''
  }

  return (
    <div className="screen">
      {toastNode}
      <div className="section-title">
        <h2>{t('money')}</h2>
        <span className="hint">{t('thisMonth')}</span>
      </div>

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
          {t('income')} ({incomes.length})
        </button>
      </div>

      {(tab === 'expense' ? l1 : l2) ? (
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
                    : labelFor(INCOME_SOURCES, r.source, t)}
                  {tab === 'expense' && r.scope === 'animal' && r.animalId && (
                    <span className="badge type">{animalName(r.animalId)}</span>
                  )}
                  {tab === 'expense' && r.scope === 'shared' && (
                    <span className="badge type">{t('scopeShared')}</span>
                  )}
                </div>
                <div className="row-sub">
                  {formatDate(r.date, lang)}
                  {r.note ? ` · ${r.note}` : ''}
                </div>
              </div>
              <span className={`row-amount ${tab === 'expense' ? 'neg' : 'pos'}`}>
                {tab === 'expense' ? '−' : '+'}₹{formatMoney(r.amount)}
              </span>
              <button
                type="button"
                className="row-delete"
                aria-label={`${t('delete')} ₹${formatMoney(r.amount)}`}
                title={`${t('delete')} ₹${formatMoney(r.amount)}`}
                onClick={() => remove(tab === 'expense' ? 'expenses' : 'income', r)}
              >
                ✕
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
