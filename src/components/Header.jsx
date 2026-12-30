import { useLayoutEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ChartIcon, SettingsIcon } from './icons'

/**
 * Navbar: deep forest green (#00652F), logo blended straight into the bar.
 *
 * The logo is a transparent PNG (white artwork), so it sits on the green with no
 * card, badge or container of any kind - the file's own proportions are kept and
 * only its height is set.
 *
 * Desktop shows the full lockup; on narrow phones the logo scales down by height
 * alone, so it never squashes or crops.
 */
export default function Header() {
  const { t } = useApp()
  const loc = useLocation()
  const onSettings = loc.pathname === '/settings'

  // The bar is fixed (not overlaying the page), so its height is published as
  // a CSS variable for .app-main's top padding - re-measured on resize and
  // whenever the safe-area top inset resolves differently.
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

  return (
    <header className="header" ref={headerRef}>
      <Link to="/" className="brand-link" aria-label="Mishra's Dairy Farm — home">
        <img className="brand-logo brand-emblem" src="/logo-mark.png" alt="" aria-hidden="true" />
        <span className="brand-name">Mishra&rsquo;s Dairy Farm</span>
      </Link>

      <nav className="header-nav" aria-label="Main">
        <Link
          to="/reports"
          className="nav-link"
          aria-current={loc.pathname === '/reports' ? 'page' : undefined}
          aria-label={t('reports')}
          title={t('reports')}
        >
          <span className="nav-icon" aria-hidden="true">
            <ChartIcon size={19} />
          </span>
        </Link>
        <Link
          to="/settings"
          className="nav-link"
          aria-current={onSettings ? 'page' : undefined}
          aria-label={t('settings')}
          title={t('settings')}
        >
          <span className="nav-icon" aria-hidden="true">
            <SettingsIcon size={19} />
          </span>
        </Link>
      </nav>
    </header>
  )
}
