import { useApp } from '../context/AppContext'
import { LANGUAGES } from '../i18n'
import Logo, { BRAND_NAME } from './Logo'

export default function Header({ subtitle, right }) {
  const { lang, setLang, t } = useApp()

  return (
    <header className="header">
      <Logo size={42} />
      <div className="header-title">
        <h1>{BRAND_NAME}</h1>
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
