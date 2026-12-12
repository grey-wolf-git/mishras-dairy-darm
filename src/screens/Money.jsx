import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useExpensesInRange, useIncomeInRange, useMilkInRange, useCollection } from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INCOME_SOURCES, labelFor } from '../constants'
import { todayISO, formatDate, formatMoney, repo } from '../db'
import { Empty, Spinner, TrashIcon, useToast } from '../components/UI'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExpenseIcon,
  IncomeIcon,
  PencilIcon,
  PlusIcon,
} from '../components/icons'
import DateRange from '../components/DateRange'

const sum = (rows) => rows.reduce((a, r) => a + (Number(r.amount) || 0), 0)

export default function Money() {
  const { t, lang } = useApp()
  const { toastNode } = useToast()

  // One date-range value drives the whole page: presets, months, years and
  // custom ranges all resolve to [from, to].
  const [span, setSpan] = useState(() => {
    const first = `${new Date().getFullYear()}-01-01`
    return { key: 'thisYear', from: first, to: todayISO() }
  })
  const bounds = useMemo(() => [span.from, span.to], [span])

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

  // Delete confirmation is shown inside the app, not via window.confirm.
  // Mobile browsers (and home-screen PWAs especially) can suppress the native
  // dialog entirely, which makes the delete button appear to do nothing.
  const [confirming, setConfirming] = useState(null) // { collection, row } | null
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  // Four rows per page keeps the list inside one screen - no vertical scroll.
  const PAGE_SIZE = 4
  const [page, setPage] = useState(0)

  const askDelete = (collection, row) => setConfirming({ collection, row })

  const doDelete = async () => {
    if (!confirming || deleting) return
    setDeleting(true)
    try {
      await repo.remove(confirming.collection, confirming.row.id)
      setConfirming(null)
    } catch (err) {
      console.error('[money] delete failed', err)
      setDeleteError(t('saveFailed'))
    } finally {
      setDeleting(false)
    }
  }

  const milkIncome = sum(milk)
  // On the income tab, show milk sales too - otherwise the tab lists nothing
  // while the total above it says money came in.
  const milkRows = milk.map((m) => ({ ...m, __milk: true }))
  // Buying an animal is money out, so it counts towards the expense total -
  // otherwise this page disagrees with Home and the profit is overstated.
  const purchases = animals.filter(
    (a) =>
      Number(a.purchasePrice) > 0 &&
      a.purchaseDate &&
      a.purchaseDate >= bounds[0] &&
      a.purchaseDate <= bounds[1],
  )
  const purchaseTotal = purchases.reduce((t, a) => t + (Number(a.purchasePrice) || 0), 0)

  // Purchase rows appear on the expense tab alongside normal expenses.
  const animalRows = purchases.map((a) => ({
    id: `animal-${a.id}`,
    __animal: true,
    date: a.purchaseDate,
    amount: Number(a.purchasePrice),
    name: a.name || `#${a.tagNo}`,
    animalId: a.id,
  }))

  const allRows =
    tab === 'expense' ? [...animalRows, ...expenses] : [...milkRows, ...incomes]
  const pageCount = Math.max(1, Math.ceil(allRows.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const rows = allRows.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)
  const totalExpense = sum(expenses) + purchaseTotal
  // Same definition as Home and Reports: milk sales + other income.
  const totalIncome = milkIncome + sum(incomes)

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

      <DateRange value={span} onChange={setSpan} />


      <div className="stat-grid">
        <div className="stat amber">
          <div className="stat-label">
            <ExpenseIcon size={15} /> {t('expense')}
          </div>
          <div className="stat-value">₹{formatMoney(totalExpense)}</div>
        </div>
        <div className="stat blue">
          <div className="stat-label">
            <IncomeIcon size={15} /> {t('income')}
          </div>
          <div className="stat-value">₹{formatMoney(totalIncome)}</div>
        </div>
      </div>

      <div className="btn-pair">
        <Link to="/money/expense/new" className="btn add">
          <PlusIcon size={15} /> {t('addExpense')}
        </Link>
        <Link to="/money/income/new" className="btn add">
          <PlusIcon size={15} /> {t('addIncome')}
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

      {/* Pager sits above the rows so it is always visible on a phone. */}
      {pageCount > 1 && (
        <div className="pager">
          <button
            type="button"
            className="pager-btn"
            disabled={safePage === 0}
            onClick={() => setPage((p) => Math.max(0, p - 1))}
            aria-label={t('previous')}
          >
            <ChevronLeftIcon size={17} />
          </button>

          <div className="pager-dots">
            {Array.from({ length: pageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                className="pager-dot"
                aria-current={i === safePage ? 'true' : undefined}
                aria-label={`${t('page')} ${i + 1}`}
                onClick={() => setPage(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>

          <button
            type="button"
            className="pager-btn"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
            aria-label={t('next')}
          >
            <ChevronRightIcon size={17} />
          </button>
        </div>
      )}

      {(tab === 'expense' ? l1 : l2 || l3) ? (
        <Spinner />
      ) : allRows.length === 0 ? (
        <Empty
          icon={tab === 'expense' ? ExpenseIcon : IncomeIcon}
          text={tab === 'expense' ? t('noExpensesYet') : t('noIncomeYet')}
        />
      ) : (
        <div className="list-card">
          {rows.map((r) => (
            <div key={r.id} className="row">
              <div className="row-main">
                <div className="row-title">
                  {r.__animal ? (
                    <>
                      {t('purchaseCost')}
                      <span className="badge type">{r.name}</span>
                    </>
                  ) : tab === 'expense' ? (
                    labelFor(EXPENSE_CATEGORIES, r.category, t)
                  ) : r.__milk ? (
                    t('srcMilk')
                  ) : (
                    labelFor(INCOME_SOURCES, r.source, t)
                  )}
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
              {r.__animal ? (
                <Link
                  to={`/animals/${r.animalId}`}
                  className="row-icon"
                  title={t('editAnimal')}
                  aria-label={t('editAnimal')}
                >
                  <PencilIcon size={17} />
                </Link>
              ) : r.__milk ? (
                <Link to="/milk/records" className="row-icon" title={t('editMilk')} aria-label={t('editMilk')}>
                  <PencilIcon size={17} />
                </Link>
              ) : (
                <button
                  type="button"
                  className="row-delete"
                  aria-label={`${t('delete')} ₹${formatMoney(r.amount)}`}
                  title={`${t('delete')} ₹${formatMoney(r.amount)}`}
                  onClick={() => askDelete(tab === 'expense' ? 'expenses' : 'income', r)}
                >
                  <TrashIcon />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {/* In-app confirm sheet - works even where the browser blocks
          window.confirm, which made delete look broken on phones. */}
      {confirming && (
        <div className="confirm-backdrop" role="dialog" aria-modal="true">
          <div className="confirm-sheet">
            {deleteError && <div className="form-error">{deleteError}</div>}
            <p className="confirm-text">
              {t(
                confirming.collection === 'expenses'
                  ? 'confirmDeleteExpense'
                  : 'confirmDeleteIncome',
                { amount: formatMoney(confirming.row.amount) },
              )}
            </p>
            <div className="confirm-actions">
              <button
                type="button"
                className="btn"
                style={{ flex: 1 }}
                disabled={deleting}
                onClick={() => setConfirming(null)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="btn danger"
                style={{ flex: 1 }}
                disabled={deleting}
                onClick={doDelete}
              >
                {deleting ? t('deleting') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
