import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection, useExpensesInRange, useIncomeInRange } from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INACTIVE_STATUSES, INCOME_SOURCES, labelFor } from '../constants'
import { repo, todayISO, formatDate, formatMoney } from '../db'
import { BackButton, Empty, Field, FormGroup, Pager, Segmented, SkeletonRows, TrashIcon, useToast } from '../components/UI'
import { ExpenseIcon, IncomeIcon } from '../components/icons'

// Eight compact records per page, matching the Money and Milk records lists.
const PAGE_SIZE = 8

export default function MoneyForm({ kind }) {
  const { t, lang } = useApp()
  const { show } = useToast()
  const nav = useNavigate()
  const isExpense = kind === 'expense'

  const { rows: animals } = useCollection('animals')
  const active = animals.filter((a) => !INACTIVE_STATUSES.includes(a.status))

  const [date, setDate] = useState(todayISO())
  const [amount, setAmount] = useState('')
  const [category, setCategory] = useState(isExpense ? 'feed' : 'milk')
  const [scope, setScope] = useState('shared')
  const [animalId, setAnimalId] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  // Guards against a double-tap creating two records. The `disabled` attribute
  // only takes effect after React re-renders, so a fast double tap (or a slow
  // connection with no visible feedback) could previously save twice.
  const savingRef = useRef(false)

  // Records already saved for this kind, listed under the form. Bounded to the
  // current year, the same default range the Money page opens on, so this
  // never reads the whole history.
  const bounds = useMemo(() => {
    const n = new Date()
    const pad = (v) => String(v).padStart(2, '0')
    return [`${n.getFullYear()}-01-01`, `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`]
  }, [])
  const { rows: expenseRows, loading: expensesLoading } = useExpensesInRange(bounds)
  const { rows: incomeRows, loading: incomeLoading } = useIncomeInRange(bounds)
  const records = isExpense ? expenseRows : incomeRows
  const recordsLoading = isExpense ? expensesLoading : incomeLoading
  const [page, setPage] = useState(0)
  const pageCount = Math.max(1, Math.ceil(records.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = records.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  // In-app delete confirmation, the same sheet the Money screen uses.
  const [confirming, setConfirming] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState('')

  const doDelete = async () => {
    if (!confirming || deleting) return
    setDeleting(true)
    try {
      await repo.remove(confirming.collection, confirming.id)
      setConfirming(null)
      show(t('moneyDeleted'))
    } catch (err) {
      console.error('[money] delete failed', err)
      setDeleteError(t('saveFailed'))
    } finally {
      setDeleting(false)
    }
  }

  const animalName = (id) => {
    const a = animals.find((x) => x.id === id)
    return a ? a.name || `#${a.tagNo}` : ''
  }

  const canSave = Number(amount) > 0 && (!isExpense || scope === 'shared' || Boolean(animalId))

  const save = async () => {
    if (!canSave || savingRef.current) return
    savingRef.current = true
    setBusy(true)
    try {
      if (isExpense) {
        await repo.add('expenses', {
          date,
          amount: Number(amount),
          category,
          scope,
          animalId: scope === 'animal' ? animalId : null,
          note: note.trim(),
        })
      } else {
        await repo.add('income', {
          date,
          amount: Number(amount),
          source: category,
          animalId: category === 'animal_sale' && animalId ? animalId : null,
          note: note.trim(),
        })
      }
      show(t('moneySaved'))
      nav(isExpense ? '/money' : '/money?tab=income')
    } catch (err) {
      console.error('[money] save failed', err)
      setError(t('saveFailed'))
    } finally {
      savingRef.current = false
      setBusy(false)
    }
  }

  return (
    <div className="screen money-form-screen">
      <div className="section-title">
        <h2>
          <BackButton fallback="/money" />
          {isExpense ? t('addExpense') : t('addIncome')}
        </h2>
      </div>

      <FormGroup
        icon={isExpense ? <ExpenseIcon size={16} /> : <IncomeIcon size={16} />}
        title={isExpense ? t('addExpense') : t('addIncome')}
      >
        <Field label={t('amountRs')}>
          <input
            type="number"
            inputMode="numeric"
            min="0"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="0"
            style={{ fontSize: '1.6rem', fontWeight: 700, textAlign: 'center' }}
            autoFocus
          />
        </Field>

        <Field label={t('date')}>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </Field>

        <Field label={isExpense ? t('category') : t('source')}>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {(isExpense ? EXPENSE_CATEGORIES : INCOME_SOURCES).map((c) => (
              <option key={c.value} value={c.value}>
                {t(c.labelKey)}
              </option>
            ))}
          </select>
        </Field>

        {isExpense && (
          <>
            <Field label={t('scope')} hint={t('sharedShareNote')}>
              <Segmented
                value={scope}
                options={[
                  { value: 'shared', label: t('scopeShared') },
                  { value: 'animal', label: t('scopeAnimal') },
                ]}
                onChange={setScope}
                label={t('scope')}
              />
            </Field>

            {scope === 'animal' && (
              <Field label={t('selectAnimal')}>
                <select value={animalId} onChange={(e) => setAnimalId(e.target.value)}>
                  <option value="">— {t('selectAnimal')} —</option>
                  {active.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
                    </option>
                  ))}
                </select>
              </Field>
            )}
          </>
        )}

        {!isExpense && category === 'animal_sale' && (
          <Field label={t('selectAnimal')} hint={t('optional')}>
            <select value={animalId} onChange={(e) => setAnimalId(e.target.value)}>
              <option value="">— {t('selectAnimal')} —</option>
              {animals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
                </option>
              ))}
            </select>
          </Field>
        )}

        <Field label={t('note')} hint={t('optional')}>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder={t('optional')} />
        </Field>

        {error && <div className="form-error">{error}</div>}

        <button type="button" className="btn primary" disabled={busy || !canSave} onClick={save}>
          {busy ? t('saving') : t('save')}
        </button>
      </FormGroup>

      {/* Records already saved for this kind, so a mistake can be checked and
          removed without leaving the page. */}
      <div className="section-title money-records-title">
        <h2>{t('oldRecords')}</h2>
      </div>

      <Pager page={safePage} pageCount={pageCount} onChange={setPage} label={t('oldRecords')} />

      {recordsLoading ? (
        <SkeletonRows count={4} />
      ) : records.length === 0 ? (
        <Empty icon={isExpense ? ExpenseIcon : IncomeIcon} text={t('noData')} />
      ) : (
        <div className="list-card money-records">
          {pageRows.map((r) => (
            <div key={r.id} className="row">
              <div className="row-main">
                <div className="row-title">
                  {isExpense
                    ? labelFor(EXPENSE_CATEGORIES, r.category, t)
                    : labelFor(INCOME_SOURCES, r.source, t)}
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
                onClick={() =>
                  setConfirming({
                    collection: isExpense ? 'expenses' : 'income',
                    id: r.id,
                    amount: r.amount,
                  })
                }
              >
                <TrashIcon />
              </button>
            </div>
          ))}
        </div>
      )}

      {confirming && (
        <div className="confirm-backdrop" role="dialog" aria-modal="true">
          <div className="confirm-sheet">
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
          </div>
        </div>
      )}
    </div>
  )
}
