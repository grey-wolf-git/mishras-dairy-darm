import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { EXPENSE_CATEGORIES, INACTIVE_STATUSES, INCOME_SOURCES } from '../constants'
import { repo, todayISO } from '../db'
import { BackButton, Field, FormGroup, Segmented, useToast } from '../components/UI'
import { ClipboardIcon, ExpenseIcon, IncomeIcon } from '../components/icons'

export default function MoneyForm({ kind }) {
  const { t } = useApp()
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

      {/* One way out: every record already saved for this kind, with its own
          date filter and search, the same as the milk entry screen. */}
      <Link
        to={`/money/${kind}/records`}
        className="btn add-wide"
        style={{ textDecoration: 'none' }}
      >
        <ClipboardIcon size={16} /> {t('oldRecords')}
      </Link>
    </div>
  )
}
