import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { SESSIONS } from '../constants'
import { milkingAnimals } from '../lib/animalState'
import { repo, todayISO, formatDate, formatMoney } from '../db'
import { BackButton, Pager, Segmented, TrashIcon, useToast } from '../components/UI'
import { PlusIcon } from '../components/icons'

const ROWS_PER_PAGE = 6

/**
 * Separate (per-animal) milk entry: one clean table of six rows per page.
 *
 * First pick the session (morning / evening); then fill the table - animal,
 * litres, rate, fat and SNF (rate, fat and SNF are optional). The typed
 * values live in component state keyed by row, so paging back and forth never
 * loses what was entered. Saving bulk-inserts every row with litres > 0.
 */
export default function MilkSeparate() {
  const { t, lang } = useApp()
  const { show } = useToast()
  const nav = useNavigate()
  const { rows: animals } = useCollection('animals')

  const [session, setSession] = useState(new Date().getHours() < 14 ? 'morning' : 'evening')
  const [page, setPage] = useState(0)
  const [busy, setBusy] = useState(false)
  // Rows keyed by a stable row id: { animalId, litres, rate, fat, snf }.
  const [rows, setRows] = useState({})
  const [rowKeys, setRowKeys] = useState([])

  const milking = useMemo(() => milkingAnimals(animals), [animals])

  // Build the row list once animals arrive: one row per milking animal,
  // in list order. Extra blank rows can be appended for animals not listed.
  const keys = useMemo(() => {
    if (rowKeys.length) return rowKeys
    return milking.length ? milking.map((a) => `a:${a.id}`) : []
  }, [milking, rowKeys])

  const pageCount = Math.max(1, Math.ceil(keys.length / ROWS_PER_PAGE))
  const safePage = Math.min(page, pageCount - 1)
  const pageKeys = keys.slice(safePage * ROWS_PER_PAGE, (safePage + 1) * ROWS_PER_PAGE)

  const getRow = (key) => {
    const initAnimal = key.startsWith('a:') ? key.slice(2) : ''
    return rows[key] ?? { animalId: initAnimal, litres: '', rate: '', fat: '', snf: '' }
  }

  const setField = (key, field, value) => {
    setRows((r) => ({ ...r, [key]: { ...getRow(key), [field]: value } }))
  }

  const filledRows = Object.entries(rows).filter(
    ([, r]) => Number(r.litres) > 0 && r.animalId,
  )
  const totalLitres = filledRows.reduce((a, [, r]) => a + Number(r.litres || 0), 0)
  const totalAmount = filledRows.reduce(
    (a, [, r]) => a + Math.round(Number(r.litres || 0) * Number(r.rate || 0)),
    0,
  )

  const addRow = () => {
    const k = `n:${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`
    setRowKeys((ks) => (ks.length ? [...ks, k] : [...keys, k]))
    if (!rowKeys.length) setRowKeys([...keys, k])
    setPage(Math.floor(keys.length / ROWS_PER_PAGE))
  }

  const removeRow = (key) => {
    setRowKeys((ks) => ks.filter((k) => k !== key))
    setRows((r) => {
      const next = { ...r }
      delete next[key]
      return next
    })
  }

  const save = async () => {
    if (busy || !filledRows.length) return
    setBusy(true)
    try {
      const date = todayISO()
      for (const [, r] of filledRows) {
        const litres = Number(r.litres) || 0
        const rate = Number(r.rate) || 0
        await repo.add('milk', {
          date,
          session,
          animalId: r.animalId,
          litres,
          fat: Number(r.fat) || 0,
          snf: Number(r.snf) || 0,
          rate,
          amount: Math.round(litres * rate),
          sold: true,
          soldTo: '',
        })
      }
      setRows({})
      show(t('milkSaved'))
      nav('/milk')
    } catch (err) {
      console.error('[milk] bulk save failed', err)
      show(t('saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="screen milk-separate-screen">
      <div className="section-title">
        <h2>
          <BackButton fallback="/milk" />
          {t('milkSeparate')}
        </h2>
        <span className="hint">{formatDate(todayISO(), lang)}</span>
      </div>

      <div className="card milk-sep-session">
        <div className="milk-sep-label">{t('session')}</div>
        <Segmented
          value={session}
          options={SESSIONS.map((s) => ({ value: s.value, label: t(s.labelKey) }))}
          onChange={setSession}
          label={t('session')}
        />
      </div>

      <div className="card milk-sep-card">
        <div className="milk-table" role="table" aria-label={t('milkSeparate')}>
          <div className="milk-row milk-head" role="row">
            <span role="columnheader">{t('animal')}</span>
            <span role="columnheader">{t('litresShort')}</span>
            <span role="columnheader">{t('rateShort')}</span>
            <span role="columnheader">{t('fat')}</span>
            <span role="columnheader">{t('snf')}</span>
          </div>

          {pageKeys.length === 0 && (
            <div className="milk-empty muted">{t('noData')}</div>
          )}

          {pageKeys.map((key) => {
            const r = getRow(key)
            const filled = Number(r.litres) > 0 && r.animalId
            return (
              <div
                key={key}
                role="row"
                className={`milk-row${filled ? ' is-filled' : ''}`}
              >
                <div className="milk-cell milk-cell-animal" role="cell">
                  <select
                    value={r.animalId}
                    aria-label={t('selectAnimal')}
                    onChange={(e) => setField(key, 'animalId', e.target.value)}
                  >
                    <option value="">—</option>
                    {milking.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name ? a.name : `#${a.tagNo || '—'}`}
                      </option>
                    ))}
                  </select>
                  {key.startsWith('n:') && (
                    <button
                      type="button"
                      className="milk-row-del"
                      aria-label={t('delete')}
                      onClick={() => removeRow(key)}
                    >
                      <TrashIcon size={13} />
                    </button>
                  )}
                </div>
                <input
                  className="milk-cell"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  min="0"
                  placeholder="0"
                  aria-label={t('litres')}
                  value={r.litres}
                  onChange={(e) => setField(key, 'litres', e.target.value)}
                />
                <input
                  className="milk-cell"
                  type="number"
                  inputMode="decimal"
                  step="0.5"
                  min="0"
                  placeholder="0"
                  aria-label={t('rate')}
                  value={r.rate}
                  onChange={(e) => setField(key, 'rate', e.target.value)}
                />
                <input
                  className="milk-cell"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="—"
                  aria-label={t('fat')}
                  value={r.fat}
                  onChange={(e) => setField(key, 'fat', e.target.value)}
                />
                <input
                  className="milk-cell"
                  type="number"
                  inputMode="decimal"
                  step="0.1"
                  placeholder="—"
                  aria-label={t('snf')}
                  value={r.snf}
                  onChange={(e) => setField(key, 'snf', e.target.value)}
                />
              </div>
            )
          })}
        </div>

        <div className="milk-sep-foot">
          <button type="button" className="milk-add-row" onClick={addRow}>
            <PlusIcon size={14} /> {t('addRow')}
          </button>
          <span className="milk-sep-total">
            {filledRows.length} {t('rows')} · {Math.round(totalLitres * 10) / 10} {t('litresShort')}
            {totalAmount > 0 ? ` · ₹${formatMoney(totalAmount)}` : ''}
          </span>
        </div>

        <Pager
          page={safePage}
          pageCount={pageCount}
          onChange={setPage}
          label={t('milkSeparate')}
        />

        <button
          type="button"
          className="btn primary milk-sep-save"
          disabled={busy || !filledRows.length}
          onClick={save}
        >
          {busy ? t('saving') : t('save')}
        </button>
      </div>
    </div>
  )
}
