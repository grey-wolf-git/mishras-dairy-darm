import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { useCollection } from '../hooks/useCollection'
import { formatMoney, todayISO } from '../db'
import {
  ANIMAL_GENDERS,
  ANIMAL_TYPES,
  INACTIVE_STATUSES,
  genderLabelKey,
  typeEmoji,
  typeLabelKey,
} from '../constants'
import { needsAttention } from '../lib/animalState'
import { PlusIcon, SearchIcon } from '../components/icons'
import AnimalPopup from '../components/AnimalPopup'
import { Empty, Pager, SkeletonAnimalGrid } from '../components/UI'

export default function Animals() {
  const { t } = useApp()
  const { rows: animals, loading } = useCollection('animals')
  // Several filters can be on at once, and every one of them must match, so
  // "lactating" + "pregnant" finds animals that are both. An empty list means
  // the whole herd - active and inactive together - which is why the old
  // single-choice "Active animals" default is gone: it silently hid sold and
  // dead animals from every other filter.
  const [filters, setFilters] = useState([])
  const [searchBy, setSearchBy] = useState('all')
  const [searchValue, setSearchValue] = useState('')
  const [page, setPage] = useState(0)
  // The card whose detail popup is open, or null.
  const [selectedId, setSelectedId] = useState(null)
  const today = todayISO()

  const selected = selectedId ? animals.find((a) => a.id === selectedId) : null

  // Milk and expenses only for the animal being looked at in the popup - the
  // list itself never needs them.
  const scope = [['animalId', '==', selected?.id ?? '__none__']]
  const { rows: popupMilk } = useCollection('milk', { where: scope })
  const { rows: popupExpenses } = useCollection('expenses', { where: scope })

  // Nine cards per page: three rows of three at every phone width, so the
  // grid never reflows into a ragged half-row and the pager always moves by
  // whole screens of cards.
  const PAGE_SIZE = 9

  // Each chip narrows the list on its own; tapping two combines them. Only
  // the options that cannot overlap replace each other: an animal cannot be
  // both sold and dead, nor both a cow and a buffalo, so picking a different
  // chip in those groups swaps the old one instead of showing an empty grid.
  // Lactating and pregnant are independent facts - an animal can be both - so
  // they stack, and every other chip stacks with them too.
  const FILTER_GROUPS = [
    {
      key: 'state',
      label: t('filterLabel'),
      options: [
        { value: 'active', label: t('activeAnimals') },
        { value: 'attention', label: t('filterAttention') },
        { value: 'inactive', label: t('filterInactive') },
      ],
    },
    {
      key: 'milk',
      label: t('milkState'),
      options: [
        { value: 'lactating', label: t('lactating') },
        { value: 'pregnant', label: t('pregnant') },
      ],
      multi: true,
    },
    {
      key: 'type',
      label: t('animalType'),
      options: ANIMAL_TYPES.map((ty) => ({ value: `type:${ty.value}`, label: t(ty.labelKey) })),
    },
    {
      key: 'gender',
      label: t('gender'),
      options: ANIMAL_GENDERS.map((g) => ({
        value: `gender:${g.value}`,
        label: t(g.labelKey),
      })),
    },
  ]
  const groupOf = (value) => {
    const g = FILTER_GROUPS.find((grp) => grp.options.some((o) => o.value === value))
    return g && !g.multi ? g.key : null
  }

  const toggleFilter = (value) => {
    setPage(0)
    setFilters((cur) => {
      if (cur.includes(value)) return cur.filter((v) => v !== value)
      const group = groupOf(value)
      return [...(group ? cur.filter((v) => groupOf(v) !== group) : cur), value]
    })
  }

  const matchesFilter = (a, value) => {
    if (value === 'active') return !INACTIVE_STATUSES.includes(a.status)
    if (value === 'inactive') return INACTIVE_STATUSES.includes(a.status)
    if (value === 'attention') return needsAttention(a, today)
    if (value === 'lactating') return a.lactating === true && !INACTIVE_STATUSES.includes(a.status)
    if (value === 'pregnant') return a.pregnant === true && !INACTIVE_STATUSES.includes(a.status)
    if (value.startsWith('type:')) return a.type === value.slice(5)
    if (value.startsWith('gender:')) return genderLabelKey(a) === value.slice(7)
    return true
  }

  const byFilter = animals.filter((a) => filters.every((v) => matchesFilter(a, v)))

  // Search covers only the chosen field: name, tag, type or gender. For type
  // and gender the second control is a picker (Cow / Buffalo, Male / Female)
  // rather than free text, so there is nothing to misspell. "Name + Tag" is
  // the default so a single box still finds an animal by whichever one the
  // user remembers.
  const q = searchValue.trim().toLowerCase()
  // Cards run in tag order (the animal's id), lowest first. A tag is often
  // typed as text, so compare it as a number when both are numeric ("9"
  // before "101"); anything without a tag sits at the end, by name.
  const byTag = (a, b) => {
    const at = String(a.tagNo ?? '').trim()
    const bt = String(b.tagNo ?? '').trim()
    if (!at && !bt) return String(a.name || '').localeCompare(String(b.name || ''))
    if (!at) return 1
    if (!bt) return -1
    const an = Number(at)
    const bn = Number(bt)
    if (!Number.isNaN(an) && !Number.isNaN(bn) && an !== bn) return an - bn
    return at.localeCompare(bt, undefined, { numeric: true })
  }

  const shown = byFilter
    .filter((a) => {
      if (!q) return true
      if (searchBy === 'type') return typeLabelKey(a) === q
      if (searchBy === 'gender') return genderLabelKey(a) === q
      if (searchBy === 'name') return String(a.name || '').toLowerCase().includes(q)
      if (searchBy === 'tag') return String(a.tagNo || '').toLowerCase().includes(q)
      return [a.name, a.tagNo]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q)
    })
    .sort(byTag)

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
  const changeSearch = (v) => {
    setSearchValue(v)
    setPage(0)
  }
  const changeSearchBy = (v) => {
    setSearchBy(v)
    setSearchValue('')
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

      <div className="animal-filters">
        {FILTER_GROUPS.map((g) => (
          <div
            key={g.key}
            className="animal-filter-group"
            role="group"
            aria-label={g.label}
          >
            <div className="chips animal-filter-chips">
              {g.options.map((o) => (
                <button
                  key={o.value}
                  type="button"
                  className="chip"
                  aria-pressed={filters.includes(o.value)}
                  onClick={() => toggleFilter(o.value)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>
        ))}
        {filters.length > 0 && (
          <button
            type="button"
            className="animal-filters-clear"
            onClick={() => {
              setFilters([])
              setPage(0)
            }}
          >
            {t('filterClear')}
          </button>
        )}
      </div>

      <div className="animal-search-row">
        <div className="field animal-search-by">
          <label>{t('searchBy')}</label>
          <select value={searchBy} onChange={(e) => changeSearchBy(e.target.value)}>
            <option value="all">{t('searchByName')} + {t('searchByTag')}</option>
            <option value="name">{t('searchByName')}</option>
            <option value="tag">{t('searchByTag')}</option>
            <option value="type">{t('searchByType')}</option>
            <option value="gender">{t('searchByGender')}</option>
          </select>
        </div>
        <div className="field animal-search-q">
          <label>{t('search')}</label>
          {searchBy === 'type' ? (
            <select value={searchValue} onChange={(e) => changeSearch(e.target.value)}>
              <option value="">{t('all')}</option>
              {ANIMAL_TYPES.map((ty) => (
                <option key={ty.value} value={ty.value}>
                  {t(ty.labelKey)}
                </option>
              ))}
            </select>
          ) : searchBy === 'gender' ? (
            <select value={searchValue} onChange={(e) => changeSearch(e.target.value)}>
              <option value="">{t('all')}</option>
              {ANIMAL_GENDERS.map((g) => (
                <option key={g.value} value={g.value}>
                  {t(g.labelKey)}
                </option>
              ))}
            </select>
          ) : (
            <div className="input-search">
              <span className="input-search-icon" aria-hidden="true">
                <SearchIcon size={16} />
              </span>
              <input
                type="search"
                value={searchValue}
                onChange={(e) => changeSearch(e.target.value)}
                placeholder={
                  searchBy === 'name'
                    ? t('animalName')
                    : searchBy === 'tag'
                      ? t('tagNo')
                      : `${t('animalName')} / ${t('tagNo')}`
                }
                aria-label={t('search')}
              />
            </div>
          )}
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
        <SkeletonAnimalGrid />
      ) : shown.length === 0 ? (
        <>
          <Empty emoji="🐄" text={q || filters.length ? t('noMatch') : t('noData')} />
          {!q && !filters.length && (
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
            const name = a.name || `#${a.tagNo || '—'}`
            // The card's band tint follows the animal's health status:
            // green = healthy, amber = needs care, red = died, blue = sold.
            const statusTone =
              a.status === 'needs_care'
                ? 'care'
                : a.status === 'died'
                  ? 'died'
                  : a.status === 'sold'
                    ? 'sold'
                    : a.status === 'ill'
                      ? 'ill'
                      : 'healthy'

            return (
              <button
                key={a.id}
                type="button"
                className={`animal-card tone-${statusTone}`}
                title={name}
                aria-label={name}
                onClick={() => setSelectedId(a.id)}
              >
                {/* Coloured top arch: state chip on the left, the animal's
                    id (tag) as a small white notch circle on the right. */}
                <span className="animal-card-top">
                  <span className="animal-card-chip">{t(typeLabelKey(a))}</span>
                  {a.tagNo && (
                    <span className="animal-card-id" aria-label={String(a.tagNo)}>
                      {a.tagNo}
                    </span>
                  )}
                </span>

                {/* Round photo overlapping the arch, like the reference */}
                <span className={`animal-card-avatar${a.photo ? ' has-photo' : ''}`}>
                  {a.photo ? (
                    <img src={a.photo} alt="" />
                  ) : (
                    <span className="animal-card-emoji" aria-hidden="true">
                      {typeEmoji(a)}
                    </span>
                  )}
                  <span
                    className={`animal-card-status is-${a.status || 'healthy'}`}
                    aria-hidden="true"
                  />
                </span>

                <span className="animal-card-body">
                  <span className="animal-card-name">{name}</span>
                  <span className={`animal-card-statusline is-${a.status || 'healthy'}`}>
                    <span className="animal-card-statusdot" aria-hidden="true" />
                    <span className="animal-card-statustext">
                      {t(
                        a.status === 'ill'
                          ? 'statusIll'
                          : a.status === 'needs_care'
                            ? 'statusNeedsCare'
                            : a.status === 'sold'
                              ? 'statusSold'
                              : a.status === 'died'
                                ? 'statusDied'
                                : 'statusHealthy',
                      )}
                    </span>
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      )}

      <AnimatePresence>
        {selected && (
          <AnimalPopup
            key={selected.id}
            animal={selected}
            animals={animals}
            milkRows={popupMilk}
            expenseRows={popupExpenses}
            onClose={() => setSelectedId(null)}
          />
        )}
      </AnimatePresence>
    </div>
  )
}
