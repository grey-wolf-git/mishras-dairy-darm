import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection, useMilkInRange } from '../hooks/useCollection'
import { formatDate, formatMoney } from '../db'
import { BackButton, Empty, Pager, SkeletonRows } from '../components/UI'
import { MilkIcon, PencilIcon, PlusIcon, SearchIcon } from '../components/icons'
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

  // Read before the date range below, which seeds itself from it.
  const [params] = useSearchParams()

  // Same date-range control as Hisab and Reports.
  const [span, setSpan] = useState(() => {
    const n = new Date()
    const pad = (v) => String(v).padStart(2, '0')
    const first = `${n.getFullYear()}-01-01`
    const today = `${n.getFullYear()}-${pad(n.getMonth() + 1)}-${pad(n.getDate())}`
    // Home's "today's milk" tile links here with ?range=today, so the page
    // opens on today rather than on the whole year: the tile answers a
    // question about today, and opening a year of records to find it would
    // mean paging to page 1 of 40. The date control still changes it.
    if (params.get('range') === 'today') {
      return { key: 'today', from: today, to: today }
    }
    return { key: 'thisYear', from: first, to: today }
  })
  const [search, setSearch] = useState('')
  // The animal's page links here with ?animal=<id> to show just that animal's
  // records. Seeded from the URL so the filter is already applied on arrival,
  // and the dropdown still lets it be changed.
  const [animalFilter, setAnimalFilter] = useState(() => params.get('animal') || 'all')
  // Eight compact records per page: the list shares the leftover height and
  // rows stay one-line, so a full page fits inside one screen.
  const PAGE_SIZE = 8
  const [page, setPage] = useState(0)

  // Any filter or search change starts again from the first page, otherwise
  // page 3 of the previous filter could leave the list looking empty.
  const changeAnimal = (v) => {
    setAnimalFilter(v)
    setPage(0)
  }
  const changeSearch = (v) => {
    setSearch(v)
    setPage(0)
  }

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

  // Rounded to a tenth of a litre. Litres are recorded to one decimal, but
  // adding 0.1 + 0.2 in binary floating point gives 0.30000000000000004, and
  // over 300 records that noise reached the strip as "1234.1000000000001".
  const totalLitres =
    Math.round(shown.reduce((a, r) => a + (Number(r.litres) || 0), 0) * 10) / 10
  const totalAmount = shown.reduce((a, r) => a + (Number(r.amount) || 0), 0)

  const pageCount = Math.max(1, Math.ceil(shown.length / PAGE_SIZE))
  const safePage = Math.min(page, pageCount - 1)
  const pageRows = shown.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE)

  return (
    <div className="screen records-screen">
      <div className="section-title">
        <h2>
          <BackButton fallback="/milk" />
          {t('milkRecords')}
        </h2>
        <Link to="/milk" className="btn add">
          <PlusIcon size={15} /> {t('quickAddMilk')}
        </Link>
      </div>

      <DateRange value={span} onChange={setSpan} />

      {/* filters */}
      <div className="field-row">
        <div className="field">
          <label>{t('whichAnimal')}</label>
          <select value={animalFilter} onChange={(e) => changeAnimal(e.target.value)}>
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
              onChange={(e) => changeSearch(e.target.value)}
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

      <Pager page={safePage} pageCount={pageCount} onChange={setPage} label={t('milkRecords')} />

      {loading ? (
        <SkeletonRows count={8} />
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
                  {m.fat ? ` · ${t('fat')} ${Number(m.fat).toFixed(1)}` : ''}
                  {m.snf ? ` · ${t('snf')} ${Number(m.snf).toFixed(1)}` : ''}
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

      <p className="muted records-hint">
        {isOwner ? t('tapEditHint') : t('onlyOwnerEdit')}
      </p>
    </div>
  )
}
