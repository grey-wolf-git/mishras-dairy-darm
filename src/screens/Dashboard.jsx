import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useMilkForDate, useCollection, useTotal } from '../hooks/useCollection'
import { todayISO, formatMoney } from '../db'
import { animalState, needsAttention } from '../lib/animalState'
import { ANIMAL_TYPES, labelFor } from '../constants'
import { Empty, StateFlagBadges, StatusBadge } from '../components/UI'

const sum = (rows, field) => rows.reduce((a, r) => a + (Number(r[field]) || 0), 0)

export default function Dashboard() {
  const { t, lang } = useApp()
  const today = todayISO()

  const { rows: todayMilk } = useMilkForDate(today)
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

  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('today')}</h2>
      </div>
      <p className="muted" style={{ margin: '-4px 2px 10px', fontSize: '0.8rem' }}>
        {new Date().toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
          weekday: 'long',
          day: 'numeric',
          month: 'long',
        })}
      </p>

      <div className="stat-grid">
        <div className="stat green">
          <div className="stat-label">🥛 {t('todayMilk')}</div>
          <div className="stat-value">
            {todayTotal} <small>{t('litresShort')}</small>
          </div>
        </div>
        <div className={`stat ${attention.length ? 'amber' : ''}`}>
          <div className="stat-label">🩺 {t('needsCare')}</div>
          <div className="stat-value">{attention.length}</div>
        </div>
      </div>

      {todayTotal > 0 && (
        <div className="card" style={{ marginTop: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.86rem' }}>
            <span className="muted">
              {t('morning')}: <strong className="num">{morning}</strong> {t('litresShort')}
            </span>
            <span className="muted">
              {t('evening')}: <strong className="num">{evening}</strong> {t('litresShort')}
            </span>
          </div>
        </div>
      )}

      <div className="quick-actions">
        <Link to="/milk/new" className="action-btn milk">
          <span className="emoji" aria-hidden="true">🥛</span>
          <span className="action-label">{t('quickAddMilk')}</span>
        </Link>
        <Link to="/money/expense/new" className="action-btn expense">
          <span className="emoji" aria-hidden="true">💸</span>
          <span className="action-label">{t('quickAddExpense')}</span>
        </Link>
        <Link to="/money/income/new" className="action-btn income">
          <span className="emoji" aria-hidden="true">💰</span>
          <span className="action-label">{t('quickAddIncome')}</span>
        </Link>
        <Link to="/animals/new" className="action-btn animal">
          <span className="emoji" aria-hidden="true">🐄</span>
          <span className="action-label">{t('quickAddAnimal')}</span>
        </Link>
      </div>

      <div className="section-title">
        <h2>{t('allTime')}</h2>
        <Link to="/reports" className="btn add">
          {t('reports')} <span aria-hidden="true">›</span>
        </Link>
      </div>

      <div className="stat-grid">
        <div className="stat blue">
          <div className="stat-label">↑ {t('totalIncome')}</div>
          <div className="stat-value">₹{formatMoney(totalIncome)}</div>
        </div>
        <div className="stat amber">
          <div className="stat-label">↓ {t('totalExpense')}</div>
          <div className="stat-value">₹{formatMoney(totalExpense)}</div>
        </div>
      </div>

      <div className="card" style={{ marginTop: 10 }}>
        {purchaseAll > 0 && (
          <>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="muted">🐄 {t('purchaseCost')}</span>
              <strong className="num" style={{ color: 'var(--red-600)' }}>
                ₹{formatMoney(purchaseAll)}
              </strong>
            </div>
            <div className="divider" />
          </>
        )}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="muted">{profit >= 0 ? t('profit') : t('loss')}</span>
          <strong
            className="num"
            style={{ fontSize: '1.15rem', color: profit >= 0 ? 'var(--green-700)' : 'var(--red-600)' }}
          >
            ₹{formatMoney(Math.abs(profit))}
          </strong>
        </div>
        <div className="divider" />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span className="muted">{t('activeAnimals')}</span>
          <strong className="num">{activeAnimals.length}</strong>
        </div>
      </div>

      {attention.length > 0 && (
        <>
          <div className="section-title">
            <h2>{t('needsCare')}</h2>
            <Link to="/animals" className="btn add">
              {t('all')} <span aria-hidden="true">›</span>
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
                  <span aria-hidden="true" style={{ color: 'var(--text-faint)' }}>
                    ›
                  </span>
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
            <span aria-hidden="true">+</span> {t('addAnimal')}
          </Link>
        </div>
      )}
    </div>
  )
}
