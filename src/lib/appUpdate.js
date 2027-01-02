// In-app Android updates.
//
// Each build is published as a GitHub Release on the public repo with:
//   tag:   android-v<versionCode>   e.g. android-v2
//   name:  <versionName>            e.g. 1.1.0
//   body:  release notes
//   asset: mishras-dairy-farm-<versionName>.apk
// (scripts/publish-android.mjs does all of this.)
//
// The app asks GitHub for the latest release, compares its versionCode with
// the installed app's versionCode (from Android's PackageInfo via @capacitor/app),
// and if it is newer downloads the APK with the native Filesystem plugin
// (no CORS limits, unlike a browser fetch) and hands it to Android's package
// installer through a small local Capacitor plugin, UpdateInstallerPlugin.java,
// which uses the app's own FileProvider. Android only installs a package signed
// with the same key as the installed app, so every release must be signed with
// android/keystore/release.jks.
import { Capacitor, registerPlugin } from '@capacitor/core'
import { App } from '@capacitor/app'
import { Filesystem, Directory } from '@capacitor/filesystem'

const REPO = 'grey-wolf-git/mishras-dairy-darm'
const TAG_PREFIX = 'android-v'
const APK_FILE = 'mishras-dairy-farm.apk'
const CHECK_TIMEOUT_MS = 10000

// Local native plugin in android/app/src/main/java/com/mishras/dairyfarm/UpdateInstallerPlugin.java
const UpdateInstaller = registerPlugin('UpdateInstaller')

/** True only inside the packaged Android app, false in a browser tab/PWA. */
export function isNativeApp() {
  return Capacitor.isNativePlatform()
}

/** The installed build: { versionCode, versionName }. */
export async function getInstalledVersion() {
  if (isNativeApp()) {
    try {
      const info = await App.getInfo()
      return {
        versionCode: Number(info.build) || 0,
        versionName: info.version || '',
      }
    } catch {
      /* fall through to the web value */
    }
  }
  return { versionCode: 0, versionName: '' }
}

/**
 * Ask GitHub for the newest published build.
 *
 * Reads the repo's release list and picks the android-v<versionCode> release
 * with the highest versionCode. Resolves to null when nothing has been
 * published yet. Throws Error('offline') when the phone has no internet and
 * Error('http-<status>') for other failures.
 */
export async function checkForUpdate() {
  const url = `https://api.github.com/repos/${REPO}/releases?per_page=30&ts=${Date.now()}`
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS)
  let res
  try {
    res = await fetch(url, {
      cache: 'no-store',
      headers: { Accept: 'application/vnd.github+json' },
      signal: controller.signal,
    })
  } catch {
    throw new Error('offline')
  } finally {
    clearTimeout(timer)
  }
  if (!res.ok) throw new Error(`http-${res.status}`)
  const releases = await res.json()
  if (!Array.isArray(releases)) return null

  let best = null
  for (const rel of releases) {
    if (rel?.draft || rel?.prerelease) continue
    const tag = String(rel?.tag_name ?? '')
    if (!tag.startsWith(TAG_PREFIX)) continue
    const versionCode = parseInt(tag.slice(TAG_PREFIX.length), 10)
    if (!Number.isFinite(versionCode) || versionCode <= 0) continue
    if (best && versionCode <= best.versionCode) continue

    const apk = (rel.assets ?? []).find((a) => String(a?.name ?? '').toLowerCase().endsWith('.apk'))
    if (!apk?.browser_download_url) continue

    // Release name is the versionName ("1.1.0"); fall back to the tag.
    const nameMatch = /(\d+(?:\.\d+)*)\s*$/.exec(String(rel.name ?? ''))
    best = {
      versionCode,
      versionName: nameMatch ? nameMatch[1] : tag.slice(TAG_PREFIX.length),
      apkUrl: apk.browser_download_url,
      apkSize: Number(apk.size) || 0,
      notes: String(rel.body ?? '').trim(),
    }
  }
  return best
}

/** True when the published build is newer than the installed one. */
export function isNewer(remote, installed) {
  return Boolean(remote && installed && remote.versionCode > installed.versionCode)
}

/** Whether Android lets this app open its package installer. */
export async function canInstallPackages() {
  if (!isNativeApp()) return false
  try {
    const r = await UpdateInstaller.canInstall()
    return Boolean(r?.granted)
  } catch {
    // Plugin missing (older shell): let the system installer decide.
    return true
  }
}

/** Open the "Install unknown apps" settings page for this app. */
export async function openInstallSettings() {
  try {
    await UpdateInstaller.openSettings()
  } catch {
    /* nothing else we can do */
  }
}

/**
 * Download the APK into the app cache and open Android's installer.
 *
 * onProgress is called with a 0..1 fraction (or null when the server did not
 * send a content length). Resolves once the installer activity has been
 * started - the user still confirms "Update" in the system dialog.
 */
export async function downloadAndInstall(apkUrl, onProgress) {
  if (!isNativeApp()) throw new Error('not-native')

  let handle = null
  if (onProgress) {
    try {
      handle = await Filesystem.addListener('progress', (ev) => {
        const total = Number(ev?.contentLength) || 0
        if (!total) {
          onProgress(null)
          return
        }
        onProgress(Math.min(1, Math.max(0, Number(ev?.bytes || 0) / total)))
      })
    } catch {
      handle = null
    }
  }

  try {
    const result = await Filesystem.downloadFile({
      url: apkUrl,
      path: APK_FILE,
      directory: Directory.Cache,
      progress: true,
      connectTimeout: 20000,
      readTimeout: 120000,
    })
    if (!result?.path) throw new Error('download-failed')
    await UpdateInstaller.installApk({ path: result.path })
  } finally {
    try {
      await handle?.remove()
    } catch {
      /* already gone */
    }
  }
}
