import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { ANIMAL_TYPES, INACTIVE_STATUSES, typeEmoji, typeLabelKey } from '../constants'
import { animalState, ageFromDob, needsAttention } from '../lib/animalState'
import { todayISO } from '../db'
import {
  Empty,
  MilkBadge,
  PregnancyBadge,
  Spinner,
  StateFlagBadges,
  StatusBadge,
} from '../components/UI'

export default function Animals() {
  const { t } = useApp()
  const { rows: animals, loading } = useCollection('animals')
  const [filter, setFilter] = useState('active')
  const today = todayISO()

  const filters = [
    { value: 'active', label: t('activeAnimals') },
    { value: 'attention', label: t('needsCare') },
    { value: 'lactating', label: t('lactating') },
    { value: 'pregnant', label: t('pregnant') },
    ...ANIMAL_TYPES.map((ty) => ({ value: `type:${ty.value}`, label: t(ty.labelKey) })),
    { value: 'inactive', label: `${t('statusSold')} / ${t('statusDied')}` },
  ]

  const shown = animals.filter((a) => {
    if (filter === 'active') return !INACTIVE_STATUSES.includes(a.status)
    if (filter === 'inactive') return INACTIVE_STATUSES.includes(a.status)
    if (filter === 'attention') return needsAttention(a, today)
    if (filter === 'lactating') return a.lactating === true && !INACTIVE_STATUSES.includes(a.status)
    if (filter === 'pregnant') return a.pregnant === true && !INACTIVE_STATUSES.includes(a.status)
    if (filter.startsWith('type:')) return a.type === filter.slice(5)
    return true
  })

  return (
    <div className="screen">
      <div className="section-title">
        <h2>
          {t('animals')}{' '}
          <span className="muted" style={{ fontWeight: 400 }}>
            ({shown.length})
          </span>
        </h2>
        <Link to="/animals/new" className="btn add">
          <span aria-hidden="true">+</span> {t('addAnimal')}
        </Link>
      </div>

      <div className="chips" role="group" aria-label={t('filterByStatus')}>
        {filters.map((f) => (
          <button
            key={f.value}
            type="button"
            className="chip"
            aria-pressed={filter === f.value}
            onClick={() => setFilter(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {loading ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <>
          <Empty emoji="🐄" text={t('noData')} />
          <Link to="/animals/new" className="btn add-wide" style={{ textDecoration: 'none' }}>
            <span aria-hidden="true">+</span> {t('addAnimal')}
          </Link>
        </>
      ) : (
        <div className="list-card">
          {shown.map((a) => {
            const state = animalState(a, today)
            const age = ageFromDob(a.dob, today)
            const mother = a.parentId ? animals.find((x) => x.id === a.parentId) : null
            const subtitleParts = [
              t(typeLabelKey(a)),
              a.tagNo ? `#${a.tagNo}` : '',
              a.breed || '',
              age ? t('ageYearsMonths', { y: age.years, m: age.months }) : '',
              mother ? `👩 ${mother.name || `#${mother.tagNo}`}` : '',
            ].filter(Boolean)

            return (
              <Link
                key={a.id}
                to={`/animals/${a.id}`}
                className="row"
                style={{ color: 'inherit', textDecoration: 'none' }}
              >
                <div
                  aria-hidden="true"
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 10,
                    background: 'var(--green-50)',
                    display: 'grid',
                    placeItems: 'center',
                    fontSize: '1.15rem',
                    flexShrink: 0,
                  }}
                >
                  {typeEmoji(a)}
                </div>
                <div className="row-main">
                  <div className="row-title">
                    <span className="row-label">{a.name || `#${a.tagNo || '—'}`}</span>
                    <StatusBadge status={a.status} />
                    <MilkBadge lactating={state.lactating} />
                    <PregnancyBadge pregnant={state.pregnant} />
                    <StateFlagBadges flags={state.flags} />
                  </div>
                  <div className="row-sub">{subtitleParts.join(' · ')}</div>
                </div>
                <span aria-hidden="true" style={{ color: 'var(--text-faint)' }}>
                  ›
                </span>
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
