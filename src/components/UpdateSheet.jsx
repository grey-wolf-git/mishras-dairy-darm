import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, m } from 'framer-motion'
import { App } from '@capacitor/app'
import { useApp } from '../context/AppContext'
import { backdropVariants, sheetVariants } from '../lib/motion'
import { CheckIcon, CloseIcon, DownloadIcon } from './icons'
import {
  canInstallPackages,
  checkForUpdate,
  downloadAndInstall,
  getInstalledVersion,
  isNewer,
  isNativeApp,
  openInstallSettings,
} from '../lib/appUpdate'

/**
 * In-app update sheet, opened from "Update app" in the side drawer.
 *
 * States:
 *   checking   - asking GitHub for the newest release
 *   web        - opened in a browser tab / PWA, where self-update is not possible
 *   current    - the phone already runs the newest build
 *   available  - a newer build exists; "Update now" downloads + opens the installer
 *   permission - Android needs "Install unknown apps" allowed for this app first
 *   download   - downloading the APK, with a progress bar
 *   opening    - installer launched; the user confirms "Install" there
 *   error      - offline / network problem, with a retry
 */
export default function UpdateSheet({ open, onClose }) {
  const { t } = useApp()
  const [state, setState] = useState('checking')
  const [update, setUpdate] = useState(null)
  const [installed, setInstalled] = useState(null)
  const [progress, setProgress] = useState(null)
  const [errorKey, setErrorKey] = useState('updateError')
  const [attempt, setAttempt] = useState(0)
  const aliveRef = useRef(true)

  useEffect(() => {
    aliveRef.current = true
    return () => {
      aliveRef.current = false
    }
  }, [])

  // On open (and on retry): compare the installed build with GitHub's latest
  // release and pick the matching sheet state.
  useEffect(() => {
    if (!open) return
    if (!isNativeApp()) {
      setState('web')
      return
    }
    let cancelled = false
    setErrorKey('updateError')
    setProgress(null)

    const run = async () => {
      const inst = await getInstalledVersion()
      if (cancelled) return
      setInstalled(inst)
      setState('checking')
      try {
        const remote = await checkForUpdate()
        if (cancelled) return
        setUpdate(remote)
        setState(isNewer(remote, inst) ? 'available' : 'current')
      } catch (err) {
        if (cancelled) return
        setErrorKey(err?.message === 'offline' ? 'updateOffline' : 'updateError')
        setState('error')
      }
    }
    run()
    return () => {
      cancelled = true
    }
  }, [open, attempt])

  const retry = useCallback(() => {
    setAttempt((n) => n + 1)
  }, [])

  const startDownload = useCallback(async () => {
    if (!update?.apkUrl) return
    setErrorKey('updateError')
    const allowed = await canInstallPackages()
    if (!allowed) {
      setState('permission')
      return
    }
    setProgress(0)
    setState('download')
    try {
      await downloadAndInstall(update.apkUrl, (p) => {
        if (aliveRef.current) setProgress(p)
      })
      if (aliveRef.current) setState('opening')
    } catch (err) {
      if (!aliveRef.current) return
      setErrorKey(err?.message === 'offline' ? 'updateOffline' : 'updateFailed')
      setState('error')
    }
  }, [update])

  // After the user turns the permission on in system settings and comes back,
  // continue with the download automatically. Capacitor's appStateChange is
  // the reliable signal on Android; visibilitychange covers browsers.
  useEffect(() => {
    if (!open || state !== 'permission') return
    let active = true
    const resume = async () => {
      if (!active) return
      if (await canInstallPackages()) {
        active = false
        startDownload()
      }
    }
    const onVisible = () => {
      if (document.visibilityState === 'visible') resume()
    }
    document.addEventListener('visibilitychange', onVisible)
    let handle = null
    try {
      const p = App.addListener('appStateChange', ({ isActive }) => {
        if (isActive) resume()
      })
      if (p && typeof p.then === 'function') {
        p.then((h) => {
          handle = h
        }).catch(() => {})
      }
    } catch {
      /* listener unavailable */
    }
    return () => {
      active = false
      document.removeEventListener('visibilitychange', onVisible)
      try {
        handle?.remove?.()
      } catch {
        /* already removed */
      }
    }
  }, [open, state, startDownload])

  const close = () => {
    if (state === 'download') return
    onClose()
  }

  const pct = progress == null ? null : Math.round(progress * 100)
  const newer = update && installed && isNewer(update, installed)

  return (
    <AnimatePresence>
      {open && (
        <m.div
          className="confirm-backdrop update-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={t('updateApp')}
          variants={backdropVariants}
          initial="initial"
          animate="animate"
          exit="exit"
          onClick={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          <m.div
            className="confirm-sheet update-sheet"
            variants={sheetVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <div className="update-head">
              <span className={`update-head-icon${state === 'current' ? ' is-ok' : ''}`} aria-hidden="true">
                {state === 'current' ? <CheckIcon size={20} /> : <DownloadIcon size={20} />}
              </span>
              <div className="update-head-text">
                <h3 className="update-title">{t('updateApp')}</h3>
                {installed?.versionName ? (
                  <span className="update-sub">
                    {t('updateInstalled')} {installed.versionName}
                    {installed.versionCode ? ` (${installed.versionCode})` : ''}
                  </span>
                ) : null}
              </div>
              {state !== 'download' && (
                <button type="button" className="update-close" aria-label={t('close')} onClick={close}>
                  <CloseIcon size={18} />
                </button>
              )}
            </div>

            {state === 'checking' && (
              <div className="update-body update-body-center">
                <div className="update-spinner" role="status" aria-label={t('updateChecking')} />
                <p className="update-text">{t('updateChecking')}</p>
              </div>
            )}

            {state === 'web' && (
              <div className="update-body">
                <p className="update-text">{t('updateOnlyAndroid')}</p>
                <div className="confirm-actions">
                  <button type="button" className="btn" style={{ flex: 1 }} onClick={close}>
                    {t('close')}
                  </button>
                </div>
              </div>
            )}

            {state === 'current' && (
              <div className="update-body">
                <p className="update-text">{t('updateLatest')}</p>
                <div className="confirm-actions">
                  <button type="button" className="btn primary" onClick={close}>
                    {t('close')}
                  </button>
                </div>
              </div>
            )}

            {state === 'available' && newer && (
              <div className="update-body">
                <div className="update-versions">
                  <span className="update-ver-chip">
                    {t('updateNewVersion')} {update.versionName}
                  </span>
                  {update.apkSize > 0 && (
                    <span className="update-ver-size">
                      {(update.apkSize / (1024 * 1024)).toFixed(1)} MB
                    </span>
                  )}
                </div>
                {update.notes && <p className="update-notes">{update.notes}</p>}
                <p className="update-text">{t('updateAvailableHint')}</p>
                <div className="confirm-actions">
                  <button type="button" className="btn" style={{ flex: 1 }} onClick={close}>
                    {t('cancel')}
                  </button>
                  <button type="button" className="btn primary" style={{ flex: 1 }} onClick={startDownload}>
                    {t('updateNow')}
                  </button>
                </div>
              </div>
            )}

            {state === 'permission' && (
              <div className="update-body">
                <p className="update-text">{t('updatePermission')}</p>
                <div className="confirm-actions">
                  <button type="button" className="btn" style={{ flex: 1 }} onClick={close}>
                    {t('cancel')}
                  </button>
                  <button
                    type="button"
                    className="btn primary"
                    style={{ flex: 1 }}
                    onClick={() => openInstallSettings()}
                  >
                    {t('updateOpenSettings')}
                  </button>
                </div>
              </div>
            )}

            {state === 'download' && (
              <div className="update-body">
                <p className="update-text">
                  {pct == null ? t('updateDownloading') : t('updateDownloadingPct', { pct })}
                </p>
                <div
                  className={`update-progress${pct == null ? ' is-indeterminate' : ''}`}
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={pct ?? undefined}
                >
                  <span style={pct == null ? undefined : { width: `${pct}%` }} />
                </div>
                <p className="update-hint">{t('updateDownloadHint')}</p>
              </div>
            )}

            {state === 'opening' && (
              <div className="update-body">
                <p className="update-text">{t('updateOpening')}</p>
                <p className="update-hint">{t('updateOpeningHint')}</p>
                <div className="confirm-actions">
                  <button type="button" className="btn primary" onClick={close}>
                    {t('close')}
                  </button>
                </div>
              </div>
            )}

            {state === 'error' && (
              <div className="update-body">
                <p className="update-text">{t(errorKey)}</p>
                <div className="confirm-actions">
                  <button type="button" className="btn" style={{ flex: 1 }} onClick={close}>
                    {t('close')}
                  </button>
                  <button type="button" className="btn primary" style={{ flex: 1 }} onClick={retry}>
                    {t('updateRetry')}
                  </button>
                </div>
              </div>
            )}
          </m.div>
        </m.div>
      )}
    </AnimatePresence>
  )
}
