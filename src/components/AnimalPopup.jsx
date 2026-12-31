import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { m } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { formatDate, formatMoney, todayISO } from '../db'
import { backdropVariants, sheetVariants } from '../lib/motion'
import { INACTIVE_STATUSES, genderLabelKey, typeEmoji, typeLabelKey } from '../constants'
import {
  ageFromDob,
  animalState,
  minusDays,
  nextDewormDate,
  nextHeatDate,
  predictCalvingDate,
} from '../lib/animalState'
import { CloseIcon, HealthIcon, PencilIcon } from './icons'
import { StateFlagBadges, StatusBadge } from './UI'

/**
 * The animal detail popup opened from a card on the Animals screen.
 *
 * A large sheet with the animal's photo (or its type glyph) filling the top
 * band, then today's state, the milk/cost numbers and every fact the record
 * holds. The card grid stays behind it; tapping the backdrop, the close button
 * or pressing Escape dismisses it. "Edit animal" leads to the full record.
 *
 * Rendered into document.body so the fixed shell's own stacking and overflow
 * can never clip it, and the backdrop sits above the bottom nav.
 */
export default function AnimalPopup({ animal, animals, milkRows, expenseRows, onClose }) {
  const { t, lang } = useApp()

  // Escape closes; while open the page behind must not scroll.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  const today = todayISO()
  const state = animalState(animal, today)
  const age = ageFromDob(animal.dob, today)
  const ageText = age ? t('ageYearsMonths', { y: age.years, m: age.months }) : ''
  const name = animal.name || `#${animal.tagNo || '—'}`

  const parent = animal.parentId
    ? (animals || []).find((x) => x.id === animal.parentId)
    : null
  const parentLabel = parent
    ? parent.name
      ? `${parent.name} (#${parent.tagNo || '—'})`
      : `#${parent.tagNo || '—'}`
    : ''

  const predictedCalving = animal.pregnantSince
    ? predictCalvingDate(animal.pregnantSince, animal.type)
    : ''
  const effectiveCalving = predictedCalving || animal.expectedCalvingDate || ''
  const dryOffDate = effectiveCalving ? minusDays(effectiveCalving, 60) : ''
  const nextHeat = nextHeatDate(animal.lastHeatDate)
  const nextDeworming = nextDewormDate(animal.lastDewormDate)

  const totalMilk = (milkRows || []).reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const ownExpense = (expenseRows || []).reduce((a, r) => a + (Number(r.amount) || 0), 0)

  // Small facts ride as white pills on the arch instead of a sub-line under
  // the name or rows in the facts card, so the body below keeps its room for
  // the state tiles and numbers. The tag is NOT here - it sits in the round
  // notch on the photo, the same as on the card, and is not repeated.
  const pills = [
    t(typeLabelKey(animal)),
    t(genderLabelKey(animal)),
    ageText,
  ].filter(Boolean)

  // Only facts that are actually filled in get a row, the same way the
  // record's overview slide builds them.
  const facts = [
    { label: t('dob'), value: animal.dob ? formatDate(animal.dob, lang) : '—' },
    ...(parentLabel ? [{ label: t('parent'), value: parentLabel }] : []),
    {
      label: t('acquiredHow'),
      value: animal.source === 'born' ? t('acquiredBorn') : t('acquiredBought'),
    },
    ...(animal.source !== 'born' && animal.purchasePrice !== '' && animal.purchasePrice != null
      ? [{ label: t('purchasePrice'), value: `₹${formatMoney(animal.purchasePrice)}` }]
      : []),
    ...(animal.purchaseDate
      ? [{ label: t('purchaseDate'), value: formatDate(animal.purchaseDate, lang) }]
      : []),
    ...(state.pregnant && animal.pregnantSince
      ? [{ label: t('pregnantSince'), value: formatDate(animal.pregnantSince, lang) }]
      : []),
    ...(state.pregnant && dryOffDate
      ? [{ label: t('dueForDryOff'), value: formatDate(dryOffDate, lang) }]
      : []),
    ...(animal.lastCalvingDate
      ? [{ label: t('lastCalving'), value: formatDate(animal.lastCalvingDate, lang) }]
      : []),
    ...(animal.lactationNo !== '' && animal.lactationNo != null
      ? [{ label: t('lactationNo'), value: String(animal.lactationNo) }]
      : []),
    ...(animal.aiDate
      ? [{ label: t('aiDate'), value: formatDate(animal.aiDate, lang) }]
      : []),
    ...(animal.aiBull ? [{ label: t('aiBull'), value: animal.aiBull }] : []),
    ...(Number(animal.aiCount) > 1
      ? [{ label: t('aiCount'), value: String(animal.aiCount) }]
      : []),
    ...(animal.lastHeatDate
      ? [
          { label: t('lastHeat'), value: formatDate(animal.lastHeatDate, lang) },
          ...(nextHeat ? [{ label: t('nextHeat'), value: formatDate(nextHeat, lang) }] : []),
        ]
      : []),
    ...(animal.lastDewormDate
      ? [
          { label: t('dewormedOn'), value: formatDate(animal.lastDewormDate, lang) },
          ...(nextDeworming
            ? [{ label: t('nextDeworm'), value: formatDate(nextDeworming, lang) }]
            : []),
        ]
      : []),
  ]

  // Repeat taps on the backdrop close, but a tap on the sheet itself does not.
  const onBackdrop = (e) => {
    if (e.target === e.currentTarget) onClose()
  }

  return createPortal(
    <m.div
      className="animal-popup-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={name}
      onClick={onBackdrop}
      variants={backdropVariants}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      <m.div className="animal-popup" variants={sheetVariants} initial="initial" animate="animate" exit="exit">
        {/* Top arch: same design language as the animal card - a green band
            with a curved bottom-right cut, the type and other small facts as
            white pills, and the blue edit / red close controls at the
            top-right. */}
        <div className="animal-popup-arch">
          <div className="animal-popup-chips">
            {pills.map((p, i) => (
              <span key={`${p}-${i}`} className="animal-popup-pill">
                {p}
              </span>
            ))}
          </div>
          <div className="animal-popup-corner">
            <Link
              to={`/animals/${animal.id}`}
              className="animal-popup-icon-btn is-edit"
              aria-label={t('editAnimal')}
              title={t('editAnimal')}
              onClick={onClose}
            >
              <PencilIcon size={17} />
            </Link>
            <button
              type="button"
              className="animal-popup-icon-btn is-close"
              aria-label={t('close')}
              title={t('close')}
              onClick={onClose}
            >
              <CloseIcon size={18} />
            </button>
          </div>
        </div>

        {/* Round photo / type glyph overlapping the arch, like the card. */}
        <div className={`animal-popup-avatar${animal.photo ? ' has-photo' : ''}`}>
          {animal.photo ? (
            <img src={animal.photo} alt={name} />
          ) : (
            <span className="animal-popup-emoji" aria-hidden="true">
              {typeEmoji(animal)}
            </span>
          )}
          <span
            className={`animal-card-status is-${animal.status || 'healthy'}`}
            aria-hidden="true"
          />
          {animal.tagNo && (
            <span className="animal-popup-tag" aria-label={String(animal.tagNo)}>
              {animal.tagNo}
            </span>
          )}
        </div>

        <div className="animal-popup-body">
          <div className="animal-popup-head">
            <h2 className="animal-popup-name">{name}</h2>
          </div>

          <div className="animal-popup-badges">
            <StatusBadge status={animal.status} />
            <StateFlagBadges flags={state.flags} />
            {INACTIVE_STATUSES.includes(animal.status) && (
              <span className="badge sold">
                {t(animal.status === 'sold' ? 'statusSold' : 'statusDied')}
              </span>
            )}
          </div>

          {animal.statusNote && (
            <div className="animal-note">
              <HealthIcon size={15} />
              <span>{animal.statusNote}</span>
            </div>
          )}

          {/* Today's state, one tile each: milk, breeding and, when the animal
              is pregnant, the predicted delivery. Breed is a separate fact, so
              it sits on its own line above rather than in this strip - the
              strip's grid is 2 or 3 columns and a fourth tile would wrap. */}
          {animal.breed && (
            <div className="animal-breed-strip">
              <div className="status-tile is-breed">
                <span className="status-tile-label">{t('breed')}</span>
                <strong className="status-tile-value">{animal.breed}</strong>
              </div>
            </div>
          )}

          <div className={`animal-status-strip${state.pregnant ? ' is-three' : ''}`}>
            <div className={`status-tile ${state.lactating ? 'is-milk' : 'is-dry'}`}>
              <span className="status-tile-label">{t('milkState')}</span>
              <strong className="status-tile-value">
                {state.lactating ? t('lactating') : t('notLactating')}
              </strong>
            </div>
            <div className={`status-tile ${state.pregnant ? 'is-pregnant' : 'is-open'}`}>
              <span className="status-tile-label">{t('breedingState')}</span>
              <strong className="status-tile-value">
                {state.pregnant ? t('pregnant') : t('notPregnant')}
              </strong>
            </div>
            {state.pregnant && effectiveCalving && (
              <div className="status-tile is-pregnant">
                <span className="status-tile-label">{t('predictedCalving')}</span>
                <strong className="status-tile-value">
                  {formatDate(effectiveCalving, lang)}
                </strong>
                {state.daysToCalving != null && state.daysToCalving >= 0 && (
                  <span className="status-tile-sub">
                    {state.daysToCalving} {t('daysToCalving')}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="stat-grid">
            <div className="stat green">
              <div className="stat-label">{t('lifetimeMilk')}</div>
              <div className="stat-value">
                {totalMilk.toFixed(1)} <small>{t('litresShort')}</small>
              </div>
            </div>
            <div className="stat amber">
              <div className="stat-label">{t('costOfKeeping')}</div>
              <div className="stat-value">₹{formatMoney(ownExpense)}</div>
            </div>
          </div>

          <section className="card overview-card">
            <h3 className="overview-card-title">{t('moreInfo')}</h3>
            <dl className="fact-list">
              {facts.map((f) => (
                <div className="fact-row" key={f.label}>
                  <dt>{f.label}</dt>
                  <dd>{f.value}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>

      </m.div>
    </m.div>,
    document.body,
  )
}
