#!/usr/bin/env node
// Builds the signed release APK and publishes it as a GitHub Release, so the
// family can tap "Update app" in the side drawer and get the new build.
//
//   npm run android:publish -- --notes "What's new in this build"
//   npm run android:publish -- --notes "..." --bump minor
//
// What it does:
//   1. Reads the version to publish from android/version.properties.
//   2. Builds the web bundle, syncs it into android/, runs Gradle assembleRelease.
//   3. Verifies the APK is signed with the expected release certificate.
//   4. Creates the GitHub Release  tag android-v<versionCode>, name <versionName>,
//      body = notes, asset = mishras-dairy-farm-<versionName>.apk.
//   5. Removes older android-v* releases (the updater only reads the latest one).
//   6. Bumps android/version.properties for the next build and commits + pushes it.
//
// Auth: GH_TOKEN / GITHUB_TOKEN env var, or the `gh` CLI, or the git credential
// store for github.com (the same one `git push` already uses).
//
// Every release MUST be signed with android/keystore/release.jks: Android refuses
// to install an update over an app signed with a different key.
import { execFileSync, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ANDROID = path.join(ROOT, 'android')
const VERSION_FILE = path.join(ANDROID, 'version.properties')
const RELEASE_DIR = path.join(ROOT, 'release')
const REPO = 'grey-wolf-git/mishras-dairy-darm'
const TAG_PREFIX = 'android-v'
// SHA-256 of android/keystore/release.jks's certificate. If this changes, the
// family's phones will refuse the update - so the build stops here instead.
const EXPECTED_CERT_SHA256 = '4e6a35f592f627fa01eb1ad7960d33d6987773908f6c2dedc51b3c806e1d508e'

// ---- args ----
const argv = process.argv.slice(2)
const arg = (name, fallback = null) => {
  const i = argv.indexOf(`--${name}`)
  if (i === -1) return fallback
  const v = argv[i + 1]
  return v && !v.startsWith('--') ? v : true
}
const notes = typeof arg('notes', '') === 'string' ? arg('notes', '') : ''
const bumpKind = arg('bump', 'minor')
const keepOld = Boolean(arg('keep-old', false))
const noPush = Boolean(arg('no-push', false))
const dryRun = Boolean(arg('dry-run', false))

const log = (msg) => console.log(`\n▸ ${msg}`)
const fail = (msg) => {
  console.error(`\n✗ ${msg}`)
  process.exit(1)
}

// ---- version file ----
function readVersion() {
  const out = {}
  for (const line of fs.readFileSync(VERSION_FILE, 'utf8').split('\n')) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim())
    if (m) out[m[1]] = m[2].trim()
  }
  return { code: parseInt(out.VERSION_CODE, 10) || 0, name: out.VERSION_NAME || '0.0.0' }
}

function bumpName(name, kind) {
  const parts = name.split('.').map((n) => parseInt(n, 10) || 0)
  while (parts.length < 3) parts.push(0)
  if (kind === 'major') {
    parts[0] += 1
    parts[1] = 0
    parts[2] = 0
  } else if (kind === 'minor') {
    parts[1] += 1
    parts[2] = 0
  } else {
    parts[2] += 1
  }
  return parts.join('.')
}

function writeVersion(code, name) {
  const text = fs.readFileSync(VERSION_FILE, 'utf8')
  const next = text
    .replace(/^VERSION_CODE=.*$/m, `VERSION_CODE=${code}`)
    .replace(/^VERSION_NAME=.*$/m, `VERSION_NAME=${name}`)
  fs.writeFileSync(VERSION_FILE, next)
}

// ---- toolchain ----
function findToolchain() {
  const home = os.homedir()
  const local = path.join(home, '.local', 'share', 'mishras-android')
  const env = { ...process.env }
  if (!env.JAVA_HOME && fs.existsSync(path.join(local, 'jdk', 'bin', 'java'))) {
    env.JAVA_HOME = path.join(local, 'jdk')
  }
  if (!env.ANDROID_HOME && fs.existsSync(path.join(local, 'sdk', 'platforms'))) {
    env.ANDROID_HOME = path.join(local, 'sdk')
    env.ANDROID_SDK_ROOT = env.ANDROID_HOME
  }
  if (env.JAVA_HOME) {
    env.PATH = `${path.join(env.JAVA_HOME, 'bin')}${path.delimiter}${env.PATH}`
  }
  let gradle = env.GRADLE_BIN
  if (!gradle) {
    // Prefer the local Gradle install (the wrapper downloads from GitHub, which
    // can time out); fall back to the project wrapper.
    const localGradle = path.join(local, 'gradle', 'gradle-8.14.3', 'bin', 'gradle')
    gradle = fs.existsSync(localGradle) ? localGradle : path.join(ANDROID, 'gradlew')
  }
  return { env, gradle }
}

function run(cmd, args, opts = {}) {
  log(`${cmd} ${args.join(' ')}`)
  const res = spawnSync(cmd, args, { stdio: 'inherit', ...opts })
  if (res.status !== 0) fail(`${path.basename(cmd)} failed with exit code ${res.status}`)
}

function capture(cmd, args, opts = {}) {
  return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], ...opts }).trim()
}

// ---- GitHub auth ----
function getToken() {
  if (process.env.GH_TOKEN) return process.env.GH_TOKEN
  if (process.env.GITHUB_TOKEN) return process.env.GITHUB_TOKEN
  try {
    const t = capture('gh', ['auth', 'token'])
    if (t) return t
  } catch {
    /* gh not installed or not logged in */
  }
  try {
    const out = execFileSync('git', ['credential', 'fill'], {
      input: 'protocol=https\nhost=github.com\n\n',
      encoding: 'utf8',
      stdio: ['pipe', 'pipe', 'ignore'],
      cwd: ROOT,
    })
    const m = /^password=(.+)$/m.exec(out)
    if (m) return m[1].trim()
  } catch {
    /* no stored credential */
  }
  return ''
}

async function gh(token, method, url, body, extraHeaders = {}) {
  // Plain objects are JSON request bodies; Buffers are raw uploads (APK).
  const isJson = body !== undefined && body !== null && !Buffer.isBuffer(body)
  const res = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(isJson ? { 'Content-Type': 'application/json' } : {}),
      ...extraHeaders,
    },
    body: isJson ? JSON.stringify(body) : body,
  })
  const text = await res.text()
  let data = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = text
  }
  return { ok: res.ok, status: res.status, data }
}

// ---- main ----
async function main() {
  if (!fs.existsSync(path.join(ANDROID, 'keystore.properties'))) {
    fail('android/keystore.properties is missing - release signing is not configured.')
  }
  const { env, gradle } = findToolchain()
  const version = readVersion()
  if (!version.code) fail('VERSION_CODE missing in android/version.properties')
  const tag = `${TAG_PREFIX}${version.code}`
  const apkName = `mishras-dairy-farm-${version.name}.apk`

  log(`Publishing ${version.name} (versionCode ${version.code}) as ${tag}`)

  // 1. web build + capacitor sync
  run('npm', ['run', 'build'], { cwd: ROOT, env })
  run('npx', ['cap', 'sync', 'android'], { cwd: ROOT, env })

  // 2. signed release APK
  run(gradle, ['assembleRelease', '--console=plain', '--no-daemon'], { cwd: ANDROID, env })

  const apkPath = path.join(ANDROID, 'app', 'build', 'outputs', 'apk', 'release', 'app-release.apk')
  if (!fs.existsSync(apkPath)) fail(`APK not found at ${apkPath}`)

  // 3. verify signature + certificate + version
  const sdk = env.ANDROID_HOME
  const bt = sdk && path.join(sdk, 'build-tools', '36.0.0')
  if (bt && fs.existsSync(bt)) {
    const certOut = capture(path.join(bt, 'apksigner'), ['verify', '--print-certs', apkPath], { env })
    const sha = /Signer #1 certificate SHA-256 digest: ([0-9a-f]+)/i.exec(certOut)?.[1]?.toLowerCase()
    if (sha !== EXPECTED_CERT_SHA256) {
      fail(
        `APK is signed with the wrong key (${sha || 'unsigned'}).\n` +
          'Phones with the current app will refuse this update. Restore android/keystore/release.jks.',
      )
    }
    const badging = capture(path.join(bt, 'aapt2'), ['dump', 'badging', apkPath], { env })
    const vc = /versionCode='(\d+)'/.exec(badging)?.[1]
    const vn = /versionName='([^']+)'/.exec(badging)?.[1]
    if (vc !== String(version.code) || vn !== version.name) {
      fail(`APK reports ${vn} (${vc}) but version.properties says ${version.name} (${version.code}).`)
    }
    log(`APK verified: signed with the release key, ${vn} (${vc}), ${(fs.statSync(apkPath).size / 1048576).toFixed(1)} MB`)
  } else {
    console.warn('! build-tools not found - skipping APK signature verification')
  }

  fs.mkdirSync(RELEASE_DIR, { recursive: true })
  const outPath = path.join(RELEASE_DIR, apkName)
  fs.copyFileSync(apkPath, outPath)
  log(`APK copied to ${path.relative(ROOT, outPath)}`)

  if (dryRun) {
    log('--dry-run: stopping before uploading to GitHub')
    return
  }

  // 4. GitHub release
  const token = getToken()
  if (!token) {
    fail(
      'No GitHub token found.\n' +
        'Set GH_TOKEN (a fine-grained token with "Contents: Read and write" on this repo), or\n' +
        'install and log in to the GitHub CLI (`gh auth login`), or store a credential for github.com.',
    )
  }
  const api = 'https://api.github.com'

  const existing = await gh(token, 'GET', `${api}/repos/${REPO}/releases/tags/${tag}`)
  if (existing.ok) {
    fail(`Release ${tag} already exists. Bump VERSION_CODE in android/version.properties first.`)
  }

  log(`Creating GitHub release ${tag}`)
  const created = await gh(token, 'POST', `${api}/repos/${REPO}/releases`, {
    tag_name: tag,
    target_commitish: 'master',
    name: version.name,
    body: notes || `Mishra's Dairy Farm ${version.name}`,
    draft: false,
    prerelease: false,
  })
  if (!created.ok) fail(`Could not create release: ${created.status} ${JSON.stringify(created.data)}`)
  const releaseId = created.data.id

  log(`Uploading ${apkName}`)
  const apk = fs.readFileSync(outPath)
  const uploaded = await gh(
    token,
    'POST',
    `https://uploads.github.com/repos/${REPO}/releases/${releaseId}/assets?name=${encodeURIComponent(apkName)}`,
    apk,
    { 'Content-Type': 'application/vnd.android.package-archive' },
  )
  if (!uploaded.ok) {
    fail(
      `Release ${tag} was created but the APK upload failed (${uploaded.status} ${JSON.stringify(uploaded.data)}).\n` +
        `Upload release/${apkName} manually on the GitHub releases page.`,
    )
  }
  log(`Published: https://github.com/${REPO}/releases/tag/${tag}`)

  // 5. remove older android-v* releases so only the latest stays listed
  if (!keepOld) {
    const list = await gh(token, 'GET', `${api}/repos/${REPO}/releases?per_page=50`)
    if (list.ok && Array.isArray(list.data)) {
      for (const rel of list.data) {
        if (rel.id !== releaseId && String(rel.tag_name).startsWith(TAG_PREFIX)) {
          await gh(token, 'DELETE', `${api}/repos/${REPO}/releases/${rel.id}`)
          await gh(token, 'DELETE', `${api}/repos/${REPO}/git/refs/tags/${rel.tag_name}`)
          log(`Removed old release ${rel.tag_name}`)
        }
      }
    }
  }

  // 6. bump for the next build and commit the bump
  const nextCode = version.code + 1
  const nextName = bumpName(version.name, bumpKind)
  writeVersion(nextCode, nextName)
  log(`Next build will be ${nextName} (versionCode ${nextCode})`)
  if (!noPush) {
    const git = (args) => spawnSync('git', args, { cwd: ROOT, stdio: 'inherit' })
    const add = git(['add', 'android/version.properties'])
    const commit =
      add.status === 0
        ? git(['commit', '-m', `Bump Android version to ${nextName} (${nextCode}) after publishing ${version.name}`])
        : add
    if (commit.status !== 0) {
      console.warn('! Could not commit the version bump - commit android/version.properties yourself.')
    } else if (git(['push']).status !== 0) {
      console.warn('! Could not push the version bump - push master yourself.')
    }
  }
  log('Done. Family phones on an older build will see the update under "Update app" in the side menu.')
}

main().catch((err) => fail(err?.stack || String(err)))
