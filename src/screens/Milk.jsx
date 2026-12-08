import { useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection, useMilkForDate } from '../hooks/useCollection'
import { SESSIONS, labelFor } from '../constants'
import { milkingAnimals } from '../lib/animalState'
import { repo, todayISO, formatDate } from '../db'
import { Field, Segmented, Spinner, useToast } from '../components/UI'

export default function Milk() {
  const { t, lang } = useApp()
  const { isOwner } = useAuth()
  const { show, toastNode } = useToast()
  const nav = useNavigate()

  const { rows: animals } = useCollection('animals')
  const { rows: milkRows, loading } = useMilkForDate(todayISO())

  const [mode, setMode] = useState('bulk') // bulk | per_animal
  const [session, setSession] = useState(defaultSession())
  const [litres, setLitres] = useState('')
  const [animalId, setAnimalId] = useState('')
  const [fat, setFat] = useState('')
  const [rate, setRate] = useState('')
  const [soldTo, setSoldTo] = useState('')
  const [busy, setBusy] = useState(false)
  // Blocks a double tap from saving the same milking twice.
  const savingRef = useRef(false)

  // Only animals marked as milking are offered. See milkingAnimals().
  const milking = useMemo(() => milkingAnimals(animals), [animals])

  const alreadyToday = milkRows.filter((m) => m.session === session)
  const sessionTotal = milkRows
    .filter((m) => m.session === session)
    .reduce((a, r) => a + (Number(r.litres) || 0), 0)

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
      rate: Number(rate) || 0,
      amount: Number(amount) || 0,
      sold: true,
      soldTo: soldTo.trim(),
    })
    setLitres('')
    setFat('')
    setAnimalId('')
    savingRef.current = false
    setBusy(false)
    show(t('milkSaved'))
  }

  if (loading) return <Spinner />

  return (
    <div className="screen">
      {toastNode}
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
            onChange={setMode}
            label={t('entryMode')}
          />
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
              autoFocus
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

        {/* Optional, side by side. */}
        <div className="field-row">
          <Field label={t('fat')} hint={t('optional')}>
            <input type="number" inputMode="decimal" step="0.1" value={fat} onChange={(e) => setFat(e.target.value)} />
          </Field>
          <Field label={t('soldTo')} hint={t('optional')}>
            <input value={soldTo} onChange={(e) => setSoldTo(e.target.value)} placeholder={t('optional')} />
          </Field>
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

      <div className="section-title">
        <h2>
          {t('today')} · {labelFor(SESSIONS, session, t)}
        </h2>
        <Link to="/milk/records" className="btn add">
          {t('allRecords')} <span aria-hidden="true">›</span>
        </Link>
        <span className="hint num">
          {sessionTotal} {t('litresShort')}
        </span>
      </div>

      {alreadyToday.length === 0 ? (
        <div className="card muted center" style={{ padding: '18px 14px' }}>
          {t('noMilkYet')}
        </div>
      ) : (
        <div className="list-card">
          {alreadyToday.map((m) => {
            const animal = animals.find((a) => a.id === m.animalId)
            return (
              <div key={m.id} className="row">
                <div className="row-main">
                  <div className="row-title">
                    {m.animalId ? animal?.name || `#${animal?.tagNo}` : t('bulkTank')}
                  </div>
                  <div className="row-sub">
                    {m.fat ? `${t('fat')} ${m.fat}` : ''}
                    {m.fat && m.rate ? ' · ' : ''}
                    {m.rate ? `₹${m.rate}/${t('litresShort')}` : ''}
                    {m.soldTo ? ` · ${m.soldTo}` : ''}
                  </div>
                </div>
                <span className="row-amount">
                  {m.litres} {t('litresShort')}
                </span>
                {isOwner && (
                  <Link to={`/milk/${m.id}`} className="row-icon" aria-label={t('editMilk')} title={t('editMilk')}>
                    ✎
                  </Link>
                )}
              </div>
            )
          })}
        </div>
      )}

      <div style={{ marginTop: 16, display: 'flex', gap: 10 }}>
        <Link to="/" className="btn" style={{ flex: 1, textDecoration: 'none' }}>
          {t('back')}
        </Link>
        <button type="button" className="btn" style={{ flex: 1 }} onClick={() => nav('/reports')}>
          {t('reports')}
        </button>
      </div>
    </div>
  )
}

function defaultSession() {
  return new Date().getHours() < 14 ? 'morning' : 'evening'
}
