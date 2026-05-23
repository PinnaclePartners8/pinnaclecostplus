import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useApp } from '../store/AppStore'
import {
  FileText, Receipt, TrendingUp, AlertCircle,
  ChevronRight, CheckCircle2, Circle,
  Plus, Layers3, Grid2X2,
} from 'lucide-react'

// ── Status colour map ──────────────────────────────────────────────────────
const Q_STATUS_COLOR: Record<string, string> = {
  draft:    'var(--text-muted)',
  sent:     'var(--info)',
  accepted: 'var(--success)',
  declined: 'var(--danger)',
  invoiced: 'var(--accent)',
}
const INV_STATUS_COLOR: Record<string, string> = {
  unpaid:   'var(--danger)',
  partial:  'var(--warning)',
  paid:     'var(--success)',
}

// ── Donut chart SVG ────────────────────────────────────────────────────────
interface DonutSegment { label: string; value: number; color: string }

function DonutChart({ segments, size = 96 }: { segments: DonutSegment[]; size?: number }) {
  const total = segments.reduce((s, seg) => s + seg.value, 0)
  const cx = size / 2
  const cy = size / 2
  const r = size * 0.34
  const sw = size * 0.15
  const circ = 2 * Math.PI * r

  if (total === 0) {
    return (
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
        <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border)" strokeWidth={sw} />
        <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central"
          fontSize={size * 0.18} fontWeight="800" fill="var(--text-muted)">0</text>
      </svg>
    )
  }

  let offset = 0
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {segments.map((seg, i) => {
        const pct = seg.value / total
        const dash = pct * circ
        const gap  = circ - dash
        const rotate = offset * 360 - 90
        offset += pct
        return (
          <circle key={i}
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke={seg.color}
            strokeWidth={sw}
            strokeDasharray={`${dash} ${gap}`}
            transform={`rotate(${rotate} ${cx} ${cy})`}
            strokeLinecap="round"
          />
        )
      })}
      <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central"
        fontSize={size * 0.22} fontWeight="800" fill="var(--text)"
        style={{ fontFamily: 'var(--font)' }}>
        {total}
      </text>
    </svg>
  )
}

// ── Getting started step ───────────────────────────────────────────────────
interface SetupStep { done: boolean; label: string; sub: string; to: string }

function SetupStep({ done, label, sub, to }: SetupStep) {
  return (
    <Link to={to} className="setup-step">
      <div className={`setup-step-icon${done ? ' done' : ''}`}>
        {done
          ? <CheckCircle2 size={18} />
          : <Circle size={18} />
        }
      </div>
      <div className="setup-step-body">
        <div className="setup-step-label">{label}</div>
        <div className="setup-step-sub">{sub}</div>
      </div>
      <ChevronRight size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />
    </Link>
  )
}

// ── Main Dashboard ─────────────────────────────────────────────────────────
export default function Dashboard() {
  const { state } = useApp()
  const navigate = useNavigate()
  const { quotations, invoices, barProfiles, aluminiumProfiles, companyInfo } = state

  // ── KPI calculations ─────────────────────────────────────────────────────
  const kpis = useMemo(() => {
    const totalQuoted = quotations.reduce((s, q) => s + q.grandTotal, 0)
    const totalInvoiced = invoices.reduce((s, i) => s + i.grandTotal, 0)
    const totalPaid = invoices.reduce((s, i) => s + i.amountPaid, 0)
    const outstanding = totalInvoiced - totalPaid
    return { totalQuoted, totalInvoiced, totalPaid, outstanding }
  }, [quotations, invoices])

  // ── Quotation status breakdown for donut ─────────────────────────────────
  const qStatusBreakdown = useMemo(() => {
    const counts: Record<string, number> = {}
    quotations.forEach(q => { counts[q.status] = (counts[q.status] || 0) + 1 })
    return Object.entries(counts).map(([status, value]) => ({
      label: status,
      value,
      color: Q_STATUS_COLOR[status] ?? 'var(--text-muted)',
    }))
  }, [quotations])

  // ── Setup checklist ───────────────────────────────────────────────────────
  const setupDone =
    !!companyInfo.name &&
    barProfiles.length > 0 &&
    aluminiumProfiles.length > 0 &&
    quotations.length > 0

  const setupSteps: SetupStep[] = [
    {
      done:  !!companyInfo.name,
      label: 'Company information',
      sub:   companyInfo.name || 'Set your company name, logo, and contact details',
      to:    '/settings',
    },
    {
      done:  barProfiles.length > 0,
      label: 'Create bar profiles',
      sub:   barProfiles.length > 0
        ? `${barProfiles.length} profile${barProfiles.length > 1 ? 's' : ''} created`
        : 'Add aluminium bar sizes, prices and usage rules',
      to:    '/profiles/bars',
    },
    {
      done:  aluminiumProfiles.length > 0,
      label: 'Create window & door profiles',
      sub:   aluminiumProfiles.length > 0
        ? `${aluminiumProfiles.length} profile${aluminiumProfiles.length > 1 ? 's' : ''} created`
        : 'Define sliding, opening, fixed and awning configurations',
      to:    '/profiles/aluminium',
    },
    {
      done:  quotations.length > 0,
      label: 'Create your first quotation',
      sub:   quotations.length > 0
        ? `${quotations.length} quotation${quotations.length > 1 ? 's' : ''} created`
        : 'Generate a professional quote on-site in minutes',
      to:    '/quotations',
    },
  ]

  const currency = companyInfo.currency || 'Rs'
  const fmt = (n: number) => `${currency} ${n.toLocaleString('en-MU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <div className="dashboard">

      {/* ── Page header ─────────────────────────────────────────────── */}
      <div className="page-header">
        <div className="page-header-left">
          <h1>{companyInfo.name ? `${companyInfo.name}` : 'PinnacleCostPlus'}</h1>
          <p>Aluminium Fabrication · Costing & Quotation</p>
        </div>
        <button className="btn btn-primary" onClick={() => navigate('/quotations')}>
          <Plus size={15} />
          New Quotation
        </button>
      </div>

      {/* ── KPI Cards ────────────────────────────────────────────────── */}
      <div className="kpi-row">
        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">Total Quoted</span>
            <div className="kpi-icon kpi-icon-blue"><FileText size={16} /></div>
          </div>
          <div className="kpi-value">{fmt(kpis.totalQuoted)}</div>
          <div className="kpi-sub">{quotations.length} quotation{quotations.length !== 1 ? 's' : ''}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">Total Invoiced</span>
            <div className="kpi-icon kpi-icon-orange"><Receipt size={16} /></div>
          </div>
          <div className="kpi-value">{fmt(kpis.totalInvoiced)}</div>
          <div className="kpi-sub">{invoices.length} invoice{invoices.length !== 1 ? 's' : ''}</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">Payments Received</span>
            <div className="kpi-icon kpi-icon-green"><TrendingUp size={16} /></div>
          </div>
          <div className="kpi-value" style={{ color: 'var(--success)' }}>{fmt(kpis.totalPaid)}</div>
          <div className="kpi-sub">Collected to date</div>
        </div>

        <div className="kpi-card">
          <div className="kpi-card-header">
            <span className="kpi-label">Outstanding</span>
            <div className="kpi-icon kpi-icon-red"><AlertCircle size={16} /></div>
          </div>
          <div className="kpi-value" style={{ color: kpis.outstanding > 0 ? 'var(--danger)' : 'var(--text)' }}>
            {fmt(kpis.outstanding)}
          </div>
          <div className="kpi-sub">Pending collection</div>
        </div>
      </div>

      {/* ── Main grid ────────────────────────────────────────────────── */}
      <div className="dashboard-grid">

        {/* ── Left column ──────────────────────────────────────────── */}
        <div className="dashboard-col-left">

          {/* Getting started */}
          {!setupDone && (
            <div className="card card-p">
              <div className="card-header" style={{ padding: '0 0 14px', border: 'none', marginBottom: 4 }}>
                <div className="accent-dot" />
                <span>Getting Started</span>
                <span style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--text-muted)' }}>
                  {setupSteps.filter(s => s.done).length}/{setupSteps.length} complete
                </span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                {setupSteps.map((step) => (
                  <SetupStep key={step.to} {...step} />
                ))}
              </div>
            </div>
          )}

          {/* Recent Quotations */}
          <div className="card">
            <div className="card-header">
              <FileText size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Recent Quotations</span>
              <Link to="/quotations" className="card-header-link">
                View all <ChevronRight size={13} />
              </Link>
            </div>
            {quotations.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 20px' }}>
                <div className="empty-state-icon"><FileText size={20} /></div>
                <h3>No quotations yet</h3>
                <p>Create your first quotation to get started</p>
                <button className="btn btn-primary btn-sm" style={{ marginTop: 8 }}
                  onClick={() => navigate('/quotations')}>
                  <Plus size={13} /> Create Quotation
                </button>
              </div>
            ) : (
              <div className="recent-list">
                {quotations.slice(0, 6).map(q => (
                  <div key={q.id} className="recent-list-item">
                    <div className="recent-list-left">
                      <div className="recent-list-num">{q.number}</div>
                      <div className="recent-list-client">{q.client.name}</div>
                    </div>
                    <div className="recent-list-right">
                      <div className="recent-list-amount">{fmt(q.grandTotal)}</div>
                      <span
                        className="badge"
                        style={{
                          background: Q_STATUS_COLOR[q.status] + '22',
                          color: Q_STATUS_COLOR[q.status],
                        }}
                      >
                        {q.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent Invoices */}
          <div className="card">
            <div className="card-header">
              <Receipt size={16} style={{ color: 'var(--accent)' }} aria-hidden="true" />
              <span>Recent Invoices</span>
              <Link to="/invoices" className="card-header-link">
                View all <ChevronRight size={13} />
              </Link>
            </div>
            {invoices.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 20px' }}>
                <div className="empty-state-icon"><Receipt size={20} /></div>
                <h3>No invoices yet</h3>
                <p>Convert a quotation to an invoice</p>
              </div>
            ) : (
              <div className="recent-list">
                {invoices.slice(0, 5).map(inv => (
                  <div key={inv.id} className="recent-list-item">
                    <div className="recent-list-left">
                      <div className="recent-list-num">{inv.invoiceNumber}</div>
                      <div className="recent-list-client">{inv.client.name}</div>
                    </div>
                    <div className="recent-list-right">
                      <div className="recent-list-amount">{fmt(inv.grandTotal)}</div>
                      <span
                        className="badge"
                        style={{
                          background: INV_STATUS_COLOR[inv.status] + '22',
                          color: INV_STATUS_COLOR[inv.status],
                        }}
                      >
                        {inv.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* ── Right column ─────────────────────────────────────────── */}
        <div className="dashboard-col-right">

          {/* Quotation status donut */}
          <div className="card card-p">
            <div className="card-header" style={{ padding: '0 0 16px', border: 'none' }}>
              <span style={{ fontWeight: 700, fontSize: 14 }}>Quotation Status</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
              <DonutChart segments={qStatusBreakdown} size={110} />
              {qStatusBreakdown.length > 0 ? (
                <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {qStatusBreakdown.map(seg => (
                    <div key={seg.label} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 13 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: seg.color, flexShrink: 0 }} />
                        <span style={{ color: 'var(--text-2)', textTransform: 'capitalize' }}>{seg.label}</span>
                      </div>
                      <span style={{ fontWeight: 700, color: 'var(--text)' }}>{seg.value}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ fontSize: 12, color: 'var(--text-muted)', textAlign: 'center' }}>No quotations yet</p>
              )}
            </div>
          </div>

          {/* Profile quick stats */}
          <div className="card card-p">
            <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 14 }}>Profiles Setup</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <Link to="/profiles/bars" className="profile-stat-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="profile-stat-icon">
                    <Layers3 size={14} />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text-2)' }}>Bar Profiles</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 15 }}>{barProfiles.length}</span>
                  <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
                </div>
              </Link>

              <Link to="/profiles/aluminium" className="profile-stat-row">
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div className="profile-stat-icon">
                    <Grid2X2 size={14} />
                  </div>
                  <span style={{ fontSize: 13, color: 'var(--text-2)' }}>Window & Door</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 15 }}>{aluminiumProfiles.length}</span>
                  <ChevronRight size={14} style={{ color: 'var(--text-muted)' }} />
                </div>
              </Link>
            </div>
          </div>

          {/* Labour rate card */}
          <div className="card card-p" style={{ background: 'var(--accent)', border: 'none' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'rgba(255,255,255,0.7)', marginBottom: 6 }}>
              Labour Day Rate
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: '#fff', letterSpacing: '-0.5px' }}>
              {currency} {(companyInfo.labourDayRate || 0).toLocaleString()}
            </div>
            <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.7)', marginTop: 4 }}>per working day</div>
            <Link to="/settings" style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginTop: 12, fontSize: 12, fontWeight: 700, color: '#fff', opacity: 0.85 }}>
              Edit in Settings <ChevronRight size={12} />
            </Link>
          </div>
        </div>
      </div>
    </div>
  )
}
