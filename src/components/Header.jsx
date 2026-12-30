import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import {
  ChartIcon,
  CloseIcon,
  HomeIcon,
  MilkIcon,
  RupeeIcon,
  SettingsIcon,
  UsersIcon,
} from './icons'

/**
 * Clean top bar + toggleable side drawer (no logo).
 *
 * The bar is fixed and holds a menu button on the left and the current
 * section's name beside it. Tapping the menu slides in a white side drawer
 * with the main destinations; the backdrop blurs the page behind it. The
 * bottom tab bar stays for the five primary tabs.
 */
export default function Header() {
  const { t } = useApp()
  const loc = useLocation()
  const nav = useNavigate()
  const [open, setOpen] = useState(false)

  // Publish the bar's height so .app-main starts right under it.
  const headerRef = useRef(null)
  useLayoutEffect(() => {
    const el = headerRef.current
    if (!el) return
    const apply = () => {
      document.documentElement.style.setProperty('--header-h', `${el.offsetHeight}px`)
    }
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // Close the drawer on navigation and on Escape.
  useEffect(() => {
    setOpen(false)
  }, [loc.pathname])
  useEffect(() => {
    if (!open) return
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  const items = [
    { to: '/', key: 'navHome', Icon: HomeIcon, end: true },
    { to: '/milk', key: 'navMilk', Icon: MilkIcon },
    { to: '/animals', key: 'navAnimals', emoji: '🐄' },
    { to: '/money', key: 'navMoney', Icon: RupeeIcon },
    { to: '/reports', key: 'navReports', Icon: ChartIcon },
    { to: '/settings', key: 'settings', Icon: SettingsIcon },
    { to: '/users', key: 'users', Icon: UsersIcon },
  ]

  const title = (() => {
    const p = loc.pathname
    if (p === '/') return t('navHome')
    if (p.startsWith('/milk')) return t('navMilk')
    if (p.startsWith('/animals')) return t('navAnimals')
    if (p.startsWith('/money')) return t('navMoney')
    if (p.startsWith('/reports')) return t('navReports')
    if (p.startsWith('/settings')) return t('settings')
    if (p.startsWith('/users')) return t('users')
    return t('navHome')
  })()

  const isActive = (item) =>
    item.end ? loc.pathname === item.to : loc.pathname.startsWith(item.to)

  return (
    <>
      <header className="header" ref={headerRef}>
        <button
          type="button"
          className="menu-btn"
          aria-label="Menu"
          aria-expanded={open}
          onClick={() => setOpen((v) => !v)}
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M3 5.5h14M3 10h14M3 14.5h14"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
        <span className="header-title">{title}</span>
      </header>

      {open && (
        <div className="side-backdrop" onClick={() => setOpen(false)}>
          <nav
            className="side-drawer"
            aria-label="Main"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="side-head">
              <span className="side-title">Menu</span>
              <button
                type="button"
                className="side-close"
                aria-label={t('close')}
                onClick={() => setOpen(false)}
              >
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="side-list">
              {items.map((item) =>
                item.to === '/users' ? (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`side-item${isActive(item) ? ' is-active' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="side-icon" aria-hidden="true">
                      <item.Icon size={18} />
                    </span>
                    {t(item.key)}
                  </Link>
                ) : (
                  <Link
                    key={item.to}
                    to={item.to}
                    className={`side-item${isActive(item) ? ' is-active' : ''}`}
                    onClick={() => setOpen(false)}
                  >
                    <span className="side-icon" aria-hidden="true">
                      {item.emoji ? (
                        <span style={{ fontSize: '1.05rem', lineHeight: 1 }}>{item.emoji}</span>
                      ) : (
                        <item.Icon size={18} />
                      )}
                    </span>
                    {t(item.key)}
                  </Link>
                ),
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  )
}
