import { NavLink } from 'react-router-dom'
import { useApp } from '../context/AppContext'
import { ChartIcon, HomeIcon, MilkIcon, RupeeIcon } from './icons'

// Nav icons are SVG components (see ./icons), except the Animals tab: the cow
// and buffalo stay as emoji on purpose, because the farm prefers those two and
// recognises them instantly. See typeEmoji() in ../constants.
const ITEMS = [
  { to: '/', key: 'navHome', Icon: HomeIcon, end: true },
  { to: '/milk', key: 'navMilk', Icon: MilkIcon },
  // Cow/buffalo glyphs stay emoji on purpose - see typeEmoji() in constants.
  { to: '/animals', key: 'navAnimals', emoji: '🐄' },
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
            {item.emoji ? (
              <span className="emoji-glyph" style={{ fontSize: '1.15rem' }}>
                {item.emoji}
              </span>
            ) : (
              <item.Icon size={21} />
            )}
          </span>
          {t(item.key)}
        </NavLink>
      ))}
    </nav>
  )
}
