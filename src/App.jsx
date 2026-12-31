import { lazy, Suspense, useEffect, useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { AnimatePresence, LazyMotion, domMax, m, MotionConfig } from 'framer-motion'
import { AppProvider, useApp } from './context/AppContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './screens/Login'
import Header from './components/Header'
import PageBackdrop from './components/PageBackdrop'
import { Skeleton, SnackbarProvider, Spinner } from './components/UI'
import { WifiOffIcon } from './components/icons'
import { pageVariants } from './lib/motion'
import { useOnline } from './hooks/useOnline'

// Home and the five main tab screens are small enough to ship in the first
// bundle so the app opens instantly. Everything behind a tap - the forms,
// the record editors, Reports (the heaviest screen) and People - is split
// out and fetched on demand, which roughly halves the cold-start download.
import Dashboard from './screens/Dashboard'
import Milk from './screens/Milk'
import Animals from './screens/Animals'
import Money from './screens/Money'

const MilkEdit = lazy(() => import('./screens/MilkEdit'))
const MilkRecords = lazy(() => import('./screens/MilkRecords'))
const MilkSeparate = lazy(() => import('./screens/MilkSeparate'))
const AnimalForm = lazy(() => import('./screens/AnimalForm'))
const MoneyForm = lazy(() => import('./screens/MoneyForm'))
const MoneyRecords = lazy(() => import('./screens/MoneyRecords'))
const Reports = lazy(() => import('./screens/Reports'))
const Settings = lazy(() => import('./screens/Settings'))
const Users = lazy(() => import('./screens/Users'))

/** The quiet placeholder shown while a split screen chunk downloads. */
function RouteFallback() {
  return (
    <div className="screen route-fallback" aria-busy="true">
      <Skeleton w="42%" h={22} r={8} style={{ margin: '4px 2px 14px' }} />
      <div className="card">
        <Skeleton w="55%" h={14} r={7} />
        <div style={{ marginTop: 10 }}>
          <Skeleton w="100%" h={44} r={14} />
        </div>
        <div style={{ marginTop: 12 }}>
          <Skeleton w="100%" h={44} r={14} />
        </div>
        <div style={{ marginTop: 12 }}>
          <Skeleton w="70%" h={44} r={14} />
        </div>
      </div>
    </div>
  )
}

// Routes that are top-level tabs: a left-edge swipe-back does nothing there.
const TAB_ROOTS = new Set(['/', '/milk', '/animals', '/money', '/reports'])

/**
 * Android-style edge-swipe back. A rightward drag that starts within ~28px of
 * the left edge and travels 70px+ pops history, the same gesture the system
 * uses for its own back. Vertical drags and in-grid horizontal swipes (the
 * Animals pager, carousels) are left alone: the swipe must start at the edge
 * and be clearly horizontal.
 */
function useSwipeBack() {
  const loc = useLocation()
  const nav = useNavigate()
  const locRef = useRef(loc)
  locRef.current = loc

  useEffect(() => {
    let start = null
    const onStart = (e) => {
      if (e.touches.length !== 1) return
      const t = e.touches[0]
      start = t.clientX <= 28 ? { x: t.clientX, y: t.clientY, t: Date.now() } : null
    }
    const onEnd = (e) => {
      const s = start
      start = null
      if (!s) return
      if (TAB_ROOTS.has(locRef.current.pathname)) return
      const t = e.changedTouches[0]
      const dx = t.clientX - s.x
      const dy = t.clientY - s.y
      if (dx > 70 && Math.abs(dy) < 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && Date.now() - s.t < 700) {
        // Only go back when there is history to go back to; a deep link
        // falls through to the tab it belongs to.
        if (window.history.length > 1) nav(-1)
      }
    }
    document.addEventListener('touchstart', onStart, { passive: true })
    document.addEventListener('touchend', onEnd, { passive: true })
    return () => {
      document.removeEventListener('touchstart', onStart)
      document.removeEventListener('touchend', onEnd)
    }
  }, [nav])
}

function Chrome({ children }) {
  const { t } = useApp()
  const online = useOnline()
  const loc = useLocation()
  useSwipeBack()
  // Every screen shares the illustrated backdrop except Reports, which is
  // dense tables and numbers and reads better on the plain page colour.
  const showBackdrop = !loc.pathname.startsWith('/reports')

  return (
    <SnackbarProvider>
      <div className="app">
        {showBackdrop && <PageBackdrop />}
        <Header />
        {!online && (
          <div className="offline-banner">
            <span className="nav-icon" aria-hidden="true">
              <WifiOffIcon size={15} />
            </span>
            <span>{t('offlineBanner')}</span>
          </div>
        )}
        <main className="app-main">
          <Suspense fallback={<RouteFallback />}>{children}</Suspense>
        </main>
      </div>
    </SnackbarProvider>
  )
}

function Shell() {
  const loc = useLocation()
  return (
    <Chrome>
      {/* Each route fades/slides in and out (`mode="wait"` so the old screen
          leaves before the new one arrives). `location={loc}` on Routes keeps
          the exiting copy showing the screen it belongs to. */}
      <AnimatePresence mode="wait" initial={false}>
        <m.div
          key={loc.pathname}
          className="route-stage"
          variants={pageVariants}
          initial="initial"
          animate="animate"
          exit="exit"
        >
          <Routes location={loc}>
            {/* Home is the landing screen after sign-in. */}
            <Route path="/" element={<Dashboard />} />
            <Route path="/milk" element={<Milk />} />
            {/* "/milk/new" must come before "/milk/:id", otherwise React Router
                treats "new" as an entry id and opens the edit screen with nothing
                to show. */}
            <Route path="/milk/new" element={<Milk />} />
            <Route path="/milk/records" element={<MilkRecords />} />
            <Route path="/milk/separate" element={<MilkSeparate />} />
            <Route path="/milk/:id" element={<MilkEdit />} />
            <Route path="/animals" element={<Animals />} />
            <Route path="/animals/new" element={<AnimalForm />} />
            <Route path="/animals/:id" element={<AnimalForm />} />
            <Route path="/money" element={<Money />} />
            <Route path="/money/:kind/new" element={<MoneyFormRoute />} />
            <Route path="/money/:kind/records" element={<MoneyRecordsRoute />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/users" element={<Users />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </m.div>
      </AnimatePresence>
    </Chrome>
  )
}

function MoneyFormRoute() {
  const loc = useLocation()
  const kind = loc.pathname.includes('/income/') ? 'income' : 'expense'
  return <MoneyForm kind={kind} />
}

function MoneyRecordsRoute() {
  const loc = useLocation()
  const kind = loc.pathname.includes('/income/') ? 'income' : 'expense'
  return <MoneyRecords kind={kind} />
}

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <BrowserRouter>
          {/* LazyMotion + domMax loads framer's animation/layout features
              once for every `m.*` component in the app (layoutId pills need
              domMax). reducedMotion="user" honours the phone's "Remove
              animations" accessibility setting automatically. */}
          <LazyMotion features={domMax} strict>
            <MotionConfig reducedMotion="user">
              <AuthGate />
            </MotionConfig>
          </LazyMotion>
        </BrowserRouter>
      </AuthProvider>
    </AppProvider>
  )
}

function AuthGate() {
  const { user, authReady } = useAuth()

  if (!authReady) {
    return (
      <div className="app">
        <Spinner />
      </div>
    )
  }

  // Not signed in -> login. Signing in always lands on Home ("/").
  if (!user) return <Login />

  return <Shell />
}
