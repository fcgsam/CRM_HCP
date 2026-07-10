import { useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { fetchHCPs } from '../store/slices/hcpSlice'
import { fetchInteractions } from '../store/slices/interactionSlice'
import { FileText, Clock, Users, Brain } from 'lucide-react'
import styles from './Layout.module.css'

const navItems = [
  { to: '/log', icon: FileText, label: 'Log Interaction' },
  { to: '/history', icon: Clock, label: 'Interaction History' },
  { to: '/hcps', icon: Users, label: 'HCP Directory' },
]

export default function Layout({ children }) {
  const dispatch = useDispatch()

  useEffect(() => {
    dispatch(fetchHCPs())
    dispatch(fetchInteractions())
  }, [dispatch])

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>
          <Brain size={22} className={styles.logoIcon} />
          <div>
            <div className={styles.logoTitle}>AI CRM</div>
            <div className={styles.logoSub}>HCP Module</div>
          </div>
        </div>
        <nav className={styles.nav}>
          {navItems.map(({ to, icon: Icon, label }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                `${styles.navItem} ${isActive ? styles.active : ''}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className={styles.sidebarFooter}>
          <div className={styles.repBadge}>
            <div className={styles.repAvatar}>JD</div>
            <div>
              <div className={styles.repName}>John Doe</div>
              <div className={styles.repRole}>Field Rep – Northeast</div>
            </div>
          </div>
        </div>
      </aside>
      <main className={styles.main}>{children}</main>
    </div>
  )
}
