import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { Field, SkeletonForm, useToast } from '../components/UI'
import { LANGUAGES } from '../i18n'
import { signOutUser } from './Login'
import { BRAND_NAME } from '../components/Logo'
import {
  ChevronRightIcon,
  GlobeIcon,
  LogOutIcon,
  StarIcon,
  UserIcon,
  UsersIcon,
} from '../components/icons'

/**
 * Mobile-app style settings: a profile hero at the top, then grouped rows -
 * Account, Preferences, Farm, and Sign out - each group a soft card with a
 * small heading above it, so every control has one obvious place.
 */
export default function Settings() {
  const { t, lang, setLang } = useApp()
  const { profile, profileLoading, saveProfile, user } = useAuth()
  const { show } = useToast()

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

  if (profileLoading) {
    return (
      <div className="screen">
        <SkeletonForm groups={2} fields={2} />
      </div>
    )
  }

  const displayName = profile?.displayName || user?.email || ''
  const initial = String(displayName).trim().charAt(0).toUpperCase() || '?'

  return (
    <div className="screen settings-screen">
      <div className="section-title">
        <h2>{t('settings')}</h2>
      </div>

      {/* ---- profile hero ---- */}
      <section className="settings-hero" aria-label={t('settingsAccount')}>
        <span className="settings-avatar" aria-hidden="true">
          {initial}
        </span>
        <div className="settings-hero-main">
          <div className="settings-hero-name">{displayName}</div>
          <div className="settings-hero-mail">{user?.email}</div>
          <span className="settings-role">
            <StarIcon size={11} /> {t('roleSuperOwner')}
          </span>
        </div>
      </section>

      {/* ---- account: editable profile fields ---- */}
      <h3 className="settings-heading">{t('settingsAccount')}</h3>
      <section className="card settings-card">
        <div className="settings-field-head">
          <span className="settings-tile" aria-hidden="true">
            <UserIcon size={17} />
          </span>
          <span className="settings-field-title">{t('settingsProfile')}</span>
        </div>

        {/* Name and phone share one row: both are short, and pairing them
            is what keeps the whole settings screen inside one viewport. */}
        <div className="field-row settings-fields">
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
        </div>

        <button type="button" className="btn primary" disabled={busy || !dirty} onClick={save}>
          {busy ? t('saving') : t('save')}
        </button>
      </section>

      {/* ---- preferences: language ---- */}
      <h3 className="settings-heading">{t('settingsPreferences')}</h3>
      <section className="card settings-card">
        <div className="settings-field-head">
          <span className="settings-tile" aria-hidden="true">
            <GlobeIcon size={17} />
          </span>
          <div className="settings-field-text">
            <span className="settings-field-title">{t('language')}</span>
            <span className="settings-field-hint">{t('languageHint')}</span>
          </div>
        </div>

        <div className="segmented" role="group" aria-label={t('language')}>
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
      </section>

      {/* ---- farm: people ---- */}
      <h3 className="settings-heading">{t('settingsFarm')}</h3>
      <section className="card settings-card settings-list">
        <Link to="/users" className="settings-row">
          <span className="settings-tile" aria-hidden="true">
            <UsersIcon size={17} />
          </span>
          <span className="settings-row-main">
            <span className="settings-row-title">{t('users')}</span>
            <span className="settings-row-hint">{t('settingsPeopleHint')}</span>
          </span>
          <ChevronRightIcon size={17} className="settings-chev" />
        </Link>
      </section>

      {/* ---- sign out ---- */}
      <section className="card settings-card settings-list">
        <button
          type="button"
          className="settings-row settings-row-danger"
          onClick={() => signOutUser()}
        >
          <span className="settings-tile settings-tile-danger" aria-hidden="true">
            <LogOutIcon size={17} />
          </span>
          <span className="settings-row-main">
            <span className="settings-row-title">{t('logout')}</span>
            <span className="settings-row-hint">{t('settingsSignOutHint')}</span>
          </span>
        </button>
      </section>

      <p className="settings-version">
        {BRAND_NAME} · {t('settingsAbout')} 1.0
      </p>
    </div>
  )
}
