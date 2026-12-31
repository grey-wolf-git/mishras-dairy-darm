import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { BRAND_NAME } from './Logo'
import { signOutUser } from '../screens/Login'
import {
  ChartIcon,
  HomeIcon,
  LogOutIcon,
  MilkIcon,
  RupeeIcon,
  SettingsIcon,
  UsersIcon,
} from './icons'

/**
 * Slim top bar + green-headered side drawer.
 *
 * The bar is fixed and holds a menu button on the left and the current
 * section's name beside it. Tapping the menu slides in the drawer from the
 * left: a deep-green brand header with the cow emblem and the farm name, a
 * white list of destinations with the current one on a mint pill, and a
 * layered green wave along the bottom.
 */
export default function Header() {
  const { t } = useApp()
  const loc = useLocation()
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

  // Quick destinations on the top bar itself, so the five screens people
  // open all day are one tap away without the drawer. Styled as a mint pill
  // group that echoes the drawer's active mint row.
  const quickNav = [
    { to: '/', key: 'navHome', Icon: HomeIcon, end: true },
    { to: '/money', key: 'navMoney', Icon: RupeeIcon },
    { to: '/animals', key: 'navAnimals', emoji: '🐄' },
    { to: '/reports', key: 'navReports', Icon: ChartIcon },
    { to: '/settings', key: 'settings', Icon: SettingsIcon },
  ]

  // "Mishra's Dairy Farm" -> "Mishra's" / "Dairy Farm" on two lines, as in
  // the drawer artwork. The brand name is never translated.
  const cut = BRAND_NAME.indexOf(' ')
  const brandLines = cut > 0 ? [BRAND_NAME.slice(0, cut), BRAND_NAME.slice(cut + 1)] : [BRAND_NAME]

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
        <nav className="header-nav" aria-label={t('quickNav')}>
          {quickNav.map((item) => {
            const active = isActive(item)
            return (
              <Link
                key={item.to}
                to={item.to}
                className={`header-nav-item${active ? ' is-active' : ''}`}
                aria-label={t(item.key)}
                title={t(item.key)}
                aria-current={active ? 'page' : undefined}
              >
                {item.emoji ? (
                  <span className="header-nav-emoji" aria-hidden="true">
                    {item.emoji}
                  </span>
                ) : (
                  <item.Icon size={19} />
                )}
              </Link>
            )
          })}
        </nav>
      </header>

      {open && (
        <div className="side-backdrop" onClick={() => setOpen(false)}>
          <nav
            className="side-drawer"
            aria-label="Main"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="side-brand">
              <img className="side-brand-logo" src="/logo-round.png" alt="" aria-hidden="true" />
              <span className="side-brand-name">
                {brandLines.map((line) => (
                  <span key={line}>{line}</span>
                ))}
              </span>
              <svg
                className="side-brand-wave"
                viewBox="0 0 240 22"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path d="M0 8 C 40 14, 70 2, 110 6 C 145 9, 170 22, 210 20 C 224 20, 233 18, 240 14 L 240 22 L 0 22 Z" fill="#ffffff" />
              </svg>
            </div>

            <div className="side-list">
              {items.map((item) => (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`side-item${isActive(item) ? ' is-active' : ''}`}
                  aria-current={isActive(item) ? 'page' : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className="side-icon" aria-hidden="true">
                    {item.emoji ? (
                      <span className="side-icon-emoji">{item.emoji}</span>
                    ) : (
                      <item.Icon size={22} />
                    )}
                  </span>
                  {t(item.key)}
                </Link>
              ))}

              <button
                type="button"
                className="side-item side-item-logout"
                onClick={() => signOutUser()}
              >
                <span className="side-icon" aria-hidden="true">
                  <LogOutIcon size={22} />
                </span>
                {t('logout')}
              </button>
            </div>

            <svg
              className="side-waves"
              viewBox="0 0 240 56"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <path d="M0 30 C 50 38, 90 22, 140 16 C 180 11, 214 8, 240 6 L 240 56 L 0 56 Z" fill="#d5fbe0" />
              <path d="M0 38 C 46 42, 78 20, 130 17 C 172 15, 210 15, 240 18 L 240 56 L 0 56 Z" fill="#00c953" />
              <path d="M0 44 C 50 43, 92 37, 140 37 C 180 37, 212 26, 240 27 L 240 56 L 0 56 Z" fill="#006e37" />
            </svg>
          </nav>
        </div>
      )}
    </>
  )
}
