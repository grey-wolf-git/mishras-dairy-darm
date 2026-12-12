import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection, useMilkInRange } from '../hooks/useCollection'
import { formatDate, formatMoney } from '../db'
import { Empty, Spinner } from '../components/UI'
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  MilkIcon,
  PencilIcon,
  PlusIcon,
  SearchIcon,
} from '../components/icons'
import DateRange from '../components/DateRange'

/**
 * Browse and search recorded milk by date.
 *
 * The daily entry screen only shows today, which left older entries
 * unreachable - a mistake made last week could not be corrected. This screen
 * lists any period and lets an owner open an entry to edit it.
 *
 * Reads are kept bounded: a day, a month or a year, never the whole history.
 */
export default function MilkRecords() {
  const { t, lang } = useApp()
  const { isOwner } = useAuth()

  // Same date-range control as Hisab and Reports.
  const [span, setSpan] = useState(() => {
    const n = new Date()
    const pad = (v) => String(v).padStart(2, '0')
    const first = `${n.getFullYear()}-01-01`
    const today = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`
    return { key: 'thisYear', from: first, to: today }
  })
  const [search, setSearch] = useState('')
  const [animalFilter, setAnimalFilter] = useState('all')
  // Four records per page keeps the list inside one screen.
  const PAGE_SIZE = 4
  const [page, setPage] = useState(0)

  const bounds = useMemo(() => [span.from, span.to], [span])

  const { rows: milk, loading } = useMilkInRange(bounds)
  const { rows: animals } = useCollection('animals')

  const animalName = (id) => {
    if (!id) return t('bulkTank')
    const a = animals.find((x) => x.id === id)
    return a ? a.name || `#${a.tagNo}` : t('bulkTank')
  }

  // Filter by animal, then by the search text (name, tag, buyer or amount).
  const q = search.trim().toLowerCase()
  const shown = milk
    .filter((m) => (animalFilter === 'all' ? true : (m.animalId ?? 'bulk') === animalFilter))
    .filter((m) => {
      if (!q) return true
      const hay = [
        animalName(m.animalId),
        m.soldTo || '',
        String(m.litres),
        String(m.amount),
        formatDate(m.date, lang),
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
    .sort((a, b) => String(b.date).localeCompare(String(a.date)))

  const totalLitres = shown.reduce((a, r) => a + (Number(r.litres) || 0), 0)
  const totalAmount = shown.reduce((a, r) => a + (Number(r.amount) || 0), 0)

  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = shown.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('milkRecords')}</h2>
        <Link to="/milk" className="btn add">
          <PlusIcon size={15} /> {t('quickAddMilk')}
        </Link>
      </div>

      <DateRange value={span} onChange={setSpan} />

      {/* filters */}
      <div className="field-row">
        <div className="field">
          <label>{t('whichAnimal')}</label>
          <select value={animalFilter} onChange={(e) => setAnimalFilter(e.target.value)}>
            <option value="all">{t('allAnimals')}</option>
            <option value="bulk">{t('bulkTank')}</option>
            {animals.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name ? `${a.name} (#${a.tagNo})` : `#${a.tagNo || '—'}`}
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
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t('searchMilkPlaceholder')}
              aria-label={t('search')}
            />
          </div>
        </div>
      </div>

      {/* totals for what is currently shown */}
      <div className="total-strip">
        <span>
          <MilkIcon size={15} /> {t('totalMilk')}:{' '}
          <strong className="num">{totalLitres} {t('litresShort')}</strong>
        </span>
        <span>{t('amount')}: <strong className="num">₹{formatMoney(totalAmount)}</strong></span>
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
        <Empty icon={MilkIcon} text={q || animalFilter !== 'all' ? t('noMatch') : t('noData')} />
      ) : (
        <div className="list-card">
          {pageRows.map((m) => (
            <div key={m.id} className="row">
              <div className="row-main">
                <div className="row-title">
                  <span className="row-label">{animalName(m.animalId)}</span>
                  <span className="badge type">{t(m.session === 'morning' ? 'morning' : 'evening')}</span>
                </div>
                <div className="row-sub">
                  {formatDate(m.date, lang)}
                  {m.fat ? ` · ${t('fat')} ${m.fat}` : ''}
                  {m.rate ? ` · ₹${m.rate}/${t('litresShort')}` : ''}
                  {m.soldTo ? ` · ${m.soldTo}` : ''}
                </div>
              </div>
              <span className="row-amount">{m.litres} {t('litresShort')}</span>
              {isOwner ? (
                <Link to={`/milk/${m.id}`} className="row-icon" aria-label={t('editMilk')} title={t('editMilk')}>
                  <PencilIcon size={17} />
                </Link>
              ) : null}
            </div>
          ))}
        </div>
      )}

      <p className="muted" style={{ marginTop: 12, fontSize: '0.76rem', textAlign: 'center' }}>
        {isOwner ? t('tapEditHint') : t('onlyOwnerEdit')}
      </p>
    </div>
  )
}
