import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'

/**
 * Heritage navbar:
 *
 *   (cow tile)  [Mishra's Dairy Farm]              ( ⚙ )
 *
 * The cow mark and the wordmark artwork sit together on the deep green bar.
 * The wordmark is served as /branding-navbar.png - the same artwork recoloured
 * cream with a transparent background, so it blends into the bar instead of
 * showing a bright cream box.
 */
export default function Header() {
  const { t } = useApp()

  return (
    <header className="header">
      <img
        className="brand-mark"
        src="/logo-mark.png"
        alt=""
        aria-hidden="true"
        width="36"
        height="36"
      />

      <div className="brand-block">
        <img
          className="branding"
          src="/branding-navbar.png"
          alt="Mishra's Dairy Farm"
          height="30"
        />
      </div>

      <Link to="/settings" className="icon-btn" aria-label={t('settings')}>
        ⚙
      </Link>
    </header>
  )
}
