import { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AppProvider, useApp } from './store/AppStore'
import { apiVerify, apiLoadData } from './lib/api'
import AppLayout from './components/AppLayout'
import LoginPage from './pages/LoginPage'
import Dashboard from './pages/Dashboard'
import QuotationsPage from './pages/QuotationsPage'
import InvoicesPage from './pages/InvoicesPage'
import BarProfilesPage from './pages/profiles/BarProfilesPage'
import AluminiumProfilesPage from './pages/profiles/AluminiumProfilesPage'
import HiddenCostsPage from './pages/profiles/HiddenCostsPage'
import FixedServicesPage from './pages/profiles/FixedServicesPage'
import AccountingPage from './pages/AccountingPage'
import CalendarPage from './pages/CalendarPage'
import SettingsPage from './pages/SettingsPage'

// ── Auth gate wrapping the app ─────────────────────────────────────────────
function AuthGate() {
  const { dispatch, syncStatus } = useApp()
  const [authState, setAuthState] = useState<'checking' | 'authed' | 'guest'>('checking')
  const [email, setEmail]         = useState('')

  useEffect(() => {
    const token     = localStorage.getItem('pcp_token')
    const savedEmail = localStorage.getItem('pcp_email') || ''

    if (!token) { setAuthState('guest'); return }

    // Verify token with server
    apiVerify()
      .then(({ email: e }) => {
        setEmail(e || savedEmail)
        // Load latest data from server
        return apiLoadData()
      })
      .then(({ data }) => {
        if (data) dispatch({ type: 'HYDRATE', payload: data })
        setAuthState('authed')
      })
      .catch(() => {
        // Server unreachable — still let them in with local data
        setEmail(savedEmail)
        setAuthState('authed')
      })
  }, [])

  const handleAuth = (token: string, userEmail: string) => {
    setEmail(userEmail)
    // Load server data after login
    apiLoadData()
      .then(({ data }) => { if (data) dispatch({ type: 'HYDRATE', payload: data }) })
      .catch(() => {})
      .finally(() => setAuthState('authed'))
  }

  const handleLogout = () => {
    localStorage.removeItem('pcp_token')
    localStorage.removeItem('pcp_email')
    setAuthState('guest')
    setEmail('')
  }

  if (authState === 'checking') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg)' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 48, height: 48, background: 'var(--accent)', borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, fontWeight: 800, color: '#fff', margin: '0 auto 12px' }}>P+</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading…</div>
        </div>
      </div>
    )
  }

  if (authState === 'guest') {
    return <LoginPage onAuth={handleAuth} />
  }

  return (
    <BrowserRouter>
      {/* Sync status indicator */}
      {syncStatus !== 'idle' && (
        <div style={{
          position: 'fixed', top: 12, right: 16, zIndex: 999,
          padding: '5px 12px', borderRadius: 20, fontSize: 12, fontWeight: 600,
          background: syncStatus === 'saving' ? 'var(--warning-bg)'  : syncStatus === 'saved' ? 'var(--success-bg)' : 'var(--danger-bg)',
          color:      syncStatus === 'saving' ? 'var(--warning)'     : syncStatus === 'saved' ? 'var(--success)'    : 'var(--danger)',
          border:     `1px solid ${syncStatus === 'saving' ? 'var(--warning)' : syncStatus === 'saved' ? 'var(--success)' : 'var(--danger)'}`,
        }}>
          {syncStatus === 'saving' ? '⏳ Saving…' : syncStatus === 'saved' ? '✓ Saved' : '⚠ Sync error'}
        </div>
      )}

      <Routes>
        <Route element={<AppLayout onLogout={handleLogout} email={email} />}>
          <Route path="/"                         element={<Dashboard />}           />
          <Route path="/quotations"               element={<QuotationsPage />}      />
          <Route path="/invoices"                 element={<InvoicesPage />}        />
          <Route path="/profiles/bars"            element={<BarProfilesPage />}     />
          <Route path="/profiles/aluminium"       element={<AluminiumProfilesPage />} />
          <Route path="/profiles/hidden-costs"    element={<HiddenCostsPage />}     />
          <Route path="/profiles/fixed-services"  element={<FixedServicesPage />}   />
          <Route path="/accounting"               element={<AccountingPage />}      />
          <Route path="/calendar"                 element={<CalendarPage />}        />
          <Route path="/settings"                 element={<SettingsPage />}        />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default function App() {
  return (
    <AppProvider>
      <AuthGate />
    </AppProvider>
  )
}
