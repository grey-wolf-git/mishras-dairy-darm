import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection, useMilkInRange } from '../hooks/useCollection'
import { boundsFor, todayISO, formatDate, formatMoney } from '../db'
import { Empty, Spinner } from '../components/UI'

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

  // 'day' | 'month' | 'year'
  const [range, setRange] = useState('month')
  const [offset, setOffset] = useState(0)
  const [date, setDate] = useState(todayISO())
  const [search, setSearch] = useState('')
  const [animalFilter, setAnimalFilter] = useState('all')

  const bounds = useMemo(() => {
    if (range === 'day') return [date, date]
    return boundsFor({ kind: range, offset })
  }, [range, offset, date])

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

  const periodLabel =
    range === 'day'
      ? formatDate(date, lang)
      : range === 'year'
        ? String(new Date(bounds[0]).getFullYear())
        : new Date(bounds[0]).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
            month: 'long',
            year: 'numeric',
          })

  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('milkRecords')}</h2>
        <Link to="/milk" className="btn add">
          <span aria-hidden="true">+</span> {t('quickAddMilk')}
        </Link>
      </div>

      {/* period selector */}
      <div className="segmented" role="group" style={{ marginBottom: 8 }}>
        <button type="button" aria-pressed={range === 'day'} onClick={() => setRange('day')}>
          {t('byDay')}
        </button>
        <button type="button" aria-pressed={range === 'month'} onClick={() => setRange('month')}>
          {t('byMonth')}
        </button>
        <button type="button" aria-pressed={range === 'year'} onClick={() => setRange('year')}>
          {t('byYear')}
        </button>
      </div>

      {range === 'day' ? (
        <div className="field">
          <label>{t('date')}</label>
          <input type="date" value={date} max={todayISO()} onChange={(e) => setDate(e.target.value)} />
        </div>
      ) : (
        <div className="segmented" role="group" style={{ marginBottom: 12 }}>
          <button type="button" aria-pressed={offset === 0} onClick={() => setOffset(0)}>
            {range === 'year' ? t('thisYear') : t('thisMonth')}
          </button>
          <button type="button" aria-pressed={offset === -1} onClick={() => setOffset(-1)}>
            {range === 'year' ? t('lastYear') : t('lastMonth')}
          </button>
        </div>
      )}

      <p className="muted center" style={{ marginBottom: 12 }}>
        {periodLabel}
      </p>

      {/* filters */}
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
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('searchMilkPlaceholder')}
        />
      </div>

      {/* totals for what is currently shown */}
      <div className="stat-grid" style={{ marginBottom: 12 }}>
        <div className="stat green">
          <div className="stat-label">🥛 {t('totalMilk')}</div>
          <div className="stat-value">
            {totalLitres} <small>{t('litresShort')}</small>
          </div>
        </div>
        <div className="stat">
          <div className="stat-label">₹ {t('amount')}</div>
          <div className="stat-value">₹{formatMoney(totalAmount)}</div>
        </div>
      </div>

      {loading ? (
        <Spinner />
      ) : shown.length === 0 ? (
        <Empty emoji="🥛" text={q || animalFilter !== 'all' ? t('noMatch') : t('noData')} />
      ) : (
        <div className="list-card">
          {shown.map((m) => (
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
                  ✎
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
