import { useEffect, useState } from 'react'
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth'
import { auth } from '../firebase'
import { isDemo } from '../db'
import { useApp } from '../context/AppContext'
import { LANGUAGES } from '../i18n'
import { Field } from '../components/UI'
import Logo, { BRAND_NAME } from '../components/Logo'

export function useAuthUser() {
  const [user, setUser] = useState(isDemo ? { uid: 'demo', email: 'demo@farm.local' } : null)
  const [ready, setReady] = useState(isDemo)

  useEffect(() => {
    if (isDemo) return
    return onAuthStateChanged(auth, (u) => {
      setUser(u)
      setReady(true)
    })
  }, [])

  return { user, ready }
}

export default function Login() {
  const { t, lang, setLang } = useApp()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    setBusy(true)
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password)
    } catch {
      setError(t('loginError'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <Logo size={56} />
          <div className="lang-toggle" style={{ background: '#f0fdf4' }}>
            {LANGUAGES.map((l) => (
              <button
                key={l.code}
                type="button"
                aria-pressed={lang === l.code}
                onClick={() => setLang(l.code)}
                style={{ color: lang === l.code ? undefined : 'var(--text-soft)' }}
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
          <Field label={t('email')}>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="username"
              inputMode="email"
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
      </div>
    </div>
  )
}

export function signOutUser() {
  return signOut(auth)
}
