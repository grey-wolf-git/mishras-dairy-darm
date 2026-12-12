import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { ANIMAL_TYPES, INACTIVE_STATUSES, typeEmoji, typeLabelKey } from '../constants'
import { animalState, ageFromDob, needsAttention } from '../lib/animalState'
import { todayISO } from '../db'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MotherIcon,
  PlusIcon,
  SearchIcon,
} from '../components/icons'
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
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const today = todayISO()

  // Four rows per page, so the list never needs a vertical scroll.
  const PAGE_SIZE = 4

  // One dropdown replaces the scrollable chip row - it holds every option and
  // stays readable however many animals there are.
  const filters = [
    { value: 'active', label: t('activeAnimals') },
    { value: 'attention', label: t('needsCare') },
    { value: 'lactating', label: t('lactating') },
    { value: 'pregnant', label: t('pregnant') },
    ...ANIMAL_TYPES.map((ty) => ({ value: `type:${ty.value}`, label: t(ty.labelKey) })),
    { value: 'inactive', label: `${t('statusSold')} / ${t('statusDied')}` },
  ]

  const byFilter = animals.filter((a) => {
    if (filter === 'active') return !INACTIVE_STATUSES.includes(a.status)
    if (filter === 'inactive') return INACTIVE_STATUSES.includes(a.status)
    if (filter === 'attention') return needsAttention(a, today)
    if (filter === 'lactating') return a.lactating === true && !INACTIVE_STATUSES.includes(a.status)
    if (filter === 'pregnant') return a.pregnant === true && !INACTIVE_STATUSES.includes(a.status)
    if (filter.startsWith('type:')) return a.type === filter.slice(5)
    return true
  })

  // Free-text search over name, tag, breed and type.
  const q = search.trim().toLowerCase()
  const shown = q
    ? byFilter.filter((a) =>
        [a.name, a.tagNo, a.breed, t(typeLabelKey(a))]
          .filter(Boolean)
          .join(' ')
          .toLowerCase()
          .includes(q),
      )
    : byFilter

  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = shown.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  // Any filter or search change starts again from the first page.
  const changeFilter = (v) => {
    setFilter(v)
    setPage(0)
  }
  const changeSearch = (v) => {
    setSearch(v)
    setPage(0)
  }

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
          <PlusIcon size={15} /> {t('addAnimal')}
        </Link>
      </div>

      <div className="field-row">
        <div className="field">
          <label>{t('filterByStatus')}</label>
          <select value={filter} onChange={(e) => changeFilter(e.target.value)}>
            {filters.map((f) => (
              <option key={f.value} value={f.value}>
                {f.label}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label>{t('search')}</label>
          <div className="input-search">
            <span className="input-search-icon" aria-hidden="true">
              <SearchIcon size={16} />
            </span>
            <input
              type="search"
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder={t('searchAnimalPlaceholder')}
              aria-label={t('search')}
            />
          </div>
        </div>
      </div>

      {pageCount > 1 && (
        <div className="pager">
          <button
            type="button"
            className="pager-btn"
            disabled={safePage === 0}
            onClick={() => setPage((v) => Math.max(0, v - 1))}
            aria-label={t('previous')}
          >
            <ChevronLeftIcon size={17} />
          </button>
          <div className="pager-dots">
            {Array.from({ length: pageCount }, (_, i) => (
              <button
                key={i}
                type="button"
                className="pager-dot"
                aria-current={i === safePage ? 'true' : undefined}
                aria-label={`${t('page')} ${i + 1}`}
                onClick={() => setPage(i)}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="pager-btn"
            disabled={safePage >= pageCount - 1}
            onClick={() => setPage((v) => Math.min(pageCount - 1, v + 1))}
            aria-label={t('next')}
          >
            <ChevronRightIcon size={17} />
          </button>
        </div>
      )}

      {loading ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <>
          <Empty emoji="🐄" text={q ? t('noMatch') : t('noData')} />
          {!q && (
            <Link to="/animals/new" className="btn add-wide" style={{ textDecoration: 'none' }}>
              <PlusIcon size={16} /> {t('addAnimal')}
            </Link>
          )}
        </>
      ) : (
        <div className="list-card">
          {pageRows.map((a) => {
            const state = animalState(a, today)
            const age = ageFromDob(a.dob, today)
            const mother = a.parentId ? animals.find((x) => x.id === a.parentId) : null
            const subtitleParts = [
              t(typeLabelKey(a)),
              a.tagNo ? `#${a.tagNo}` : '',
              a.breed || '',
              age ? t('ageYearsMonths', { y: age.years, m: age.months }) : '',
            ].filter(Boolean)

            return (
              <Link
                key={a.id}
                to={`/animals/${a.id}`}
                className="row"
                style={{ color: 'inherit', textDecoration: 'none' }}
              >
                <span className="row-avatar row-avatar-emoji" aria-hidden="true">
                  {typeEmoji(a)}
                </span>
                <div className="row-main">
                  <div className="row-title">
                    <span className="row-label">{a.name || `#${a.tagNo || '—'}`}</span>
                    <StatusBadge status={a.status} />
                    <MilkBadge lactating={state.lactating} />
                    <PregnancyBadge pregnant={state.pregnant} />
                    <StateFlagBadges flags={state.flags} />
                  </div>
                  <div className="row-sub">
                    {subtitleParts.join(' · ')}
                    {mother && (
                      <>
                        {' · '}
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                          <MotherIcon size={12} />
                          {mother.name || `#${mother.tagNo}`}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <ChevronRightIcon
                  size={16}
                  style={{ color: 'var(--text-faint)', flex: '0 0 auto' }}
                />
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
