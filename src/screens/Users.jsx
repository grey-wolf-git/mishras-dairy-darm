import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection } from '../hooks/useCollection'
import { BackButton, Field, SkeletonRows, TrashIcon, useToast } from '../components/UI'
import { EMPTY, createPerson, deletePerson, isValidLogin } from '../lib/people'
import { BRAND_NAME } from '../components/Logo'
import { PlusIcon, StarIcon } from '../components/icons'

/**
 * Owner-only "People" screen: create logins, change roles, remove people.
 *
 * Creating a login from here uses a secondary Firebase app so the owner stays
 * signed in - see createAuthUser() in src/firebase.js.
 */
export default function Users() {
  const { t } = useApp()
  const { isOwner, user, saveProfile } = useAuth()
  const { rows: profiles, loading } = useCollection('profiles')
  const { show } = useToast()

  const [open, setOpen] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [claimMsg, setClaimMsg] = useState('')

  // A farm with no owner cannot do anything owner-only. This lets the signed-in
  // person claim it once; the rules allow it only while no owner exists.
  const claimOwner = async () => {
    setBusy(true)
    setClaimMsg('')
    try {
      await saveProfile({ role: 'owner' })
      setClaimMsg(t('claimedOwner'))
    } catch (err) {
      console.error('[claim owner] failed', err)
      setClaimMsg(t('claimOwnerFailed'))
    } finally {
      setBusy(false)
    }
  }

  if (!isOwner) {
    return (
      <div className="screen">
        <div className="section-title">
          <h2>{t('users')}</h2>
        </div>
        <div className="card">
          <p className="muted" style={{ marginBottom: 14 }}>
            {t('onlyOwnerUsers')}
          </p>
          {claimMsg && <div className="form-error">{claimMsg}</div>}
          <button type="button" className="btn primary" disabled={busy} onClick={claimOwner}>
            {busy ? t('saving') : t('claimOwner')}
          </button>
          <p className="muted" style={{ marginTop: 12, fontSize: '0.78rem', lineHeight: 1.5 }}>
            {t('claimOwnerHint')}
          </p>
        </div>
      </div>
    )
  }

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }))

  const loginOk = isValidLogin(form.email)
  const canSave =
    loginOk &&
    form.password.length >= 6 &&
    form.displayName.trim().length > 0

  const submit = async () => {
    if (!canSave) return
    setError('')
    setBusy(true)
    try {
      await createPerson(form)
      setForm(EMPTY)
      setOpen(false)
      show(t('personAdded'))
    } catch (err) {
      const code = err?.code ?? ''
      if (code === 'auth/email-already-in-use') setError(t('errEmailInUse'))
      else if (code === 'auth/weak-password') setError(t('errWeakPassword'))
      else if (code === 'auth/invalid-email') setError(t('errBadEmail'))
      else if (code === 'permission-denied' || code === 'firestore/permission-denied') {
        // The login was created but its profile write was rejected by the
        // security rules. Say so plainly instead of a generic failure, and
        // point at the one thing that fixes it.
        setError(t('errProfileBlocked'))
      } else if (code === 'auth/network-request-failed') {
        setError(t('loginOffline'))
      } else {
        console.error('[people] create failed', err)
        setError(t('saveFailed'))
      }
    } finally {
      setBusy(false)
    }
  }

  const remove = async (p) => {
    if (!window.confirm(t('confirmRemovePerson', { name: p.displayName || p.email }))) return
    await deletePerson(p)
    show(t('personRemoved'))
  }

  if (loading) {
    return (
      <div className="screen">
        <SkeletonRows count={3} />
      </div>
    )
  }

  return (
    <div className="screen">
      <div className="section-title">
        <h2>
          <BackButton fallback="/settings" />
          {t('users')}
        </h2>
        <button type="button" className="btn add" onClick={() => setOpen((v) => !v)}>
          {open ? t('cancel') : <><PlusIcon size={15} /> {t('addPerson')}</>}
        </button>
      </div>

      {open && (
        <div className="card">
          <Field label={t('displayName')} hint={t('displayNameHint')}>
            <input value={form.displayName} onChange={(e) => set('displayName', e.target.value)} placeholder={t('namePlaceholder')} />
          </Field>
          <Field label={t('mobileNumber')} hint={t('mobileNumberHint')}>
            <input
              type="tel"
              inputMode="numeric"
              autoComplete="off"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              placeholder={t('mobilePlaceholder')}
            />
          </Field>
          <Field label={t('password')} hint={t('passwordHint')}>
            <input
              type="text"
              value={form.password}
              onChange={(e) => set('password', e.target.value)}
              placeholder={t('passwordPlaceholder')}
            />
          </Field>

          {error && <div className="form-error">{error}</div>}

          <button type="button" className="btn primary" disabled={busy || !canSave} onClick={submit}>
            {busy ? t('saving') : t('save')}
          </button>
        </div>
      )}

      {profiles.length === 0 ? (
        <div className="card muted center" style={{ padding: 24 }}>
          {t('noUsersYet')}
        </div>
      ) : (
        <div className="list-card">
          {profiles.map((p) => {
            const isMe = p.id === user?.uid
            return (
              <div key={p.id} className="row">
                <div className="row-main">
                  <div className="row-title">
                    <span className="row-label">{p.displayName || p.email}</span>
                    <span className="badge owner">
                      <StarIcon size={11} /> {t('roleSuperOwner')}
                    </span>
                    {isMe && <span className="badge type">{t('you')}</span>}
                  </div>
                  <div className="row-sub">
                    {p.email}
                    {p.phone ? ` · ${p.phone}` : ''}
                  </div>
                </div>

                {!isMe && (
                  <div style={{ display: 'flex', gap: 2, flex: '0 0 auto' }}>
                    <button
                      type="button"
                      className="row-icon danger"
                      title={t('removePerson')}
                      aria-label={`${t('removePerson')}: ${p.displayName || p.email}`}
                      onClick={() => remove(p)}
                    >
                      <TrashIcon size={16} />
                    </button>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <p className="muted" style={{ marginTop: 16, fontSize: '0.78rem', lineHeight: 1.5 }}>
        {t('ownerCanDoAll')}
      </p>
      <p className="muted center" style={{ marginTop: 20, fontSize: '0.72rem' }}>
        {BRAND_NAME}
      </p>
    </div>
  )
}
