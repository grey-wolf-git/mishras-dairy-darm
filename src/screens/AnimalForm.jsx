import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { ANIMAL_STATUSES, ANIMAL_TYPES, CARE_TYPES, labelFor } from '../constants'
import { repo, todayISO, formatDate, formatMoney } from '../db'
import { Field, Segmented, Spinner, StatusBadge } from '../components/UI'

const EMPTY_CARE = {
  type: 'vaccination',
  date: '',
  details: '',
  cost: '',
  nextDueDate: '',
}

/** Route wrapper: loads the animal, then hands off to the editor. */
export default function AnimalForm() {
  const { t } = useApp()
  const { id } = useParams()
  const { rows: animals, loading } = useCollection('animals')

  if (!id) return <AnimalEditor animal={null} />

  if (loading && !animals.length) return <Spinner />

  const animal = animals.find((a) => a.id === id)
  if (!animal && !loading) {
    return (
      <div className="screen">
        <div className="card center muted" style={{ padding: 28 }}>
          {t('noData')}
        </div>
      </div>
    )
  }
  if (!animal) return <Spinner />

  // key forces a fresh editor (and fresh local state) if the animal changes.
  return <AnimalEditor key={animal.id} animal={animal} />
}

/**
 * The editor. Receives the animal as a prop and seeds state directly from it,
 * so there is no "hydrate from effect" step - remounting is the reset.
 */
function AnimalEditor({ animal }) {
  const { t, lang } = useApp()
  const nav = useNavigate()
  const id = animal?.id
  const isEdit = Boolean(id)

  const [form, setForm] = useState(() => ({
    tagNo: animal?.tagNo ?? '',
    name: animal?.name ?? '',
    type: animal?.type ?? 'cow',
    breed: animal?.breed ?? '',
    dob: animal?.dob ?? '',
    status: animal?.status ?? 'healthy',
    statusNote: animal?.statusNote ?? '',
  }))
  const [busy, setBusy] = useState(false)
  const [careOpen, setCareOpen] = useState(false)
  const [care, setCare] = useState(EMPTY_CARE)

  // Scoped queries. When creating, these are harmless no-match queries.
  const scope = [['animalId', '==', id ?? '__new__']]
  const { rows: milkRows } = useCollection('milk', { where: scope })
  const { rows: careRows } = useCollection('careEvents', { where: scope })
  const { rows: expenseRows } = useCollection('expenses', { where: scope })

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))
  const canSave = Boolean(form.tagNo.trim() || form.name.trim())

  const save = async () => {
    if (!canSave) return
    setBusy(true)
    const data = {
      ...form,
      tagNo: form.tagNo.trim(),
      name: form.name.trim(),
      breed: form.breed.trim(),
      statusUpdatedAt: todayISO(),
    }
    try {
      if (isEdit) await repo.update('animals', id, data)
      else await repo.add('animals', data)
      nav('/animals')
    } finally {
      setBusy(false)
    }
  }

  const saveCare = async () => {
    await repo.add('careEvents', {
      animalId: id,
      date: care.date || todayISO(),
      type: care.type,
      details: care.details.trim(),
      cost: Number(care.cost) || 0,
      nextDueDate: care.nextDueDate || '',
    })
    // Recording an illness flags the animal for attention automatically.
    if (care.type === 'illness') {
      await repo.update('animals', id, {
        status: 'ill',
        statusUpdatedAt: care.date || todayISO(),
        statusNote: care.details.trim(),
      })
      setForm((f) => ({ ...f, status: 'ill', statusNote: care.details.trim() }))
    }
    setCare(EMPTY_CARE)
    setCareOpen(false)
  }

  const remove = async () => {
    if (!window.confirm(t('confirmDelete'))) return
    await repo.remove('animals', id)
    nav('/animals')
  }

  const totalMilk = milkRows.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const ownExpense = expenseRows.reduce((a, r) => a + (Number(r.amount) || 0), 0)

  return (
    <div className="screen">
      <div className="section-title">
        <h2>
          {isEdit ? form.name || `#${form.tagNo}` : t('addAnimal')}{' '}
          {isEdit && <StatusBadge status={form.status} />}
        </h2>
        {isEdit && (
          <button type="button" className="btn ghost" onClick={() => setCareOpen((v) => !v)}>
            + {t('addCare')}
          </button>
        )}
      </div>

      {isEdit && (
        <>
          <div className="stat-grid">
            <div className="stat green">
              <div className="stat-label">🥛 {t('lifetimeMilk')}</div>
              <div className="stat-value">
                {totalMilk.toFixed(1)} <small>{t('litresShort')}</small>
              </div>
            </div>
            <div className="stat amber">
              <div className="stat-label">💸 {t('costOfKeeping')}</div>
              <div className="stat-value">₹{formatMoney(ownExpense)}</div>
            </div>
          </div>

          {careOpen && (
            <div className="card" style={{ marginTop: 12 }}>
              <Field label={t('careType')}>
                <select value={care.type} onChange={(e) => setCare((c) => ({ ...c, type: e.target.value }))}>
                  {CARE_TYPES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {t(c.labelKey)}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label={t('date')}>
                <input type="date" value={care.date} onChange={(e) => setCare((c) => ({ ...c, date: e.target.value }))} />
              </Field>
              <Field label={t('details')} hint={t('optional')}>
                <input value={care.details} onChange={(e) => setCare((c) => ({ ...c, details: e.target.value }))} />
              </Field>
              <div className="field-row">
                <Field label={t('cost')}>
                  <input
                    type="number"
                    inputMode="numeric"
                    value={care.cost}
                    onChange={(e) => setCare((c) => ({ ...c, cost: e.target.value }))}
                  />
                </Field>
                <Field label={t('nextDue')} hint={t('optional')}>
                  <input
                    type="date"
                    value={care.nextDueDate}
                    onChange={(e) => setCare((c) => ({ ...c, nextDueDate: e.target.value }))}
                  />
                </Field>
              </div>
              <button type="button" className="btn primary" onClick={saveCare}>
                {t('save')}
              </button>
            </div>
          )}
        </>
      )}

      <div className="section-title">
        <h2>{isEdit ? t('animalDetail') : t('addAnimal')}</h2>
      </div>

      {isEdit && (
        <>
          <div className="section-title" style={{ marginTop: 0 }}>
            <h2>{t('markStatus')}</h2>
            <span className="hint">{t('statusUpdated')}</span>
          </div>
          <div className="chips" role="group" aria-label={t('markStatus')}>
            {ANIMAL_STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                className="chip"
                aria-pressed={form.status === s.value}
                onClick={async () => {
                  set('status', s.value)
                  await repo.update('animals', id, {
                    status: s.value,
                    statusUpdatedAt: todayISO(),
                  })
                }}
              >
                {t(s.labelKey)}
              </button>
            ))}
          </div>
        </>
      )}

      <div className="card">
        <Field label={t('animalType')}>
          <Segmented
            value={form.type}
            options={ANIMAL_TYPES.map((ty) => ({ value: ty.value, label: t(ty.labelKey) }))}
            onChange={(v) => set('type', v)}
            label={t('animalType')}
          />
        </Field>
        <div className="field-row">
          <Field label={t('tagNo')}>
            <input value={form.tagNo} onChange={(e) => set('tagNo', e.target.value)} inputMode="numeric" placeholder="12" />
          </Field>
          <Field label={t('animalName')}>
            <input value={form.name} onChange={(e) => set('name', e.target.value)} placeholder={t('optional')} />
          </Field>
        </div>
        <div className="field-row">
          <Field label={t('breed')} hint={t('optional')}>
            <input value={form.breed} onChange={(e) => set('breed', e.target.value)} />
          </Field>
          <Field label={t('dob')} hint={t('optional')}>
            <input type="date" value={form.dob} onChange={(e) => set('dob', e.target.value)} />
          </Field>
        </div>
        <Field label={t('status')}>
          <select value={form.status} onChange={(e) => set('status', e.target.value)}>
            {ANIMAL_STATUSES.map((s) => (
              <option key={s.value} value={s.value}>
                {t(s.labelKey)}
              </option>
            ))}
          </select>
        </Field>
        <Field label={t('statusNote')} hint={t('optional')}>
          <input value={form.statusNote} onChange={(e) => set('statusNote', e.target.value)} />
        </Field>
        <button type="button" className="btn primary" disabled={busy || !canSave} onClick={save}>
          {busy ? t('saving') : t('save')}
        </button>
      </div>

      {isEdit && (
        <>
          <div className="section-title">
            <h2>{t('careTimeline')}</h2>
          </div>
          {careRows.length === 0 ? (
            <div className="card muted center" style={{ padding: 20 }}>
              {t('noData')}
            </div>
          ) : (
            <div className="list-card">
              {careRows.map((c) => (
                <div key={c.id} className="row">
                  <div className="row-main">
                    <div className="row-title">{labelFor(CARE_TYPES, c.type, t)}</div>
                    <div className="row-sub">
                      {formatDate(c.date, lang)}
                      {c.details ? ` · ${c.details}` : ''}
                      {c.nextDueDate ? ` · ${t('nextDue')}: ${formatDate(c.nextDueDate, lang)}` : ''}
                    </div>
                  </div>
                  {Number(c.cost) > 0 && <span className="row-amount neg">₹{formatMoney(c.cost)}</span>}
                </div>
              ))}
            </div>
          )}

          <div className="section-title">
            <h2>{t('milkHistory')}</h2>
          </div>
          {milkRows.length === 0 ? (
            <div className="card muted center" style={{ padding: 20 }}>
              {t('noData')}
            </div>
          ) : (
            <div className="list-card">
              {milkRows.slice(0, 20).map((m) => (
                <div key={m.id} className="row">
                  <div className="row-main">
                    <div className="row-title">
                      {formatDate(m.date, lang)} · {t(m.session === 'morning' ? 'morning' : 'evening')}
                    </div>
                    <div className="row-sub">
                      {m.fat ? `${t('fat')} ${m.fat}` : ''}
                      {m.fat && m.rate ? ' · ' : ''}
                      {m.rate ? `₹${m.rate}/${t('litresShort')}` : ''}
                    </div>
                  </div>
                  <span className="row-amount">
                    {m.litres} {t('litresShort')}
                  </span>
                </div>
              ))}
            </div>
          )}

          <div style={{ marginTop: 20 }}>
            <button type="button" className="btn danger" onClick={remove}>
              {t('delete')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
