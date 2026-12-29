import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection, useMilkInRange } from '../hooks/useCollection'
import { SESSIONS } from '../constants'
import { milkingAnimals } from '../lib/animalState'
import { repo, formatDate, monthBounds } from '../db'
import { BackButton, Field, Segmented, SkeletonForm, useToast } from '../components/UI'

/**
 * Edit or delete one milk entry.
 *
 * Only owners and super owners reach this screen (workers are blocked in the
 * UI and by Firestore rules). Editing matters most for correcting a slipped
 * digit - 12 litres entered as 21 would otherwise distort the month's money.
 *
 * Firestore cannot query by document id (it is not a field), so the entry is
 * found by searching a bounded window around it rather than the whole history.
 */
export default function MilkEdit() {
  const { t, lang } = useApp()
  const { isOwner } = useAuth()
  const { show } = useToast()
  const nav = useNavigate()
  const { id } = useParams()

  // Probe a rolling window wide enough to contain any edit target: this month
  // and last month. Looking back a year is one extra bounded read, and keeps
  // older entries reachable without loading all history.
  const now = new Date()
  const yearStart = monthBounds(now.getFullYear(), 0)[0]
  const yearEnd = monthBounds(now.getFullYear(), 11)[1]
  const { rows: yearRows, loading } = useMilkInRange([yearStart, yearEnd])
  const { rows: animals } = useCollection('animals')
  const entry = yearRows.find((m) => m.id === id)

  const [form, setForm] = useState(null)
  const [busy, setBusy] = useState(false)

  // Seed the form the first time the entry arrives.
  const value = form ?? (entry
    ? {
        date: entry.date ?? '',
        session: entry.session ?? 'morning',
        litres: String(entry.litres ?? ''),
        fat: String(entry.fat ?? ''),
        snf: String(entry.snf ?? ''),
        rate: String(entry.rate ?? ''),
        animalId: entry.animalId ?? '',
        soldTo: entry.soldTo ?? '',
      }
    : null)
  const set = (k, v) => setForm({ ...value, [k]: v })

  if (!isOwner) {
    return (
      <div className="screen">
        <div className="card muted center" style={{ padding: 28 }}>
          {t('onlyOwnerEdit')}
        </div>
      </div>
    )
  }

  if (loading && !entry) {
    return (
      <div className="screen">
        <SkeletonForm groups={1} fields={4} />
      </div>
    )
  }
  if (!entry) {
    return (
      <div className="screen">
        <div className="card muted center" style={{ padding: 28 }}>
          {t('noData')}
        </div>
      </div>
    )
  }

  const amount =
    Number(value.litres) > 0 && Number(value.rate) > 0
      ? Math.round(Number(value.litres) * Number(value.rate))
      : 0

  const canSave = Number(value.litres) > 0

  const save = async () => {
    if (!canSave) return
    setBusy(true)
    try {
      await repo.update('milk', id, {
        date: value.date,
        session: value.session,
        litres: Number(value.litres),
        fat: Number(value.fat) || 0,
        snf: Number(value.snf) || 0,
        rate: Number(value.rate) || 0,
        amount,
        animalId: value.animalId || null,
        soldTo: String(value.soldTo).trim(),
      })
      show(t('milkUpdated'))
      nav('/milk')
    } finally {
      setBusy(false)
    }
  }

  const remove = async () => {
    const when = formatDate(entry.date, lang)
    if (!window.confirm(t('confirmDeleteMilk', { litres: entry.litres, when }))) return
    await repo.remove('milk', id)
    show(t('milkDeleted'))
    nav('/milk')
  }

  const milking = milkingAnimals(animals)

  return (
    <div className="screen milk-edit-screen">
      <div className="section-title">
        <h2>
          <BackButton fallback="/milk" />
          {t('editMilk')}
        </h2>
        <span className="hint">{formatDate(entry.date, lang)}</span>
      </div>

      <div className="card">
        <Field label={t('session')}>
          <Segmented
            value={value.session}
            options={SESSIONS.map((s) => ({ value: s.value, label: t(s.labelKey) }))}
            onChange={(v) => set('session', v)}
            label={t('session')}
          />
        </Field>

        <Field label={t('date')}>
          <input type="date" value={value.date} onChange={(e) => set('date', e.target.value)} />
        </Field>

        <div className="field-row">
          <Field label={t('litres')}>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              value={value.litres}
              onChange={(e) => set('litres', e.target.value)}
              style={{ fontSize: '1.4rem', fontWeight: 700, textAlign: 'center' }}
            />
          </Field>
          <Field label={t('rate')} hint={t('optional')}>
            <input type="number" inputMode="decimal" step="0.5" value={value.rate} onChange={(e) => set('rate', e.target.value)} />
          </Field>
        </div>

        <div className="field-row">
          <Field label={t('fat')} hint={t('optional')}>
            <input type="number" inputMode="decimal" step="0.1" value={value.fat} onChange={(e) => set('fat', e.target.value)} />
          </Field>
          <Field label={t('snf')} hint={t('optional')}>
            <input type="number" inputMode="decimal" step="0.1" value={value.snf} onChange={(e) => set('snf', e.target.value)} />
          </Field>
        </div>

        {/* Sold-to and animal share one row, as they do on the entry screen. */}
        <div className="field-row">
          <Field label={t('soldTo')} hint={t('optional')}>
            <input value={value.soldTo} onChange={(e) => set('soldTo', e.target.value)} />
          </Field>
          <Field label={t('selectAnimal')} hint={t('optional')}>
            <select value={value.animalId} onChange={(e) => set('animalId', e.target.value)}>
              <option value="">{t('bulkTank')}</option>
              {milking.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {amount > 0 && (
          <div className="amount-strip">
            <span className="muted">{t('amount')}</span>
            <strong className="num">₹{amount}</strong>
          </div>
        )}

        <button type="button" className="btn primary" disabled={busy || !canSave} onClick={save}>
          {busy ? t('saving') : t('save')}
        </button>
      </div>

      <div className="danger-zone">
        <button type="button" className="btn danger" style={{ width: '100%' }} onClick={remove}>
          {t('deleteMilkEntry')}
        </button>
        <p className="danger-note">{t('deleteMilkNote')}</p>
      </div>
    </div>
  )
}
