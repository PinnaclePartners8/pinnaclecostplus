import { useLocation } from 'react-router-dom'
import { Menu, Plus } from 'lucide-react'
import { useNavigate } from 'react-router-dom'

interface TopBarProps {
  onMenuClick: () => void
}

const PAGE_TITLES: Record<string, string> = {
  '/':                          'Dashboard',
  '/quotations':                'Quotations',
  '/invoices':                  'Invoices',
  '/profiles/bars':             'Bar Profiles',
  '/profiles/aluminium':        'Window & Door Profiles',
  '/profiles/hidden-costs':     'Hidden Cost Profiles',
  '/profiles/fixed-services':   'Fixed Services',
  '/accounting':                'Accounting',
  '/calendar':                  'Calendar',
  '/settings':                  'Settings',
}

export default function TopBar({ onMenuClick }: TopBarProps) {
  const location = useLocation()
  const navigate = useNavigate()
  const title = PAGE_TITLES[location.pathname] ?? 'PinnacleCostPlus'

  return (
    <header className="top-bar">
      <button
        className="top-bar-menu-btn"
        onClick={onMenuClick}
        aria-label="Open navigation menu"
      >
        <Menu size={20} />
      </button>

      <div className="top-bar-logo">
        <span className="top-bar-logo-icon">P+</span>
        <span className="top-bar-title">{title}</span>
      </div>

      {/* Quick action: new quotation */}
      <button
        className="top-bar-action-btn"
        onClick={() => navigate('/quotations')}
        aria-label="New quotation"
      >
        <Plus size={18} />
      </button>
    </header>
  )
}
