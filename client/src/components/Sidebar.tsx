import { NavLink } from 'react-router-dom'
import {
  LayoutDashboard, FileText, Receipt,
  Layers3, Grid2X2, EyeOff, Wrench,
  BookOpen, Calendar, Settings,
  Moon, Sun, X, LogOut,
} from 'lucide-react'
import { useApp, useAppActions } from '../store/AppStore'

interface Props {
  open: boolean
  onClose: () => void
  onLogout: () => void
  email: string
}

const NAV_SECTIONS = [
  {
    label: 'MAIN',
    items: [
      { to: '/',           icon: LayoutDashboard, label: 'Dashboard'  },
      { to: '/quotations', icon: FileText,         label: 'Quotations' },
      { to: '/invoices',   icon: Receipt,          label: 'Invoices'   },
    ],
  },
  {
    label: 'PROFILES',
    items: [
      { to: '/profiles/bars',           icon: Layers3,  label: 'Bar Profiles'   },
      { to: '/profiles/aluminium',      icon: Grid2X2,  label: 'Window & Door'  },
      { to: '/profiles/hidden-costs',   icon: EyeOff,   label: 'Hidden Costs'   },
      { to: '/profiles/fixed-services', icon: Wrench,   label: 'Fixed Services' },
    ],
  },
  {
    label: 'FINANCE',
    items: [
      { to: '/accounting', icon: BookOpen, label: 'Accounting' },
      { to: '/calendar',   icon: Calendar, label: 'Calendar'   },
    ],
  },
]

export default function Sidebar({ open, onClose, onLogout, email }: Props) {
  const { state } = useApp()
  const { setTheme } = useAppActions()
  const isDark = state.theme === 'dark'

  return (
    <nav className={`sidebar${open ? ' open' : ''}`}>
      <div className="sidebar-header">
        <div className="sidebar-logo-icon">P+</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div className="sidebar-logo-text">PinnacleCostPlus</div>
          <div className="sidebar-logo-sub">Aluminium Fabrication</div>
        </div>
        <button className="sidebar-close-btn" onClick={onClose}><X size={16} /></button>
      </div>

      <div className="sidebar-nav">
        {NAV_SECTIONS.map(({ label, items }) => (
          <div key={label} className="sidebar-section">
            <div className="sidebar-section-label">{label}</div>
            {items.map(({ to, icon: Icon, label: itemLabel }) => (
              <NavLink key={to} to={to} end={to === '/'}
                className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
                <Icon size={16} />
                <span>{itemLabel}</span>
              </NavLink>
            ))}
          </div>
        ))}
      </div>

      <div className="sidebar-footer">
        <NavLink to="/settings" className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
          <Settings size={16} /><span>Settings</span>
        </NavLink>

        <button className="theme-toggle-btn" onClick={() => setTheme(isDark ? 'light' : 'dark')}>
          {isDark ? <><Sun size={14} /><span>Light Mode</span></> : <><Moon size={14} /><span>Dark Mode</span></>}
        </button>

        {/* User info + logout */}
        {email && (
          <div style={{ marginTop: 8, padding: '8px 10px', borderTop: '1px solid var(--border)' }}>
            <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 6, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{email}</div>
            <button className="theme-toggle-btn" style={{ color: 'var(--danger)', marginTop: 0 }} onClick={onLogout}>
              <LogOut size={14} /><span>Sign Out</span>
            </button>
          </div>
        )}
      </div>
    </nav>
  )
}
