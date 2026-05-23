import { useState } from 'react'
import { apiLogin, apiRegister } from '../lib/api'

interface Props {
  onAuth: (token: string, email: string) => void
}

export default function LoginPage({ onAuth }: Props) {
  const [mode, setMode]       = useState<'login' | 'register'>('login')
  const [email, setEmail]     = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError]     = useState('')

  const submit = async () => {
    setError('')
    if (!email || !password) { setError('Email and password are required'); return }
    if (mode === 'register' && password !== confirm) { setError('Passwords do not match'); return }
    if (mode === 'register' && password.length < 6)  { setError('Password must be at least 6 characters'); return }

    setLoading(true)
    try {
      const fn = mode === 'login' ? apiLogin : apiRegister
      const { token, email: userEmail } = await fn(email, password)
      localStorage.setItem('pcp_token', token)
      localStorage.setItem('pcp_email', userEmail)
      onAuth(token, userEmail)
    } catch (e: any) {
      setError(e.message || 'Something went wrong')
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e: React.KeyboardEvent) => { if (e.key === 'Enter') submit() }

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: 'var(--bg)',
      padding: 20,
    }}>
      <div style={{ width: '100%', maxWidth: 400 }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{
            width: 56, height: 56,
            background: 'var(--accent)',
            borderRadius: 14,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 22, fontWeight: 800, color: '#fff',
            margin: '0 auto 16px',
            boxShadow: 'var(--shadow-accent)',
          }}>P+</div>
          <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '-0.4px' }}>PinnacleCostPlus</div>
          <div style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>Aluminium Fabrication · Costing & Quotation</div>
        </div>

        {/* Card */}
        <div className="card card-p" style={{ boxShadow: 'var(--shadow-lg)' }}>
          {/* Mode tabs */}
          <div style={{ display: 'flex', gap: 4, background: 'var(--bg)', borderRadius: 'var(--radius)', padding: 4, marginBottom: 20 }}>
            {(['login', 'register'] as const).map(m => (
              <button key={m} onClick={() => { setMode(m); setError('') }}
                style={{
                  flex: 1, padding: '8px 0',
                  borderRadius: 'var(--radius-sm)',
                  border: 'none', cursor: 'pointer',
                  fontFamily: 'var(--font)', fontWeight: 700, fontSize: 13,
                  background: mode === m ? 'var(--bg-card)' : 'transparent',
                  color:      mode === m ? 'var(--accent)'  : 'var(--text-muted)',
                  boxShadow:  mode === m ? 'var(--shadow-sm)' : 'none',
                  transition: 'all 0.15s',
                  textTransform: 'capitalize',
                }}>
                {m === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            ))}
          </div>

          {/* Fields */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Email</label>
              <input
                type="email" value={email}
                onChange={e => setEmail(e.target.value)}
                onKeyDown={handleKey}
                placeholder="you@company.com"
                autoComplete="email"
              />
            </div>

            <div className="form-group" style={{ marginBottom: 0 }}>
              <label className="form-label">Password</label>
              <input
                type="password" value={password}
                onChange={e => setPassword(e.target.value)}
                onKeyDown={handleKey}
                placeholder={mode === 'register' ? 'Min. 6 characters' : '••••••••'}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              />
            </div>

            {mode === 'register' && (
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label">Confirm Password</label>
                <input
                  type="password" value={confirm}
                  onChange={e => setConfirm(e.target.value)}
                  onKeyDown={handleKey}
                  placeholder="Re-enter password"
                  autoComplete="new-password"
                />
              </div>
            )}

            {error && (
              <div style={{ background: 'var(--danger-bg)', color: 'var(--danger)', padding: '10px 12px', borderRadius: 'var(--radius)', fontSize: 13, fontWeight: 600 }}>
                {error}
              </div>
            )}

            <button
              className="btn btn-primary btn-lg"
              style={{ width: '100%', marginTop: 4 }}
              onClick={submit}
              disabled={loading}
            >
              {loading ? 'Please wait…' : mode === 'login' ? 'Sign In' : 'Create Account'}
            </button>
          </div>
        </div>

        <p style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-muted)', marginTop: 16 }}>
          Your data is saved securely and accessible from any device.
        </p>
      </div>
    </div>
  )
}
