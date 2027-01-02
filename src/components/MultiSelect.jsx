import { useEffect, useMemo, useRef, useState } from 'react'
import { useApp } from '../context/AppContext'
import { CheckIcon, ChevronRightIcon, CloseIcon, SearchIcon } from './icons'

/**
 * Metabase-style multi-select filter.
 *
 * Collapsed it is a single button showing the filter name and how many values
 * are picked ("Whose numbers · 2"). Tapping it drops down a panel with a search
 * box and a checkbox list. Every box toggles independently, so several values
 * can be on at once - the caller receives the full array of selected values.
 *
 * An empty selection means "everything" (the caller decides what that maps to),
 * which keeps the common case - no filter - one tap away from any state.
 *
 * Props:
 *   label     - filter name shown on the button (already translated)
 *   options   - [{ value, label, hint?, emoji? }]
 *   selected  - array of selected values
 *   onChange  - (nextValues) => void
 *   allLabel  - optional label for the "everything" summary when nothing is picked
 *   searchable - show the search box (default true when more than 6 options)
 */
export default function MultiSelect({
  label,
  options,
  selected,
  onChange,
  allLabel,
  searchable,
  id,
  disabled = false,
}) {
  const { t } = useApp()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const rootRef = useRef(null)
  const searchRef = useRef(null)

  const showSearch = searchable ?? options.length > 6
  // Mirror of the selected values that is updated synchronously in toggle(),
  // so two taps in the same frame (fast double tap) both count instead of the
  // second overwriting the first with a stale prop.
  const selectedRef = useRef(selected)
  selectedRef.current = selected
  const selectedSet = useMemo(() => new Set(selected), [selected])

  // Close on outside tap and on Escape.
  useEffect(() => {
    if (!open) return
    const onDown = (e) => {
      if (rootRef.current && !rootRef.current.contains(e.target)) setOpen(false)
    }
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  // Focus the search box when the panel opens, so a long list can be typed at.
  useEffect(() => {
    if (open && showSearch) {
      const id = window.setTimeout(() => searchRef.current?.focus(), 60)
      return () => window.clearTimeout(id)
    }
  }, [open, showSearch])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return options
    return options.filter(
      (o) =>
        String(o.label || '').toLowerCase().includes(q) ||
        String(o.hint || '').toLowerCase().includes(q),
    )
  }, [options, query])

  const toggle = (value) => {
    const cur = selectedRef.current
    const next = cur.includes(value) ? cur.filter((v) => v !== value) : [...cur, value]
    selectedRef.current = next
    onChange(next)
  }

  const clear = () => {
    selectedRef.current = []
    onChange([])
    setQuery('')
  }

  const summary =
    selected.length === 0
      ? allLabel || t('all')
      : selected.length === 1
        ? options.find((o) => o.value === selected[0])?.label || selected[0]
        : t('selectedCount', { n: selected.length })

  return (
    <div className={`ms${open ? ' is-open' : ''}`} ref={rootRef}>
      <button
        type="button"
        id={id}
        className="ms-btn"
        aria-haspopup="listbox"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="ms-btn-text">
          <span className="ms-btn-label">{label}</span>
          <span className={`ms-btn-value${selected.length ? ' is-set' : ''}`}>{summary}</span>
        </span>
        <span className="ms-btn-tail" aria-hidden="true">
          {selected.length > 0 && <span className="ms-count">{selected.length}</span>}
          <span className="ms-btn-chev">{open ? '▴' : '▾'}</span>
        </span>
      </button>

      {open && (
        <div className="ms-panel" role="listbox" aria-multiselectable="true" aria-label={label}>
          {showSearch && (
            <div className="ms-search">
              <span className="ms-search-icon" aria-hidden="true">
                <SearchIcon size={15} />
              </span>
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('search')}
                aria-label={t('search')}
              />
              {query && (
                <button
                  type="button"
                  className="ms-search-clear"
                  aria-label={t('close')}
                  onClick={() => setQuery('')}
                >
                  <CloseIcon size={13} />
                </button>
              )}
            </div>
          )}

          <div className="ms-options">
            {filtered.length === 0 ? (
              <p className="ms-empty">{t('noMatch')}</p>
            ) : (
              filtered.map((o) => {
                const on = selectedSet.has(o.value)
                return (
                  <button
                    key={o.value}
                    type="button"
                    role="option"
                    aria-selected={on}
                    className={`ms-option${on ? ' is-on' : ''}`}
                    onClick={() => toggle(o.value)}
                  >
                    <span className="ms-check" aria-hidden="true">
                      {on && <CheckIcon size={13} />}
                    </span>
                    {o.emoji && (
                      <span className="ms-emoji" aria-hidden="true">
                        {o.emoji}
                      </span>
                    )}
                    <span className="ms-option-text">
                      <span className="ms-option-label">{o.label}</span>
                      {o.hint && <span className="ms-option-hint">{o.hint}</span>}
                    </span>
                  </button>
                )
              })
            )}
          </div>

          <div className="ms-foot">
            <span className="ms-foot-count">
              {t('selectedCount', { n: selected.length })}
            </span>
            <div className="ms-foot-actions">
              {selected.length > 0 && (
                <button type="button" className="ms-foot-btn" onClick={clear}>
                  {t('clearSelection')}
                </button>
              )}
              <button type="button" className="ms-foot-done" onClick={() => setOpen(false)}>
                {t('done')}
                <ChevronRightIcon size={13} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
