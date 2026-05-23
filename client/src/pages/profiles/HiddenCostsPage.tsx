import { useState } from 'react'
import { useApp, useAppActions } from '../../store/AppStore'
import type { HiddenCostProfile, HiddenCostRateType } from '../../types'
import { Plus, Edit2, Trash2, X, EyeOff, Info } from 'lucide-react'
import { v4 as uuid } from 'uuid'

const RATE_TYPES: { value: HiddenCostRateType; label: string; desc: string }[] = [
  { value: 'fixed',   label: 'Fixed amount',   desc: 'Same cost regardless of job duration' },
  { value: 'per_day', label: 'Per day',         desc: 'Multiplied by total fabrication days' },
]

function empty(): Omit<HiddenCostProfile, 'id'> {
  return { name: '', rateType: 'fixed', amount: 0 }
}

export default function HiddenCostsPage() {
  const { state } = useApp()
  const { addHiddenCost, updateHiddenCost, deleteHiddenCost } = useAppActions()
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState<HiddenCostProfile | null>(null)

  const openCreate = () => { setEditing(null); setOpen(true) }
  const openEdit   = (p: HiddenCostProfile) => { setEditing(p); setOpen(true) }
  const close      = () => { setOpen(false); setEditing(null) }

  const handleSave = (data: Omit<HiddenCostProfile, 'id'>) => {
    if (editing) updateHiddenCost({ ...data, id: editing.id })
    else         addHiddenCost({ ...data, id: uuid() })
    close()
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this hidden cost profile?')) deleteHiddenCost(id)
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Hidden Cost Profiles</h1>
          <p>Overhead costs split equally across items — only applied when a quotation has more than 2 items</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Hidden Cost
        </button>
      </div>

      {/* Info banner */}
      <div style={{ display: 'flex', gap: 10, background: 'var(--info-bg)', border: '1px solid var(--info)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: 20, fontSize: 13, color: 'var(--text-2)' }}>
        <Info size={16} style={{ color: 'var(--info)', flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>How it works:</strong> When a quotation has more than 2 items, the total hidden costs are divided equally and added to each item's price. For example — 3 items + Rs 3,000 hidden costs = Rs 1,000 added to each item.
        </div>
      </div>

      {state.hiddenCostProfiles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><EyeOff size={22} /></div>
          <h3>No hidden cost profiles</h3>
          <p>Add costs like management fees, site visits and material acquisition that are shared across all quoted items.</p>
          <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={openCreate}>
            <Plus size={14} /> Add Hidden Cost
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {state.hiddenCostProfiles.map(p => (
            <div key={p.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px' }}>
              <div style={{ width: 4, height: 36, borderRadius: 2, background: 'var(--warning)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                  {p.rateType === 'per_day' ? 'Rs ' + p.amount.toLocaleString() + ' per day' : 'Rs ' + p.amount.toLocaleString() + ' fixed'}
                </div>
              </div>
              <span className={`badge ${p.rateType === 'per_day' ? 'badge-blue' : 'badge-gray'}`}>
                {p.rateType === 'per_day' ? 'per day' : 'fixed'}
              </span>
              <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                <button className="btn btn-icon btn-ghost" onClick={() => openEdit(p)}><Edit2 size={13} /></button>
                <button className="btn btn-icon btn-danger" onClick={() => handleDelete(p.id)}><Trash2 size={13} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <HiddenCostModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={close}
        />
      )}
    </div>
  )
}

function HiddenCostModal({ initial, onSave, onClose }: {
  initial?: HiddenCostProfile
  onSave: (data: Omit<HiddenCostProfile, 'id'>) => void
  onClose: () => void
}) {
  const [form, setForm] = useState<Omit<HiddenCostProfile, 'id'>>(
    initial ? { ...initial } : empty()
  )
  const [errors, setErrors] = useState<Record<string, string>>({})
  const set = (p: Partial<typeof form>) => setForm(prev => ({ ...prev, ...p }))

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (form.amount <= 0)  e.amount = 'Amount must be greater than 0'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => { if (validate()) onSave(form) }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h2>{initial ? 'Edit Hidden Cost' : 'New Hidden Cost Profile'}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => set({ name: e.target.value })}
              placeholder="e.g. Management Fees, Site Visit, Material Acquisition"
            />
            {errors.name && <div className="field-error">{errors.name}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Rate Type</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {RATE_TYPES.map(({ value, label, desc }) => (
                <label key={value} style={{ display: 'flex', gap: 10, cursor: 'pointer', padding: '10px 12px', borderRadius: 'var(--radius)', border: `1.5px solid ${form.rateType === value ? 'var(--accent)' : 'var(--border)'}`, background: form.rateType === value ? 'var(--accent-light)' : 'transparent', transition: 'all 0.15s' }}>
                  <input type="radio" name="rateType" checked={form.rateType === value} onChange={() => set({ rateType: value })} style={{ accentColor: 'var(--accent)', minHeight: 'unset', width: 15, height: 15, marginTop: 2 }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: form.rateType === value ? 'var(--accent)' : 'var(--text)' }}>{label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>{desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">
              Amount (Rs){form.rateType === 'per_day' ? ' per day' : ''}
            </label>
            <input
              type="number" min={0} step={100}
              value={form.amount || ''}
              onChange={e => set({ amount: Number(e.target.value) })}
              placeholder="0"
            />
            {errors.amount && <div className="field-error">{errors.amount}</div>}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            {initial ? 'Update' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
