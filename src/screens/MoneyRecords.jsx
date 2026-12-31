import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, m } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { backdropVariants, sheetVariants } from '../lib/motion'
import { useCollection, useExpensesInRange, useIncomeInRange } from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INCOME_SOURCES, labelFor } from '../constants'
import { repo, formatDate, formatMoney } from '../db'
import {
  BackButton,
  Empty,
  Pager,
  SkeletonRows,
  TrashIcon,
  useToast,
} from '../components/UI'
import { ExpenseIcon, IncomeIcon, PlusIcon, SearchIcon } from '../components/icons'
import DateRange from '../components/DateRange'

/**
 * All expense or income entries for a date range, searched and paged.
 *
 * This is the "Old records" destination for Add expense / Add income, the
 * same way All milk records is for Add milk. It reads exactly the collection
 * the form writes, so a record saved on the form appears here and can be
 * removed here.
 */
export default function MoneyRecords({ kind = 'expense' }) {
  const { t, lang } = useApp()
  const { show } = useToast()
  const isExpense = kind === 'expense'

  const { rows: animals } = useCollection('animals')
  const animalName = (id) => {
    const a = animals.find((x) => x.id === id)
    return a ? a.name || `#${a.tagNo}` : ''
  }

  const [span, setSpan] = useState(() => {
    const n = new Date()
    const pad = (v) => String(v).padStart(2, '0')
    const first = `${n.getFullYear()}-01-01`
    const today = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`
    return { key: 'thisYear', from: first, to: today }
  })
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const PAGE_SIZE = 8

  const bounds = useMemo(() => [span.from, span.to], [span])
  const { rows: expenses, loading: expensesLoading } = useExpensesInRange(bounds)
  const { rows: income, loading: incomeLoading } = useIncomeInRange(bounds)
  const rows = isExpense ? expenses : income
  const loading = isExpense ? expensesLoading : incomeLoading

  const categories = isExpense ? EXPENSE_CATEGORIES : INCOME_SOURCES
  const q = search.trim().toLowerCase()
  const shown = rows
    .filter((r) =>
      categoryFilter === 'all' ? true : (isExpense ? r.category : r.source) === categoryFilter,
    )
    .filter((r) => {
      if (!q) return true
      const hay = [
        labelFor(categories, isExpense ? r.category : r.source, t),
        String(r.amount),
        r.note || '',
        formatDate(r.date, lang),
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))

  const totalAmount = shown.reduce((a, r) => a + (Number(r.amount) || 0), 0)
  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = shown.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  const changeFilter = (v) => {
    setCategoryFilter(v)
    setPage(0)
  }
  const changeSearch = (v) => {
    setSearch(v)
    setPage(0)
  }
  const changeSpan = (v) => {
    setSpan(v)
    setPage(0)
  }

  // In-app delete confirmation, shared with the Money screen.
  const [confirming, setConfirming] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const doDelete = async () => {
    if (!confirming || deleting) return
    setDeleting(true)
    try {
      await repo.remove(isExpense ? 'expenses' : 'income', confirming.id)
      setConfirming(null)
      show(t('moneyDeleted'))
    } catch (err) {
      console.error('[money] delete failed', err)
      setDeleteError(t('saveFailed'))
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="screen records-screen money-records-screen">
      <div className="section-title">
        <h2>
          <BackButton fallback={`/money/${kind}/new`} />
          {isExpense ? t('expenseRecords') : t('incomeRecords')}
        </h2>
        <Link to={`/money/${kind}/new`} className="btn add">
          <PlusIcon size={15} /> {isExpense ? t('addExpense') : t('addIncome')}
        </Link>
      </div>

      <DateRange value={span} onChange={changeSpan} />

      <div className="field-row">
        <div className="field">
          <label>{isExpense ? t('category') : t('source')}</label>
          <select value={categoryFilter} onChange={(e) => changeFilter(e.target.value)}>
            <option value="all">{isExpense ? t('allCategories') : t('allSources')}</option>
            {categories.map((c) => (
              <option key={c.value} value={c.value}>
                {t(c.labelKey)}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>{t('search')}</label>
          <div className="input-search">
            <span className="input-search-icon" aria-hidden="true">
              <SearchIcon size={16} />
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder={isExpense ? t('searchExpensePlaceholder') : t('searchIncomePlaceholder')}
              aria-label={t('search')}
            />
          </div>
        </div>
      </div>

      <div className="total-strip">
        <span>
          {isExpense ? <ExpenseIcon size={15} /> : <IncomeIcon size={15} />}{' '}
          {t('totalAmount')}: <strong className="num">₹{formatMoney(totalAmount)}</strong>
        </span>
      </div>

      <Pager
        page={safePage}
        pageCount={pageCount}
        onChange={setPage}
        label={isExpense ? t('expenseRecords') : t('incomeRecords')}
      />

      {loading ? (
        <SkeletonRows count={8} />
      ) : shown.length === 0 ? (
        <Empty
          icon={isExpense ? ExpenseIcon : IncomeIcon}
          text={q || categoryFilter !== 'all' ? t('noMatch') : t('noData')}
        />
      ) : (
        <div className="list-card">
          {pageRows.map((r) => (
            <div key={r.id} className="row">
              <div className="row-main">
                <div className="row-title">
                  <span className="row-label">
                    {labelFor(categories, isExpense ? r.category : r.source, t)}
                  </span>
                  {isExpense && r.scope === 'animal' && r.animalId && (
                    <span className="badge type">{animalName(r.animalId)}</span>
                  )}
                  {isExpense && r.scope === 'shared' && (
                    <span className="badge type">{t('scopeShared')}</span>
                  )}
                  {!isExpense && r.source === 'animal_sale' && r.animalId && (
                    <span className="badge type">{animalName(r.animalId)}</span>
                  )}
                </div>
                <div className="row-sub">
                  {formatDate(r.date, lang)}
                  {r.note ? ` · ${r.note}` : ''}
                </div>
              </div>
              <span className={`row-amount ${isExpense ? 'neg' : 'pos'}`}>
                {isExpense ? '−' : '+'}₹{formatMoney(r.amount)}
              </span>
              <button
                type="button"
                className="row-delete"
                aria-label={`${t('delete')} ₹${formatMoney(r.amount)}`}
                title={`${t('delete')} ₹${formatMoney(r.amount)}`}
                onClick={() => setConfirming({ id: r.id, amount: r.amount })}
              >
                <TrashIcon />
              </button>
            </div>
          ))}
        </div>
      )}

      <AnimatePresence>
        {confirming && (
          <m.div
            className="confirm-backdrop"
            role="dialog"
            aria-modal="true"
            variants={backdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={(e) => {
              if (e.target === e.currentTarget) setConfirming(null)
            }}
          >
            <m.div className="confirm-sheet" variants={sheetVariants} initial="initial" animate="animate" exit="exit">
              {deleteError && <div className="form-error">{deleteError}</div>}
              <p className="confirm-text">
                {t(isExpense ? 'confirmDeleteExpense' : 'confirmDeleteIncome', {
                  amount: formatMoney(confirming.amount),
                })}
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
            </m.div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  )
}
