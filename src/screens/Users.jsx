import { useState } from 'react'
import { useApp } from '../context/AppContext'
import { useAuth } from '../context/AuthContext'
import { useCollection } from '../hooks/useCollection'
import { Field, Spinner, useToast } from '../components/UI'
import { EMPTY, createPerson, deletePerson, changeRole, isValidLogin } from '../lib/people'
import { BRAND_NAME } from '../components/Logo'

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
  const { show, toastNode } = useToast()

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

  // Cycle worker -> owner -> super owner -> worker.
  const NEXT_ROLE = { worker: 'owner', owner: 'super_owner', super_owner: 'worker' }
  const roleLabel = (v) =>
    t(v === 'super_owner' ? 'roleSuperOwner' : v === 'owner' ? 'roleOwner' : 'roleWorker')

  const cycleRole = async (p) => {
    const next = NEXT_ROLE[p.role] || 'worker'
    if (!window.confirm(t('confirmRoleChange', { name: p.displayName || p.email, role: roleLabel(next) }))) return
    await changeRole(p.id, next)
    show(t('roleChanged'))
  }

  const remove = async (p) => {
    if (!window.confirm(t('confirmRemovePerson', { name: p.displayName || p.email }))) return
    await deletePerson(p)
    show(t('personRemoved'))
  }

  if (loading) return <Spinner />

  return (
    <div className="screen">
      {toastNode}
      <div className="section-title">
        <h2>{t('users')}</h2>
        <button type="button" className="btn add" onClick={() => setOpen((v) => !v)}>
          {open ? t('cancel') : <><span aria-hidden="true">+</span> {t('addPerson')}</>}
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
          <Field label={t('role')}>
            <div className="segmented">
              <button
                type="button"
                aria-pressed={form.role === 'worker'}
                onClick={() => set('role', 'worker')}
              >
                {t('roleWorker')}
              </button>
              <button
                type="button"
                aria-pressed={form.role === 'owner'}
                onClick={() => set('role', 'owner')}
              >
                {t('roleOwner')}
              </button>
              <button
                type="button"
                aria-pressed={form.role === 'super_owner'}
                onClick={() => set('role', 'super_owner')}
              >
                {t('roleSuperOwner')}
              </button>
            </div>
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
            const owner = p.role === 'owner'
            const sup = p.role === 'super_owner'
            return (
              <div key={p.id} className="row">
                <div className="row-main">
                  <div className="row-title">
                    <span className="row-label">{p.displayName || p.email}</span>
                    <span className={`badge ${sup ? 'owner' : owner ? 'lactating' : 'type'}`}>
                      {sup ? `⭐ ${t('roleSuperOwner')}` : owner ? `👑 ${t('roleOwner')}` : t('roleWorker')}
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
                      className="row-icon"
                      title={`${t('changeRole')} → ${roleLabel(NEXT_ROLE[p.role] || 'worker')}`}
                      onClick={() => cycleRole(p)}
                    >
                      {sup ? '↓' : owner ? '⭐' : '👑'}
                    </button>
                    <button
                      type="button"
                      className="row-icon danger"
                      title={t('removePerson')}
                      aria-label={`${t('removePerson')}: ${p.displayName || p.email}`}
                      onClick={() => remove(p)}
                    >
                      ✕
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
