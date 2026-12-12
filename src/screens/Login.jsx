import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { isDemo } from '../db'
import { toLoginEmail } from '../lib/people'
import { useApp } from '../context/AppContext'
import { LANGUAGES } from '../i18n'
import { Field } from '../components/UI'
import { BRAND_NAME } from '../components/Logo'
import { LockIcon } from '../components/icons'

export default function Login() {
  const { t, lang, setLang } = useApp()
  const nav = useNavigate()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signInWithEmailAndPassword(auth, toLoginEmail(identifier), password)
      // Always land on Home after signing in.
      nav('/', { replace: true })
    } catch (err) {
      const code = err?.code ?? ''
      if (code === 'auth/network-request-failed') {
        setError(t('loginOffline'))
      } else if (code === 'auth/too-many-requests') {
        setError(t('loginTooMany'))
      } else {
        setError(t('loginError'))
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          {/* Cow-only tile: the brand name is set as the heading below, so
              using the full logo here would print the name twice. */}
          <img
            className="login-mark"
            src="/logo-mark.png"
            alt=""
            aria-hidden="true"
            width="56"
            height="56"
          />
          <div className="lang-toggle" style={{ background: '#f0fdf4' }}>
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
        </div>

        <h1 style={{ marginTop: 14 }}>{BRAND_NAME}</h1>
        <p className="sub">{t('tagline')}</p>

        {error && <div className="form-error">{error}</div>}

        <form onSubmit={submit}>
          <Field label={t('mobileNumber')} hint={t('loginIdentifierHint')}>
            <input
              type="tel"
              inputMode="tel"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck="false"
              placeholder={t('mobilePlaceholder')}
              required
            />
          </Field>
          <Field label={t('password')}>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </Field>
          <button type="submit" className="btn primary" disabled={busy}>
            {busy ? t('loading') : t('loginBtn')}
          </button>
        </form>

        <p className="muted" style={{ marginTop: 14, fontSize: '0.78rem', textAlign: 'center' }}>
          {t('loginHint')}
        </p>

        {isDemo && (
          <div className="demo-note">
            <span className="nav-icon" aria-hidden="true">
              <LockIcon size={15} />
            </span>
            <span>
              <strong>{t('demoMode')}</strong>
              {t('demoModeHint')}
            </span>
          </div>
        )}
      </div>
    </div>
  )
}

export function signOutUser() {
  return signOut(auth)
}
