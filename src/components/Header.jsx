import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'

/**
 * Heritage navbar:
 *
 *   (cow mark)  Mishra's Dairy Farm              ( ⚙ )
 *               ─────────────────
 *
 * The cow mark sits in a cream seal, the wordmark is set in a serif, and a thin
 * gold hairline runs under the name. At navbar size the wordmark inside the
 * logo artwork would be unreadable, so the mark alone is used and the name is
 * set as real text.
 */
export default function Header() {
  const { t } = useApp()

  return (
    <header className="header">
      {/* The wordmark is set as real text beside the mark, so at this size we
          use the cow-only tile - the full logo's built-in text would be mush. */}
      <img
        className="brand-mark"
        src="/logo-mark.png"
        alt=""
        aria-hidden="true"
        width="40"
        height="40"
      />

      <div className="brand-block">
        <img
        className="branding"
        src="/branding.png"
        alt=""
        aria-hidden="true"
        width="60"
        height="40"
      />
      </div>


      <Link to="/settings" className="icon-btn" aria-label={t('settings')}>
        ⚙
      </Link>
    </header>
  )
}
