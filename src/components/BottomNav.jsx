import { NavLink } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ChartIcon, CowIcon, HomeIcon, MilkIcon, RupeeIcon } from './icons'

// Icons are SVG components, not emoji: see the note at the top of ./icons.
const ITEMS = [
  { to: '/', key: 'navHome', Icon: HomeIcon, end: true },
  { to: '/milk', key: 'navMilk', Icon: MilkIcon },
  { to: '/animals', key: 'navAnimals', Icon: CowIcon },
  { to: '/money', key: 'navMoney', Icon: RupeeIcon },
  { to: '/reports', key: 'navReports', Icon: ChartIcon },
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
            <item.Icon size={21} />
          </span>
          {t(item.key)}
        </NavLink>
      ))}
    </nav>
  )
}
