import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection, useMilkInRange } from '../hooks/useCollection'
import { formatDate, formatMoney, repo } from '../db'
import { BackButton, Empty, Pager, SkeletonRows, useToast } from '../components/UI'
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
  const { show } = useToast()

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
  const changeSpan = (v) => {
    setSpan(v)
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

  // ---- "Delete records before <date>" ----
  // One housekeeping action for the start of a new reporting year: every milk
  // entry dated before the picked cut-off is removed from the whole collection
  // (not just the range on screen), for whichever animal is selected (or all).
  // Records dated on or after the cut-off stay. The count is asked of the
  // backend before anything is deleted, and the deletion runs in batches.
  const [cutoffOpen, setCutoffOpen] = useState(false)
  const [cutoffDate, setCutoffDate] = useState('2027-01-01')
  const [cutoffCount, setCutoffCount] = useState(null)
  const [cutoffCounting, setCutoffCounting] = useState(false)
  const [cutoffBusy, setCutoffBusy] = useState(false)
  const [cutoffError, setCutoffError] = useState('')
  const [cutoffDone, setCutoffDone] = useState('')

  // Count what would go. For "all animals" that is one cheap aggregate query;
  // for one animal / the bulk tank the rows are already in memory.
  useEffect(() => {
    if (!cutoffOpen || !cutoffDate) return
    let cancelled = false
    setCutoffCount(null)
    setCutoffCounting(true)
    const load = async () => {
      try {
        let n
        if (animalFilter === 'all') {
          n = await repo.countBefore('milk', 'date', cutoffDate)
        } else {
          n = milk.filter((m) => {
            if (!m.date || String(m.date) >= cutoffDate) return false
            if (animalFilter === 'bulk') return !m.animalId
            return m.animalId === animalFilter
          }).length
        }
        if (!cancelled) setCutoffCount(n)
      } catch (err) {
        console.error('[milk] count failed', err)
        if (!cancelled) setCutoffError(t('saveFailed'))
      } finally {
        if (!cancelled) setCutoffCounting(false)
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [cutoffOpen, cutoffDate, animalFilter, milk, t])

  const runCutoff = async () => {
    if (cutoffBusy || !cutoffDate) return
    if (animalFilter !== 'all' && !cutoffCount) return
    setCutoffBusy(true)
    setCutoffError('')
    try {
      let removed
      if (animalFilter === 'all') {
        removed = await repo.removeBefore('milk', 'date', cutoffDate)
      } else {
        // One animal or the bulk tank: remove the matching rows one by one
        // (the filtered set is small - a single animal's history).
        const doomed = milk.filter((m) => {
          if (!m.date || String(m.date) >= cutoffDate) return false
          if (animalFilter === 'bulk') return !m.animalId
          return m.animalId === animalFilter
        })
        removed = 0
        for (const row of doomed) {
          await repo.remove('milk', row.id)
          removed += 1
        }
      }
      setCutoffOpen(false)
      setPage(0)
      const msg = t('milkDeletedBefore', { n: removed, date: formatDate(cutoffDate, lang) })
      setCutoffDone(msg)
      show(msg)
    } catch (err) {
      console.error('[milk] delete failed', err)
      setCutoffError(t('saveFailed'))
    } finally {
      setCutoffBusy(false)
    }
  }

  const cutoffLabel = cutoffDate ? formatDate(cutoffDate, lang) : ''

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

      <DateRange value={span} onChange={changeSpan} />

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

      {/* totals for what is currently shown: litres, money, and the total
          profit from milk for this date range. Milk has no per-litre cost of
          its own, so the profit on milk is everything it sold for. */}
      <div className="total-strip records-milk-strip">
        <span>
          <MilkIcon size={15} /> {t('totalMilk')}:{' '}
          <strong className="num">{totalLitres} {t('litresShort')}</strong>
        </span>
        <span className="records-milk-profit">
          {t('milkProfit')}: <strong className="num">₹{formatMoney(totalAmount)}</strong>
        </span>
      </div>

      {isOwner && (
        <div className="records-housekeeping">
          <button
            type="button"
            className="records-housekeeping-btn"
            onClick={() => {
              setCutoffDone('')
              setCutoffError('')
              setCutoffOpen(true)
            }}
          >
            {t('deleteOldMilk')}
          </button>
          {cutoffDone && <span className="records-housekeeping-note">{cutoffDone}</span>}
        </div>
      )}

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

      {cutoffOpen && (
        <div
          className="confirm-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t('deleteOldMilk')}
          onClick={(e) => {
            if (e.target === e.currentTarget && !cutoffBusy) setCutoffOpen(false)
          }}
        >
          <div className="confirm-sheet">
            <h3 className="update-title" style={{ marginBottom: 8 }}>{t('deleteOldMilk')}</h3>
            <p className="confirm-text" style={{ marginBottom: 12 }}>{t('deleteOldMilkNote')}</p>
            <div className="field" style={{ marginBottom: 10 }}>
              <label htmlFor="milk-cutoff-date">{t('deleteMilkBeforeDate')}</label>
              <input
                id="milk-cutoff-date"
                type="date"
                value={cutoffDate}
                onChange={(e) => {
                  setCutoffDate(e.target.value)
                  setCutoffError('')
                }}
              />
            </div>
            <p className="confirm-text" style={{ marginBottom: 12 }}>
              {cutoffCounting || cutoffCount === null
                ? t('loading')
                : cutoffCount > 0
                  ? t('deleteOldMilkCount', { n: cutoffCount, date: cutoffLabel })
                  : t('deleteOldMilkNone', { date: cutoffLabel })}
            </p>
            {cutoffError && <div className="form-error">{cutoffError}</div>}
            <div className="confirm-actions">
              <button
                type="button"
                className="btn"
                style={{ flex: 1 }}
                disabled={cutoffBusy}
                onClick={() => setCutoffOpen(false)}
              >
                {t('cancel')}
              </button>
              <button
                type="button"
                className="btn danger"
                style={{ flex: 1 }}
                disabled={cutoffBusy || cutoffCounting || !cutoffCount}
                onClick={runCutoff}
              >
                {cutoffBusy ? t('deleting') : t('delete')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
