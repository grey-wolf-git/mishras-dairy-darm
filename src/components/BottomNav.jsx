import { NavLink } from 'react-router-dom'
import { useApp } from '../context/AppContext'

const ITEMS = [
  { to: '/', key: 'navHome', icon: '🏠', end: true },
  { to: '/milk', key: 'navMilk', icon: '🥛' },
  { to: '/animals', key: 'navAnimals', icon: '🐄' },
  { to: '/money', key: 'navMoney', icon: '₹' },
  { to: '/reports', key: 'navReports', icon: '📊' },
]

export default function BottomNav() {
  const { t } = useApp()

  return (
    <nav className="bottom-nav">
      {ITEMS.map((item) => (
        <NavLink
          key={item.to}
          to={item.to}
          end={item.end}
          className={({ isActive }) => (isActive ? 'active' : '')}
        >
          <span className="nav-icon" aria-hidden="true">
            {item.icon}
          </span>
          {t(item.key)}
        </NavLink>
      ))}
    </nav>
  )
}
