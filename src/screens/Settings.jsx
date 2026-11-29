import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { Field, Spinner, useToast } from '../components/UI'
import { LANGUAGES } from '../i18n'
import { signOutUser } from './Login'
import { BRAND_NAME } from '../components/Logo'

export default function Settings() {
  const { t, lang, setLang } = useApp()
  const { profile, profileLoading, isOwner, isSuperOwner, saveProfile, user } = useAuth()
  const { show, toastNode } = useToast()

  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [busy, setBusy] = useState(false)

  // Seed the form once the profile arrives.
  useEffect(() => {
    if (!profile) return
    setName(profile.displayName ?? '')
    setPhone(profile.phone ?? '')
  }, [profile])

  const dirty =
    profile && (name !== (profile.displayName ?? '') || phone !== (profile.phone ?? ''))

  const save = async () => {
    setBusy(true)
    try {
      await saveProfile({ displayName: name.trim(), phone: phone.trim() })
      show(t('profileSaved'))
    } catch (err) {
      console.error('[profile] save failed', err)
      show(t('saveFailed'))
    } finally {
      setBusy(false)
    }
  }

  if (profileLoading) return <Spinner />

  return (
    <div className="screen">
      {toastNode}
      <div className="section-title">
        <h2>{t('settings')}</h2>
      </div>

      {/* ---- my profile ---- */}
      <div className="card">
        <div className="row" style={{ paddingTop: 0 }}>
          <div className="row-main">
            <div className="row-title">
              {profile?.displayName || user?.email}
              <span className={`badge ${isSuperOwner ? 'owner' : isOwner ? 'lactating' : 'type'}`}>
                {isSuperOwner ? `⭐ ${t('roleSuperOwner')}` : isOwner ? `👑 ${t('roleOwner')}` : t('roleWorker')}
              </span>
            </div>
            <div className="row-sub">{user?.email}</div>
          </div>
        </div>

        <Field label={t('displayName')} hint={t('displayNameHint')}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('displayName')} />
        </Field>

        <Field label={t('phone')} hint={t('optional')}>
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="98765 43210"
          />
        </Field>

        <Field label={t('role')} hint={isSuperOwner ? t('roleSuperOwnerHint') : isOwner ? t('roleOwnerHint') : t('roleWorkerHint')}>
          <div className="muted" style={{ padding: '4px 0' }}>
            <strong>
              {t(isSuperOwner ? 'roleSuperOwner' : isOwner ? 'roleOwner' : 'roleWorker')}
            </strong>
          </div>
        </Field>

        <button type="button" className="btn primary" disabled={busy || !dirty} onClick={save}>
          {busy ? t('saving') : t('save')}
        </button>
      </div>

      {/* ---- owner only: manage people ---- */}
      {isOwner && (
        <div className="card">
          <div className="row" style={{ paddingTop: 0, borderBottom: '1px solid var(--border)' }}>
            <div className="row-main">
              <div className="row-title">{t('users')}</div>
              <div className="row-sub">{t('onlyOwnerUsers')}</div>
            </div>
            <Link to="/users" className="btn add">
              {t('all')} <span aria-hidden="true">›</span>
            </Link>
          </div>
          <p className="muted" style={{ fontSize: '0.78rem', marginTop: 10 }}>
            {t('addUserHint')}
          </p>
        </div>
      )}

      {/* ---- language ---- */}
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

      <div className="card">
        <button type="button" className="btn danger" style={{ width: '100%' }} onClick={() => signOutUser()}>
          {t('logout')}
        </button>
      </div>

      <p className="muted center" style={{ marginTop: 20, fontSize: '0.75rem' }}>
        {BRAND_NAME} · v1
      </p>
    </div>
  )
}
