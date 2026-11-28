import { useApp } from '../context/AppContext'
import { LANGUAGES } from '../i18n'
import { isDemo } from '../db'
import { signOutUser } from '../screens/Login'
import { BRAND_NAME } from '../components/Logo'

export default function Settings() {
  const { t, lang, setLang } = useApp()

  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('settings')}</h2>
      </div>

      {/* Language lives here only - the navbar stays clean. */}
      <div className="card">
        <div className="field" style={{ marginBottom: 0 }}>
          <label>{t('language')}</label>
          <div className="segmented">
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
          <div className="field-hint">{t('languageHint')}</div>
        </div>
      </div>

      {isDemo ? (
        <div className="demo-note">
          <strong>{t('demoMode')}</strong>
          <br />
          {t('demoModeHint')}
        </div>
      ) : (
        <div className="card" style={{ marginTop: 12 }}>
          <button type="button" className="btn danger" style={{ width: '100%' }} onClick={() => signOutUser()}>
            {t('logout')}
          </button>
        </div>
      )}

      <p className="muted center" style={{ marginTop: 20, fontSize: '0.75rem' }}>
        {BRAND_NAME} · v1
      </p>
    </div>
  )
}
