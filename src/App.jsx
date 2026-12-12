import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import { AuthProvider, useAuth } from './context/AuthContext'
import Login from './screens/Login'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import PageBackdrop from './components/PageBackdrop'
import { Spinner } from './components/UI'
import { WifiOffIcon } from './components/icons'
import { useOnline } from './hooks/useOnline'

import Dashboard from './screens/Dashboard'
import Milk from './screens/Milk'
import MilkEdit from './screens/MilkEdit'
import MilkRecords from './screens/MilkRecords'
import Animals from './screens/Animals'
import AnimalForm from './screens/AnimalForm'
import Money from './screens/Money'
import MoneyForm from './screens/MoneyForm'
import Reports from './screens/Reports'
import Settings from './screens/Settings'
import Users from './screens/Users'

function Chrome({ children }) {
  const { t } = useApp()
  const online = useOnline()
  const loc = useLocation()
  // Every screen shares the illustrated backdrop except Reports, which is
  // dense tables and numbers and reads better on the plain page colour.
  const showBackdrop = !loc.pathname.startsWith('/reports')

  return (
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
      <main className="app-main">{children}</main>
      <BottomNav />
    </div>
  )
}

function Shell() {
  return (
    <Chrome>
      <Routes>
        {/* Home is the landing screen after sign-in. */}
        <Route path="/" element={<Dashboard />} />
        <Route path="/milk" element={<Milk />} />
        {/* "/milk/new" must come before "/milk/:id", otherwise React Router
            treats "new" as an entry id and opens the edit screen with nothing
            to show. */}
        <Route path="/milk/new" element={<Milk />} />
        <Route path="/milk/records" element={<MilkRecords />} />
        <Route path="/milk/:id" element={<MilkEdit />} />
        <Route path="/animals" element={<Animals />} />
        <Route path="/animals/new" element={<AnimalForm />} />
        <Route path="/animals/:id" element={<AnimalForm />} />
        <Route path="/money" element={<Money />} />
        <Route path="/money/:kind/new" element={<MoneyFormRoute />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
        <Route path="/users" element={<Users />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Chrome>
  )
}

function MoneyFormRoute() {
  const loc = useLocation()
  const kind = loc.pathname.includes('/income/') ? 'income' : 'expense'
  return <MoneyForm kind={kind} />
}

export default function App() {
  return (
    <AppProvider>
      <AuthProvider>
        <BrowserRouter>
          <AuthGate />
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
