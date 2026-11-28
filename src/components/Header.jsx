import { useApp } from '../context/AppContext'
import { LANGUAGES } from '../i18n'

export default function Header({ title, subtitle, right }) {
  const { lang, setLang, t } = useApp()

  return (
    <header className="header">
      <div className="header-title">
        <h1>{title ?? t('appName')}</h1>
        {subtitle && <p>{subtitle}</p>}
      </div>
      {right}
      <div className="lang-toggle" role="group" aria-label={t('language')}>
        {LANGUAGES.map((l) => (
          <button
            key={l.code}
            type="button"
            aria-pressed={lang === l.code}
            onClick={() => setLang(l.code)}
          >
            {l.label}
          </button>
        ))}
      </div>
    </header>
  )
}
