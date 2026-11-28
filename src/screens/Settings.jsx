import { useApp } from '../context/AppContext'
import { LANGUAGES } from '../i18n'
import { isDemo } from '../db'
import { signOutUser } from '../screens/Login'

export default function Settings() {
  const { t, lang, setLang } = useApp()

  return (
    <div className="screen">
      <div className="section-title">
        <h2>{t('settings')}</h2>
      </div>

      <div className="card">
        <div className="field">
          <label>{t('language')}</label>
          <div className="segmented">
            {LANGUAGES.map((l) => (
              <button key={l.code} type="button" aria-pressed={lang === l.code} onClick={() => setLang(l.code)}>
                {l.label}
              </button>
            ))}
          </div>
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
        Village Dairy Farm · v1
      </p>
    </div>
  )
}
