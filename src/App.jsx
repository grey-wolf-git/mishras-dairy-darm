import { BrowserRouter, Routes, Route, Navigate, Link, useLocation } from 'react-router-dom'
import { AppProvider, useApp } from './context/AppContext'
import { useAuthUser } from './screens/Login'
import Login from './screens/Login'
import Header from './components/Header'
import BottomNav from './components/BottomNav'
import { Spinner } from './components/UI'
import { useOnline } from './hooks/useOnline'

import Dashboard from './screens/Dashboard'
import Milk from './screens/Milk'
import Animals from './screens/Animals'
import AnimalForm from './screens/AnimalForm'
import Money from './screens/Money'
import MoneyForm from './screens/MoneyForm'
import Reports from './screens/Reports'
import Settings from './screens/Settings'

const TITLES = {
  '/': 'appName',
  '/milk': 'milk',
  '/milk/new': 'milkEntry',
  '/animals': 'animals',
  '/animals/new': 'addAnimal',
  '/money': 'money',
  '/money/expense/new': 'addExpense',
  '/money/income/new': 'addIncome',
  '/reports': 'reports',
  '/settings': 'settings',
}

function Chrome({ children }) {
  const { t } = useApp()
  const online = useOnline()
  const loc = useLocation()
  const titleKey = TITLES[loc.pathname]

  return (
    <div className="app">
      <Header
        subtitle={titleKey ? `${t(titleKey)} · ${t('tagline')}` : t('tagline')}
        right={
          <Link to="/settings" className="icon-btn" aria-label={t('settings')}>
            ⚙
          </Link>
        }
      />
      {!online && (
        <div className="offline-banner">
          <span aria-hidden="true">📴</span>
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
        <Route path="/" element={<Dashboard />} />
        <Route path="/milk" element={<Milk />} />
        <Route path="/animals" element={<Animals />} />
        <Route path="/animals/new" element={<AnimalForm />} />
        <Route path="/animals/:id" element={<AnimalForm />} />
        <Route path="/money" element={<Money />} />
        <Route path="/money/:kind/new" element={<MoneyFormRoute />} />
        <Route path="/reports" element={<Reports />} />
        <Route path="/settings" element={<Settings />} />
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
      <BrowserRouter>
        <AuthGate />
      </BrowserRouter>
    </AppProvider>
  )
}

function AuthGate() {
  const { user, ready } = useAuthUser()

  if (!ready) {
    return (
      <div className="app">
        <Spinner />
      </div>
    )
  }

  if (!user) return <Login />

  return <Shell />
}
