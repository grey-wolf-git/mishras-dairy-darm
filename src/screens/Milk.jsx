import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { SESSIONS } from '../constants'
import { milkingAnimals } from '../lib/animalState'
import { repo, todayISO, formatDate } from '../db'
import { Field, Segmented, useToast } from '../components/UI'
import { ClipboardIcon } from '../components/icons'

export default function Milk() {
  const { t, lang } = useApp()
  const { show } = useToast()
  const nav = useNavigate()

  const { rows: animals } = useCollection('animals')

  const [mode, setMode] = useState('bulk') // bulk | per_animal
  const [session, setSession] = useState(defaultSession())
  const [litres, setLitres] = useState('')
  const [animalId, setAnimalId] = useState('')
  const [fat, setFat] = useState('')
  const [snf, setSnf] = useState('')
  const [rate, setRate] = useState('')
  const [soldTo, setSoldTo] = useState('')
  const [busy, setBusy] = useState(false)
  // Blocks a double tap from saving the same milking twice.
  const savingRef = useRef(false)

  // Only animals marked as milking are offered. See milkingAnimals().
  const milking = useMemo(() => milkingAnimals(animals), [animals])

  const amount =
    Number(litres) > 0 && Number(rate) > 0 ? (Number(litres) * Number(rate)).toFixed(0) : ''

  // Litres and rate are both required; an animal is required only in
  // per-animal mode.
  const canSave =
    Number(litres) > 0 &&
    Number(rate) > 0 &&
    (mode === 'bulk' || Boolean(animalId))

  const save = async () => {
    if (!canSave || savingRef.current) return
    savingRef.current = true
    setBusy(true)
    await repo.add('milk', {
      date: todayISO(),
      session,
      animalId: mode === 'bulk' ? null : animalId,
      litres: Number(litres),
      fat: Number(fat) || 0,
      snf: Number(snf) || 0,
      rate: Number(rate) || 0,
      amount: Number(amount) || 0,
      sold: true,
      soldTo: soldTo.trim(),
    })
    setLitres('')
    setFat('')
    setSnf('')
    setAnimalId('')
    savingRef.current = false
    setBusy(false)
    show(t('milkSaved'))
  }

  return (
    <div className="screen milk-entry-screen">
      <div className="section-title">
        <h2>{t('milkEntry')}</h2>
        <span className="hint">{formatDate(todayISO(), lang)}</span>
      </div>

      <div className="card">
        {/* Time gets its own full-width row - it is the most-used choice and
            must be readable at a glance. */}
        <Field label={t('session')}>
          <Segmented
            value={session}
            options={SESSIONS.map((s) => ({ value: s.value, label: t(s.labelKey) }))}
            onChange={setSession}
            label={t('session')}
          />
        </Field>

        {/* Short labels so each fits a half column without wrapping. */}
        <Field label={t('entryMode')}>
          <Segmented
            value={mode}
            options={[
              { value: 'bulk', label: t('bulkShort') },
              { value: 'per_animal', label: t('perAnimalShort') },
            ]}
            onChange={(v) => {
              if (v === 'per_animal') nav('/milk/separate')
              else setMode(v)
            }}
            label={t('entryMode')}
          />
        </Field>

        {/* Required, side by side: the two numbers every entry needs. */}
        <div className="field-row">
          <Field label={t('litres')}>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              value={litres}
              onChange={(e) => setLitres(e.target.value)}
              placeholder="0"
              style={{ fontSize: '1.35rem', fontWeight: 700, textAlign: 'center' }}
            />
          </Field>
          <Field label={t('rate')}>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min="0"
              value={rate}
              onChange={(e) => setRate(e.target.value)}
              placeholder="0"
              style={{ fontSize: '1.35rem', fontWeight: 700, textAlign: 'center' }}
            />
          </Field>
        </div>

        {/* Fat and SNF side by side: the two quality readings, both optional. */}
        <div className="field-row">
          <Field label={t('fat')} hint={t('optional')}>
            <input type="number" inputMode="decimal" step="0.1" value={fat} onChange={(e) => setFat(e.target.value)} />
          </Field>
          <Field label={t('snf')} hint={t('optional')}>
            <input type="number" inputMode="decimal" step="0.1" value={snf} onChange={(e) => setSnf(e.target.value)} />
          </Field>
        </div>

        {/* Sold-to and animal share the last row: both are optional, and the
            animal select only appears in per-animal mode. */}
        <div className="field-row">
          <Field label={t('soldTo')} hint={t('optional')}>
            <input value={soldTo} onChange={(e) => setSoldTo(e.target.value)} placeholder={t('optional')} />
          </Field>
          {mode === 'per_animal' && (
            <Field label={t('selectAnimal')}>
              <select value={animalId} onChange={(e) => setAnimalId(e.target.value)}>
                <option value="">— {t('selectAnimal')} —</option>
                {milking.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
                  </option>
                ))}
              </select>
            </Field>
          )}
        </div>

        {amount && (
          <div className="card" style={{ background: 'var(--green-50)', borderColor: '#bbf7d0', marginBottom: 14 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span className="muted">{t('amount')}</span>
              <strong className="num" style={{ color: 'var(--green-700)' }}>
                ₹{amount}
              </strong>
            </div>
          </div>
        )}

        <button type="button" className="btn primary" disabled={busy || !canSave} onClick={save}>
          {busy ? t('saving') : t('save')}
        </button>
      </div>

      {/* One way out: everything already recorded, with a date filter. */}
      <Link to="/milk/records" className="btn add-wide" style={{ textDecoration: 'none' }}>
        <ClipboardIcon size={16} /> {t('oldRecords')}
      </Link>
    </div>
  )
}

function defaultSession() {
  return new Date().getHours() < 14 ? 'morning' : 'evening'
}
