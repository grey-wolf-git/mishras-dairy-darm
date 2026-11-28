import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import Logo, { BRAND_NAME } from './Logo'

/**
 * Single-row navbar:
 *
 *   [logo]  Mishra's Dairy Farm                    [⚙]
 *
 * The language switch lives only in Settings, so the navbar stays simple and
 * the brand always gets the remaining width. There is deliberately no tagline
 * here - the brand name alone is the identity.
 */
export default function Header() {
  const { t } = useApp()

  return (
    <header className="header">
      <Logo size={36} />
      <h1 className="brand">{BRAND_NAME}</h1>
      <Link to="/settings" className="icon-btn" aria-label={t('settings')}>
        ⚙
      </Link>
    </header>
  )
}
