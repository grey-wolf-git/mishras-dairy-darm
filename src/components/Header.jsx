import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { BRAND_NAME } from './Logo'

/**
 * Heritage navbar, built from the brand sheet:
 *
 *   (cow+buffalo mark)  Mishra's Dairy Farm        ( ⚙ )
 *                       ─────────────────
 *
 * Deep forest green (#015922, sampled from the brand), the real cream cow +
 * buffalo mark, the wordmark in a serif, and a thin gold hairline beneath it.
 *
 * The language switch lives only in Settings, so the brand always gets the
 * remaining width.
 */
export default function Header() {
  const { t } = useApp()

  return (
    <header className="header">
      <img
        className="brand-mark"
        src="/mark-cream.png"
        alt=""
        aria-hidden="true"
        width="30"
        height="34"
      />

      <div className="brand-block">
        <h1 className="brand">{BRAND_NAME}</h1>
      </div>

      <Link to="/settings" className="icon-btn" aria-label={t('settings')}>
        ⚙
      </Link>
    </header>
  )
}
