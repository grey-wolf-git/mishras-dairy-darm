import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { SESSIONS, INACTIVE_STATUSES, typeEmoji, typeLabelKey } from '../constants'
import { milkingAnimals } from '../lib/animalState'
import { repo, todayISO, formatDate, formatMoney } from '../db'
import { BackButton, Segmented, useToast } from '../components/UI'
import { ChevronLeftIcon, ChevronRightIcon } from '../components/icons'

/**
 * Separate (per-animal) milk entry - one animal at a time.
 *
 * First pick the session (morning / evening). Then step through the milking
 * animals one by one: each animal gets a roomy card with big Litres and
 * Rate inputs and optional Fat / SNF. A strip of animal chips on top shows
 * progress (filled ones are ticked) and lets you jump to any animal.
 * Entries are kept in state keyed by animal, so moving back and forth never
 * loses data. Save bulk-inserts one milk record per filled animal.
 */
export default function MilkSeparate() {
  const { t, lang } = useApp()
  const { show } = useToast()
  const nav = useNavigate()
  const { rows: animals } = useCollection('animals')

  const [session, setSession] = useState(new Date().getHours() < 14 ? 'morning' : 'evening')
  const [index, setIndex] = useState(0)
  const [busy, setBusy] = useState(false)
  // Keyed by animalId: { litres, rate, fat, snf }
  const [entries, setEntries] = useState({})

  // Every animal still on the farm (lactating ones first): Separate entry
  // should never lock the user to the single lactating animal when the herd
  // flags are incomplete.
  const milking = useMemo(() => {
    const active = (animals || []).filter(
      (a) => !INACTIVE_STATUSES.includes(a.status) && a.type !== 'bull',
    )
    const lact = new Set(milkingAnimals(animals).map((a) => a.id))
    return [...active].sort((a, b) => Number(lact.has(b.id)) - Number(lact.has(a.id)))
  }, [animals])
  const current = milking[Math.min(index, Math.max(0, milking.length - 1))]

  const entryOf = (id) => entries[id] ?? { litres: '', rate: '', fat: '', snf: '', soldTo: '' }
  const setField = (id, field, value) =>
    setEntries((e) => ({ ...e, [id]: { ...entryOf(id), [field]: value } }))

  const filled = (id) => Number(entryOf(id).litres) > 0
  const filledList = milking.filter((a) => filled(a.id))
  const totalLitres = filledList.reduce((s, a) => s + Number(entryOf(a.id).litres || 0), 0)
  const totalAmount = filledList.reduce(
    (s, a) =>
      s +
      Math.round(Number(entryOf(a.id).litres || 0) * Number(entryOf(a.id).rate || 0)),
    0,
  )

  const save = async () => {
    if (busy || !filledList.length) return
    setBusy(true)
    try {
      const date = todayISO()
      for (const a of filledList) {
        const e = entryOf(a.id)
        const litres = Number(e.litres) || 0
        const rate = Number(e.rate) || 0
        await repo.add('milk', {
          date,
          session,
          animalId: a.id,
          litres,
          fat: Number(e.fat) || 0,
          snf: Number(e.snf) || 0,
          rate,
          amount: Math.round(litres * rate),
          sold: true,
          soldTo: String(e.soldTo || '').trim(),
        })
      }
      setEntries({})
      show(t('milkSaved'))
      nav('/milk')
    } catch (err) {
      console.error('[milk] bulk save failed', err)
      show(t('saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  if (!milking.length) {
    return (
      <div className="screen milk-separate-screen">
        <div className="section-title">
          <h2>
            <BackButton fallback="/milk" />
            {t('milkSeparate')}
          </h2>
        </div>
        <div className="card">
          <p className="muted">{t('noData')}</p>
        </div>
      </div>
    )
  }

  const e = entryOf(current.id)
  const isFilled = filled(current.id)
  const isLast = index >= milking.length - 1
  const amount =
    Number(e.litres) > 0 && Number(e.rate) > 0
      ? Math.round(Number(e.litres) * Number(e.rate))
      : 0
  const sessionLabel = session === 'morning' ? t('morning') : t('evening')

  return (
    <div className="screen milk-separate-screen">
      <div className="section-title">
        <h2>
          <BackButton fallback="/milk" />
          {t('milkSeparate')}
        </h2>
        <span className="hint">{formatDate(todayISO(), lang)}</span>
      </div>

      {/* Step 1: session */}
      <div className="card ms-session">
        <Segmented
          value={session}
          options={SESSIONS.map((s) => ({ value: s.value, label: t(s.labelKey) }))}
          onChange={setSession}
          label={t('session')}
        />
      </div>

      {/* Animal strip: tap to jump; tick shows which animals have an entry */}
      {milking.length > 1 && (
        <div className="ms-strip" role="tablist" aria-label={t('animals')}>
          {milking.map((a, i) => (
            <button
              key={a.id}
              type="button"
              role="tab"
              aria-selected={i === index}
              className={`ms-chip${i === index ? ' is-current' : ''}${
                filled(a.id) ? ' is-done' : ''
              }`}
              onClick={() => setIndex(i)}
            >
              <span className="ms-chip-emoji" aria-hidden="true">
                {a.photo ? <img src={a.photo} alt="" /> : typeEmoji(a)}
              </span>
              <span className="ms-chip-name">{a.name || `#${a.tagNo || '—'}`}</span>
              {filled(a.id) && <span className="ms-chip-tick" aria-hidden="true">✓</span>}
            </button>
          ))}
        </div>
      )}

      {/* Step 2: one animal at a time */}
      <div className="card ms-card">
        <div className="ms-head">
          <span className={`ms-avatar${current.photo ? ' has-photo' : ''}`}>
            {current.photo ? (
              <img src={current.photo} alt="" />
            ) : (
              <span aria-hidden="true">{typeEmoji(current)}</span>
            )}
          </span>
          <div className="ms-head-main">
            <div className="ms-name">{current.name || `#${current.tagNo || '—'}`}</div>
            <div className="ms-sub">
              {[current.tagNo ? `#${current.tagNo}` : '', t(typeLabelKey(current))]
                .filter(Boolean)
                .join(' · ')}
              {' · '}
              {sessionLabel}
            </div>
          </div>
          <span className="ms-step">
            {index + 1}/{milking.length}
          </span>
        </div>

        <div className="ms-grid">
          <label className="ms-field ms-field-main">
            <span>{t('litres')}</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              min="0"
              placeholder="0"
              value={e.litres}
              onChange={(ev) => setField(current.id, 'litres', ev.target.value)}
            />
          </label>
          <label className="ms-field ms-field-main">
            <span>{t('rate')}</span>
            <input
              type="number"
              inputMode="decimal"
              step="0.5"
              min="0"
              placeholder="0"
              value={e.rate}
              onChange={(ev) => setField(current.id, 'rate', ev.target.value)}
            />
          </label>
          <label className="ms-field">
            <span>
              {t('fat')} <em>{t('optional')}</em>
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              placeholder="—"
              value={e.fat}
              onChange={(ev) => setField(current.id, 'fat', ev.target.value)}
            />
          </label>
          <label className="ms-field">
            <span>
              {t('snf')} <em>{t('optional')}</em>
            </span>
            <input
              type="number"
              inputMode="decimal"
              step="0.1"
              placeholder="—"
              value={e.snf}
              onChange={(ev) => setField(current.id, 'snf', ev.target.value)}
            />
          </label>
          <label className="ms-field ms-field-wide">
            <span>
              {t('soldTo')} <em>{t('optional')}</em>
            </span>
            <input
              type="text"
              placeholder={t('optional')}
              value={e.soldTo}
              onChange={(ev) => setField(current.id, 'soldTo', ev.target.value)}
            />
          </label>
        </div>

        {amount > 0 && (
          <div className="ms-amount">
            <span>{t('amount')}</span>
            <strong>₹{formatMoney(amount)}</strong>
          </div>
        )}

        <div className="ms-nav">
          <button
            type="button"
            className="ms-nav-btn"
            disabled={index <= 0}
            onClick={() => setIndex((i) => Math.max(0, i - 1))}
          >
            <ChevronLeftIcon size={16} /> {t('back')}
          </button>
          {!isLast ? (
            <button
              type="button"
              className="ms-nav-btn ms-nav-next"
              onClick={() => setIndex((i) => Math.min(milking.length - 1, i + 1))}
            >
              {t('next')} <ChevronRightIcon size={16} />
            </button>
          ) : (
            <button
              type="button"
              className="ms-nav-btn ms-nav-next"
              onClick={() => setIndex(0)}
              disabled={index <= 0}
            >
              {t('back')}
            </button>
          )}
        </div>
      </div>

      {/* Save all filled entries */}
      <div className="ms-save-row">
        <span className="ms-summary">
          {filledList.length
            ? `${filledList.length} · ${Math.round(totalLitres * 10) / 10} ${t('litresShort')}${
                totalAmount > 0 ? ` · ₹${formatMoney(totalAmount)}` : ''
              }`
            : t('noEntryYet')}
        </span>
        <button
          type="button"
          className="btn primary ms-save"
          disabled={busy || !filledList.length}
          onClick={save}
        >
          {busy ? t('saving') : t('save')}
        </button>
      </div>
    </div>
  )
}
