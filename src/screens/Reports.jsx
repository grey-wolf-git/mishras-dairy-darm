import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useMilkForMonth, useExpensesForMonth, useIncomeForMonth, useCollection } from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INACTIVE_STATUSES } from '../constants'
import { monthBounds, formatMoney } from '../db'
import { Empty } from '../components/UI'

const sum = (rows, f = 'amount') => rows.reduce((a, r) => a + (Number(r[f]) || 0), 0)

export default function Reports() {
  const { t } = useApp()
  const [offset, setOffset] = useState(0)

  const now = new Date()
  const bounds = monthBounds(now.getFullYear(), now.getMonth() + offset)

  const { rows: milk } = useMilkForMonth(bounds)
  const { rows: expenses } = useExpensesForMonth(bounds)
  const { rows: incomes } = useIncomeForMonth(bounds)
  const { rows: animals } = useCollection('animals')

  const milkIncome = sum(milk)
  const otherIncome = sum(incomes)
  const totalIncome = milkIncome + otherIncome
  const totalExpense = sum(expenses)
  const profit = totalIncome - totalExpense

  const totalLitres = sum(milk, 'litres')
  const avgRate = totalLitres > 0 ? (milkIncome / totalLitres).toFixed(2) : '0'

  // expense totals by category, biggest first
  const byCategory = EXPENSE_CATEGORIES.map((c) => ({
    ...c,
    total: sum(expenses.filter((e) => e.category === c.value)),
  }))
    .filter((c) => c.total > 0)
    .sort((a, b) => b.total - a.total)
  const maxCat = byCategory[0]?.total ?? 1

  // Per-animal profitability.
  //
  // Important honesty rule: bulk-tank milk entries have animalId = null, so they
  // cannot be attributed to any animal. If the farm records bulk-only, every
  // animal would show zero income and appear to be a loss. So we only show a
  // profit figure when there is per-animal milk to base it on, and otherwise say
  // so plainly instead of printing a misleading negative number.
  const active = animals.filter((a) => !INACTIVE_STATUSES.includes(a.status))
  const sharedTotal = sum(expenses.filter((e) => e.scope === 'shared' || !e.scope))
  const sharedPerAnimal = active.length > 0 ? sharedTotal / active.length : 0
  const bulkLitres = sum(milk.filter((m) => !m.animalId), 'litres')

  const perAnimal = active
    .map((a) => {
      const ownMilk = milk.filter((m) => m.animalId === a.id)
      const ownIncome = sum(ownMilk)
      const ownLitres = sum(ownMilk, 'litres')
      const ownExpense = sum(expenses.filter((e) => ['animal', undefined].includes(e.scope) && e.animalId === a.id))
      const totalCost = ownExpense + sharedPerAnimal
      return {
        ...a,
        litres: ownLitres,
        income: ownIncome,
        cost: totalCost,
        profit: ownIncome - totalCost,
        hasIncome: ownMilk.length > 0,
        hasData: ownMilk.length > 0 || ownExpense > 0,
      }
    })
    .sort((a, b) => b.profit - a.profit)

  const monthLabel = new Date(bounds[0]).toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  })

  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('reports')}</h2>
      </div>

      <div className="segmented" role="group" style={{ marginBottom: 14 }}>
        <button type="button" aria-pressed={offset === 0} onClick={() => setOffset(0)}>
          {t('thisMonth')}
        </button>
        <button type="button" aria-pressed={offset === -1} onClick={() => setOffset(-1)}>
          {t('lastMonth')}
        </button>
      </div>

      <p className="muted center" style={{ marginBottom: 12 }}>
        {monthLabel}
      </p>

      <div className="stat-grid">
        <div className="stat green">
          <div className="stat-label">🥛 {t('milkThisMonth')}</div>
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
          <strong className="num pos" style={{ color: 'var(--green-700)' }}>
            ₹{formatMoney(totalIncome)}
          </strong>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0' }}>
          <span className="muted">{t('expense')}</span>
          <strong className="num" style={{ color: 'var(--red-600)' }}>
            −₹{formatMoney(totalExpense)}
          </strong>
        </div>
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
            <div className="divider" />
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem' }}>
              <span className="muted">
                {t('sharedExpenses')}: ₹{formatMoney(sharedTotal)}
              </span>
              <span className="muted">
                {t('sharedShareNote')} · ₹{formatMoney(sharedPerAnimal)}/{t('animalCount')}
              </span>
            </div>
          </div>
        </>
      )}

      <div className="section-title">
        <h2>{t('perAnimalProfit')}</h2>
      </div>

      {bulkLitres > 0 && (
        <div className="card" style={{ background: 'var(--amber-50)', borderColor: '#fde68a', marginBottom: 12 }}>
          <p style={{ fontSize: '0.8rem', color: '#92400e', lineHeight: 1.45 }}>
            {t('bulkMilkNote', { litres: bulkLitres })}
          </p>
        </div>
      )}

      {perAnimal.length === 0 ? (
        <Empty emoji="📊" text={t('noReportsYet')} />
      ) : (
        <div className="list-card">
          {perAnimal.map((a) => (
            <div key={a.id} className="row">
              <div className="row-main">
                <div className="row-title">
                  {a.name || `#${a.tagNo}`}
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
            </div>
          ))}
        </div>
      )}

      <p className="muted" style={{ marginTop: 12, fontSize: '0.76rem', textAlign: 'center' }}>
        {t('sharedShareNote')}
      </p>
    </div>
  )
}
