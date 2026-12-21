import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { formatMoney, todayISO } from '../db'
import { ANIMAL_TYPES, INACTIVE_STATUSES, typeEmoji, typeLabelKey } from '../constants'
import { animalState, ageFromDob, needsAttention } from '../lib/animalState'
import { MilkIcon, MotherIcon, PlusIcon, SearchIcon } from '../components/icons'
import {
  Empty,
  Pager,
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

  // Nine cards per page: three rows of three at every phone width, so the
  // grid never reflows into a ragged half-row and the pager always moves by
  // whole screens of cards.
  const PAGE_SIZE = 9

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

  // What the herd cost to buy, summed from the list already in memory. Animals
  // born on the farm have no purchasePrice, so they add nothing. Shown against
  // the whole herd, not the filtered page - it is a total, not a page sum.
  const totalPurchase = animals.reduce(
    (t, a) => t + (Number(a.purchasePrice) || 0),
    0,
  )

  // Any filter or search change starts again from the first page.
  const changeFilter = (v) => {
    setFilter(v)
    setPage(0)
  }
  const changeSearch = (v) => {
    setSearch(v)
    setPage(0)
  }

  // Swipe the grid left/right to move between pages, the way the phone pages
  // a carousel. Horizontal-only, so a vertical drag still scrolls the page.
  const touch = useRef(null)
  const onTouchStart = (e) => {
    const p = e.touches[0]
    touch.current = { x: p.clientX, y: p.clientY }
  }
  const onTouchEnd = (e) => {
    const start = touch.current
    touch.current = null
    if (!start) return
    const p = e.changedTouches[0]
    const dx = p.clientX - start.x
    const dy = p.clientY - start.y
    if (Math.abs(dx) < 48 || Math.abs(dx) < Math.abs(dy)) return
    if (dx < 0) setPage((n) => Math.min(pageCount - 1, n + 1))
    else setPage((n) => Math.max(0, n - 1))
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

      {totalPurchase > 0 && (
        <div className="total-strip">
          <span>
            <span className="emoji-glyph emoji-glyph-sm" aria-hidden="true">
              🐄
            </span>
            {t('totalPurchaseCost')}
          </span>
          <strong className="num">₹{formatMoney(totalPurchase)}</strong>
        </div>
      )}

      <Pager page={safePage} pageCount={pageCount} onChange={setPage} label={t('animals')} />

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
        <div
          className="animal-grid"
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        >
          {pageRows.map((a) => {
            const state = animalState(a, today)
            const age = ageFromDob(a.dob, today)
            const mother = a.parentId ? animals.find((x) => x.id === a.parentId) : null
            const ageText = age ? t('ageYearsMonths', { y: age.years, m: age.months }) : ''

            return (
              <Link
                key={a.id}
                to={`/animals/${a.id}`}
                className="animal-card"
                title={a.name || `#${a.tagNo || '—'}`}
              >
                {/* First row: who the animal is — name, age and type. */}
                <div className="animal-card-identity">
                  {a.photo ? (
                    <img className="animal-card-photo" src={a.photo} alt="" />
                  ) : (
                    <span className="animal-card-emoji" aria-hidden="true">
                      {typeEmoji(a)}
                    </span>
                  )}
                  <span className="animal-card-name">{a.name || `#${a.tagNo || '—'}`}</span>
                </div>
                <div className="animal-card-facts">
                  {ageText && <span>{ageText}</span>}
                  <span>{t(typeLabelKey(a))}</span>
                </div>

                {/* Second row onward: where it stands right now. */}
                <div className="animal-card-badges">
                  <StatusBadge status={a.status} />
                  {state.lactating && (
                    <span className="badge lactating">
                      <MilkIcon size={12} />
                      {t('lactating')}
                    </span>
                  )}
                  {state.pregnant && <span className="badge pregnant">{t('pregnant')}</span>}
                  <StateFlagBadges flags={state.flags} />
                </div>

                {mother && (
                  <div className="animal-card-mother">
                    <MotherIcon size={12} />
                    {mother.name || `#${mother.tagNo}`}
                  </div>
                )}
              </Link>
            )
          })}
        </div>
      )}
    </div>
  )
}
