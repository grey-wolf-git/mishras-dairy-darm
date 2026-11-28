import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { ANIMAL_TYPES, INACTIVE_STATUSES, labelFor } from '../constants'
import { Empty, Spinner, StatusBadge } from '../components/UI'

export default function Animals() {
  const { t } = useApp()
  const { rows: animals, loading } = useCollection('animals')
  const [filter, setFilter] = useState('active')

  const filters = [
    { value: 'active', label: t('activeAnimals') },
    { value: 'needs_care', label: t('needsCare') },
    ...ANIMAL_TYPES.map((ty) => ({ value: `type:${ty.value}`, label: t(ty.labelKey) })),
    { value: 'inactive', label: `${t('statusSold')} / ${t('statusDied')}` },
  ]

  const shown = animals.filter((a) => {
    if (filter === 'active') return !INACTIVE_STATUSES.includes(a.status)
    if (filter === 'inactive') return INACTIVE_STATUSES.includes(a.status)
    if (filter === 'needs_care') return a.status === 'ill' || a.status === 'needs_care'
    if (filter.startsWith('type:')) return a.type === filter.slice(5)
    return true
  })

  const grouped = shown

  return (
    <div className="screen">
      <div className="section-title">
        <h2>
          {t('animals')}{' '}
          <span className="muted" style={{ fontWeight: 400 }}>
            ({shown.length})
          </span>
        </h2>
        <Link to="/animals/new" className="btn ghost">
          + {t('addAnimal')}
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
      ) : grouped.length === 0 ? (
        <>
          <Empty emoji="🐄" text={t('noData')} />
          <Link to="/animals/new" className="btn primary" style={{ textDecoration: 'none' }}>
            {t('addAnimal')}
          </Link>
        </>
      ) : (
        <div className="list-card">
          {grouped.map((a) => (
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
                {a.type === 'buffalo' ? '🐃' : a.type === 'cow' ? '🐄' : '🐮'}
              </div>
              <div className="row-main">
                <div className="row-title">
                  {a.name || `#${a.tagNo || '—'}`}
                  <StatusBadge status={a.status} />
                </div>
                <div className="row-sub">
                  {labelFor(ANIMAL_TYPES, a.type, t)}
                  {a.tagNo ? ` · #${a.tagNo}` : ''}
                  {a.breed ? ` · ${a.breed}` : ''}
                </div>
              </div>
              <span aria-hidden="true" style={{ color: 'var(--text-faint)' }}>›</span>
            </Link>
          ))}
        </div>
      )}

    </div>
  )
}
