import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, m } from 'framer-motion'
import { useApp } from '../context/AppContext'
import { BRAND_NAME } from './Logo'
import { signOutUser } from '../screens/Login'
import { backdropVariants, SPRING_SOFT } from '../lib/motion'
import { isNativeApp } from '../lib/appUpdate'
import UpdateSheet from './UpdateSheet'
import {
  ChartIcon,
  DownloadIcon,
  HomeIcon,
  LogOutIcon,
  MilkIcon,
  RupeeIcon,
  SettingsIcon,
  UsersIcon,
} from './icons'

/**
 * Green top bar + green-headered side drawer.
 *
 * The bar runs edge to edge from the very top of the screen - it sits behind
 * the Android status bar and rounds off at the bottom, like a header panel -
 * and holds the menu button plus the five quick-nav buttons (Home, Hisab,
 * Animals, Reports, Settings). Tapping the menu slides in the drawer from the
 * left: a deep-green brand header with the cow emblem and the farm name, a
 * white list of destinations with the current one on a mint pill, and a
 * layered green wave along the bottom.
 */
export default function Header() {
  const { t } = useApp()
  const loc = useLocation()
  const [open, setOpen] = useState(false)
  const [updateOpen, setUpdateOpen] = useState(false)
  // The self-updater only makes sense inside the packaged Android app.
  const showUpdate = isNativeApp()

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

  // Quick destinations on the top bar itself, spread evenly across the green
  // band: Home, Hisab (₹), Animals, Reports and Settings.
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

  const isActive = (item) =>
    item.end ? loc.pathname === item.to : loc.pathname.startsWith(item.to)

  // Drawer list entries cascade in one after another when it opens, then
  // fade out together when it closes.
  const listVariants = {
    open: { transition: { staggerChildren: 0.035, delayChildren: 0.08 } },
    closed: { transition: { staggerChildren: 0.015, staggerDirection: -1 } },
  }
  const itemVariants = {
    open: { opacity: 1, x: 0, transition: { duration: 0.2, ease: [0.2, 0.8, 0.3, 1] } },
    closed: { opacity: 0, x: -14, transition: { duration: 0.12 } },
  }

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
          <svg width="24" height="24" viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M3 5.5h14M3 10h14M3 14.5h14"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </svg>
        </button>
        {/* Navigation fills the rest of the bar. The active pill is one
            shared element (layoutId) that slides between buttons when the
            page changes, instead of popping on and off. */}
        <nav className="header-nav" aria-label={t('quickNav')}>
          {quickNav.map((item) => {
            const active = isActive(item)
            return (
              <m.div
                key={item.to}
                className="header-nav-cell"
                whileTap={{ scale: 0.92 }}
              >
                <Link
                  to={item.to}
                  className={`header-nav-item${active ? ' is-active' : ''}`}
                  aria-label={t(item.key)}
                  title={t(item.key)}
                  aria-current={active ? 'page' : undefined}
                >
                  {active && (
                    <m.span
                      className="header-nav-pill"
                      layoutId="header-nav-pill"
                      transition={SPRING_SOFT}
                    />
                  )}
                  {item.emoji ? (
                    <span className="header-nav-emoji" aria-hidden="true">
                      {item.emoji}
                    </span>
                  ) : (
                    <item.Icon size={23} />
                  )}
                </Link>
              </m.div>
            )
          })}
        </nav>
      </header>

      <AnimatePresence>
        {open && (
          <m.div
            key="side-backdrop"
            className="side-backdrop"
            variants={backdropVariants}
            initial="initial"
            animate="animate"
            exit="exit"
            onClick={() => setOpen(false)}
          >
            <m.nav
              className="side-drawer"
              aria-label="Main"
              onClick={(e) => e.stopPropagation()}
              initial={{ x: '-100%' }}
              animate={{ x: 0, transition: SPRING_SOFT }}
              exit={{ x: '-100%', transition: { duration: 0.2, ease: [0.4, 0, 1, 1] } }}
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

              <m.div
                className="side-list"
                variants={listVariants}
                initial="closed"
                animate="open"
                exit="closed"
              >
                {items.map((item) => (
                  <m.div key={item.to} variants={itemVariants}>
                    <Link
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
                  </m.div>
                ))}

                {showUpdate && (
                  <m.div variants={itemVariants}>
                    <button
                      type="button"
                      className="side-item side-item-update"
                      onClick={() => {
                        setOpen(false)
                        setUpdateOpen(true)
                      }}
                    >
                      <span className="side-icon" aria-hidden="true">
                        <DownloadIcon size={22} />
                      </span>
                      <span className="side-item-main">
                        <span>{t('updateApp')}</span>
                        <span className="side-item-hint">{t('updateAppHint')}</span>
                      </span>
                    </button>
                  </m.div>
                )}

                <m.div variants={itemVariants}>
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
                </m.div>
              </m.div>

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
            </m.nav>
          </m.div>
        )}
      </AnimatePresence>

      <UpdateSheet open={updateOpen} onClose={() => setUpdateOpen(false)} />
    </>
  )
}
