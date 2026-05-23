import { useState } from 'react'
import { useApp, useAppActions } from '../store/AppStore'
import { CompanyInfo } from '../types'
import { Save, Upload, Palette, Building2, DollarSign, FileText, Eye } from 'lucide-react'

const COLOR_PRESETS = ['#F97316','#1E2945','#059669','#DC2626','#7C3AED','#0EA5E9','#000000']

const VARIABLE_GUIDE = [
  { variable: ':days',           description: 'Total fabrication days (sum of all items)' },
  { variable: ':percentage25%',  description: 'Replaced with "25%"' },
  { variable: ':percentage50%',  description: 'Replaced with "50%"' },
  { variable: ':percentage75%',  description: 'Replaced with "75%"' },
  { variable: ':percentage100%', description: 'Replaced with "100%"' },
  { variable: ':percentage',     description: 'Replaced with the deposit % set on the quotation' },
]

type Tab = 'company' | 'financial' | 'terms' | 'template'

export default function SettingsPage() {
  const { state } = useApp()
  const { setCompanyInfo } = useAppActions()
  const [form, setForm] = useState<CompanyInfo>({ ...state.companyInfo })
  const [tab, setTab] = useState<Tab>('company')
  const [saved, setSaved] = useState(false)
  const [previewTerms, setPreviewTerms] = useState(false)

  const set = (patch: Partial<CompanyInfo>) => setForm(prev => ({ ...prev, ...patch }))

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = ev => set({ logo: ev.target?.result as string })
    reader.readAsDataURL(file)
  }

  const handleSave = () => {
    setCompanyInfo(form)
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  const previewTermsText = form.termsTemplate
    .replace(/:days/g, '5')
    .replace(/:percentage(\d+)%/g, (_, p) => `${p}%`)
    .replace(/:percentage/g, `${form.defaultProfitMargin || 50}%`)

  const logoSizePx = Math.round(((form.logoSize || 50) / 100) * 120)

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Settings</h1>
          <p>Company details, financial defaults and document templates</p>
        </div>
        <button className="btn btn-primary" onClick={handleSave}>
          <Save size={14} />
          {saved ? 'Saved ✓' : 'Save Settings'}
        </button>
      </div>

      <div className="tabs" style={{ marginBottom: 24 }}>
        {([
          { id: 'company',   icon: Building2,   label: 'Company'   },
          { id: 'financial', icon: DollarSign,  label: 'Financial' },
          { id: 'template',  icon: Palette,     label: 'Template'  },
          { id: 'terms',     icon: FileText,    label: 'Terms & Conditions' },
        ] as { id: Tab; icon: any; label: string }[]).map(({ id, icon: Icon, label }) => (
          <button key={id} className={`tab${tab === id ? ' active' : ''}`} onClick={() => setTab(id)}>
            <Icon size={13} style={{ display: 'inline', marginRight: 6, verticalAlign: -2 }} />
            {label}
          </button>
        ))}
      </div>

      {tab === 'company' && (
        <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-p">
            <div className="section-title" style={{ marginBottom: 16 }}>Company Information</div>
            <div className="form-group">
              <label className="form-label">Company Name *</label>
              <input type="text" value={form.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Pinnacle Aluminium Works" />
            </div>
            <div className="form-group">
              <label className="form-label">Tagline <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(optional)</span></label>
              <input type="text" value={form.tagline || ''} onChange={e => set({ tagline: e.target.value })} placeholder="e.g. Precision in Every Profile" />
            </div>
            <div className="form-group">
              <label className="form-label">Address</label>
              <textarea value={form.address} onChange={e => set({ address: e.target.value })} placeholder="Street, City, Region" rows={3} />
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Email</label>
                <input type="email" value={form.email} onChange={e => set({ email: e.target.value })} placeholder="info@company.com" />
              </div>
              <div className="form-group">
                <label className="form-label">Phone</label>
                <input type="tel" value={form.phone} onChange={e => set({ phone: e.target.value })} placeholder="+230 5xxx xxxx" />
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">BRN <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>(Business Registration Number)</span></label>
              <input type="text" value={form.brn || ''} onChange={e => set({ brn: e.target.value })} placeholder="e.g. C12345678" />
            </div>
            <div className="form-group">
              <label className="form-label">Currency Symbol</label>
              <input type="text" value={form.currency} onChange={e => set({ currency: e.target.value })} placeholder="Rs" style={{ maxWidth: 100 }} />
            </div>
          </div>
        </div>
      )}

      {tab === 'financial' && (
        <div style={{ maxWidth: 640, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-p">
            <div className="section-title" style={{ marginBottom: 16 }}>Labour & Profit</div>
            <div className="form-group">
              <label className="form-label">Labour Day Rate ({form.currency || 'Rs'} per working day)</label>
              <input type="number" min={0} step={100} value={form.labourDayRate} onChange={e => set({ labourDayRate: Number(e.target.value) })} />
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                Applied to every item based on number of fabrication days entered.
              </p>
            </div>
            <div className="form-group">
              <label className="form-label">Default Profit Margin (%)</label>
              <input type="number" min={0} max={100} step={1} value={form.defaultProfitMargin} onChange={e => set({ defaultProfitMargin: Number(e.target.value) })} style={{ maxWidth: 140 }} />
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>
                Applied to (material cost + labour cost). Can be overridden per item in quotations.
              </p>
            </div>
          </div>
          <div className="card card-p" style={{ background: 'var(--accent-light)', border: '1px solid var(--accent)' }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', marginBottom: 10 }}>Pricing Formula Preview</div>
            <div style={{ fontSize: 13, color: 'var(--text-2)', lineHeight: 1.8 }}>
              <div>Material Cost + Labour Cost = <strong>Subtotal</strong></div>
              <div>Subtotal × (1 + {form.defaultProfitMargin || 0}%) = <strong>Final Price per Item</strong></div>
              <div style={{ marginTop: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                Hidden costs (when &gt;2 items) are split equally and added on top of each item's final price.
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'template' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, maxWidth: 900 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card card-p">
              <div className="section-title" style={{ marginBottom: 16 }}>Company Logo</div>
              <div
                style={{ border: '2px dashed var(--border)', borderRadius: 'var(--radius-lg)', padding: 20, textAlign: 'center', marginBottom: 14, cursor: 'pointer', transition: 'border-color var(--transition)' }}
                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--accent)')}
                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
              >
                {form.logo
                  ? <img src={form.logo} alt="Logo" style={{ maxHeight: 80, maxWidth: '100%', objectFit: 'contain' }} />
                  : <div style={{ color: 'var(--text-muted)' }}>
                      <Upload size={24} style={{ margin: '0 auto 8px' }} />
                      <div style={{ fontSize: 13 }}>Click to upload logo</div>
                      <div style={{ fontSize: 11, marginTop: 4 }}>PNG, JPG, SVG</div>
                    </div>
                }
              </div>
              <input type="file" accept="image/*" onChange={handleLogoUpload} style={{ fontSize: 13 }} />
              {form.logo && (
                <>
                  <div style={{ marginTop: 14 }}>
                    <label className="form-label">Logo Size — {form.logoSize || 50}%</label>
                    <input type="range" min={10} max={100} value={form.logoSize || 50} onChange={e => set({ logoSize: Number(e.target.value) })} />
                  </div>
                  <button className="btn btn-ghost btn-sm" style={{ marginTop: 8 }} onClick={() => set({ logo: undefined })}>Remove Logo</button>
                </>
              )}
            </div>

            <div className="card card-p">
              <div className="section-title" style={{ marginBottom: 14 }}>Header Colour</div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginBottom: 12 }}>
                <input type="color" value={form.templateColor || '#F97316'} onChange={e => set({ templateColor: e.target.value })} style={{ width: 44, height: 36, padding: 2, border: '1.5px solid var(--border)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', background: 'none' }} />
                <input type="text" value={form.templateColor || '#F97316'} onChange={e => set({ templateColor: e.target.value })} placeholder="#F97316" style={{ maxWidth: 110 }} />
              </div>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {COLOR_PRESETS.map(c => (
                  <button key={c} onClick={() => set({ templateColor: c })} style={{ width: 28, height: 28, borderRadius: '50%', background: c, border: form.templateColor === c ? '3px solid var(--accent)' : '2px solid var(--border)', cursor: 'pointer' }} aria-label={`Colour ${c}`} />
                ))}
              </div>
            </div>
          </div>

          <div className="card card-p">
            <div className="section-title" style={{ marginBottom: 14 }}>PDF Template Preview</div>
            <div style={{ background: '#fff', border: '1px solid var(--border)', borderRadius: 8, padding: 16, fontSize: 9, color: '#111', aspectRatio: '210/297', overflow: 'hidden' }}>
              {form.logo && <img src={form.logo} alt="Logo" style={{ height: logoSizePx * 0.3, objectFit: 'contain', marginBottom: 8 }} />}
              <div style={{ fontSize: 11, fontWeight: 800, marginBottom: 8 }}>QUOTATION</div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10, fontSize: 8 }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#555', marginBottom: 2 }}>FROM</div>
                  <div>{form.name || 'Company Name'}</div>
                  <div style={{ color: '#888' }}>{form.email || 'email@company.com'}</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontWeight: 700, color: '#555', marginBottom: 2 }}>TO</div>
                  <div>Client Name</div>
                </div>
              </div>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 7 }}>
                <thead>
                  <tr style={{ background: form.templateColor || '#F97316', color: '#fff' }}>
                    <th style={{ padding: '3px 5px', textAlign: 'left' }}>#</th>
                    <th style={{ padding: '3px 5px', textAlign: 'left' }}>Description</th>
                    <th style={{ padding: '3px 5px', textAlign: 'center' }}>Qty</th>
                    <th style={{ padding: '3px 5px', textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  <tr style={{ borderBottom: '1px solid #eee' }}>
                    <td style={{ padding: '3px 5px' }}>1</td>
                    <td style={{ padding: '3px 5px' }}>Aluminium Sliding Window 1200×900</td>
                    <td style={{ padding: '3px 5px', textAlign: 'center' }}>1</td>
                    <td style={{ padding: '3px 5px', textAlign: 'right' }}>Rs 4,500</td>
                  </tr>
                </tbody>
              </table>
              <div style={{ textAlign: 'right', marginTop: 6, fontSize: 8 }}>
                <strong>Total: Rs 4,500</strong>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === 'terms' && (
        <div style={{ maxWidth: 800, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="card card-p">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
              <div className="section-title" style={{ margin: 0 }}>Terms & Conditions Template</div>
              <button className={`btn btn-sm ${previewTerms ? 'btn-secondary' : 'btn-ghost'}`} onClick={() => setPreviewTerms(p => !p)}>
                <Eye size={13} /> {previewTerms ? 'Edit' : 'Preview'}
              </button>
            </div>
            {previewTerms
              ? <div style={{ background: 'var(--bg)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', padding: 16, fontSize: 13, lineHeight: 1.8, whiteSpace: 'pre-wrap', color: 'var(--text-2)', minHeight: 200 }}>{previewTermsText}</div>
              : <textarea value={form.termsTemplate} onChange={e => set({ termsTemplate: e.target.value })} rows={14} style={{ fontFamily: 'var(--font-mono)', fontSize: 13, lineHeight: 1.7 }} placeholder="Enter your terms and conditions..." />
            }
            <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10 }}>Preview replaces variables with sample values (5 days, 50% deposit).</p>
          </div>

          <div className="card card-p">
            <div className="section-title" style={{ marginBottom: 12 }}>Available Variables</div>
            {VARIABLE_GUIDE.map(({ variable, description }) => (
              <div key={variable} style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '9px 0', borderBottom: '1px solid var(--border)', fontSize: 13 }}>
                <code style={{ background: 'var(--accent-light)', color: 'var(--accent)', padding: '2px 8px', borderRadius: 4, fontFamily: 'var(--font-mono)', fontSize: 12, flexShrink: 0, fontWeight: 600 }}>{variable}</code>
                <span style={{ color: 'var(--text-2)' }}>{description}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div style={{ position: 'fixed', bottom: 24, right: 32, zIndex: 30 }}>
        <button className="btn btn-primary btn-lg" onClick={handleSave} style={{ boxShadow: 'var(--shadow-lg)' }}>
          <Save size={16} />
          {saved ? 'Saved ✓' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}