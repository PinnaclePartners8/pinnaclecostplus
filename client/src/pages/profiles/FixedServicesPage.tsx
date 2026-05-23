import { useState } from 'react'
import { useApp, useAppActions } from '../../store/AppStore'
import type { FixedServiceProfile, FixedServicePricing } from '../../types'
import { Plus, Edit2, Trash2, X, Wrench, Info } from 'lucide-react'
import { v4 as uuid } from 'uuid'

const PRICING_TYPES: { value: FixedServicePricing; label: string; desc: string }[] = [
  { value: 'fixed',    label: 'Fixed price',   desc: 'One flat charge for the whole job' },
  { value: 'per_item', label: 'Per item',       desc: 'Multiplied by number of items in the quotation' },
  { value: 'per_m2',   label: 'Per m²',         desc: 'Multiplied by total area of all items' },
]

function empty(): Omit<FixedServiceProfile, 'id'> {
  return { name: '', pricingType: 'fixed', amount: 0, isFixedCharge: true }
}

export default function FixedServicesPage() {
  const { state } = useApp()
  const { addFixedService, updateFixedService, deleteFixedService } = useAppActions()
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState<FixedServiceProfile | null>(null)

  const openCreate = () => { setEditing(null); setOpen(true) }
  const openEdit   = (p: FixedServiceProfile) => { setEditing(p); setOpen(true) }
  const close      = () => { setOpen(false); setEditing(null) }

  const handleSave = (data: Omit<FixedServiceProfile, 'id'>) => {
    if (editing) updateFixedService({ ...data, id: editing.id })
    else         addFixedService({ ...data, id: uuid() })
    close()
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this service profile?')) deleteFixedService(id)
  }

  const pricingLabel = (p: FixedServiceProfile) => {
    switch (p.pricingType) {
      case 'fixed':    return `Rs ${p.amount.toLocaleString()} flat`
      case 'per_item': return `Rs ${p.amount.toLocaleString()} per item`
      case 'per_m2':   return `Rs ${p.amount.toLocaleString()} per m²`
    }
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Fixed Services</h1>
          <p>Services charged separately — not counted as quotation items</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Service
        </button>
      </div>

      {/* Info banner */}
      <div style={{ display: 'flex', gap: 10, background: 'var(--info-bg)', border: '1px solid var(--info)', borderRadius: 'var(--radius)', padding: '12px 14px', marginBottom: 20, fontSize: 13, color: 'var(--text-2)' }}>
        <Info size={16} style={{ color: 'var(--info)', flexShrink: 0, marginTop: 1 }} />
        <div>
          <strong>Fixed charged services</strong> like Powder Coating and Installation appear as separate line items at the bottom of quotations. They are not treated as items and do not affect hidden cost calculations.
        </div>
      </div>

      {state.fixedServiceProfiles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Wrench size={22} /></div>
          <h3>No fixed services yet</h3>
          <p>Add services like Powder Coating and Installation that are billed separately on quotations.</p>
          <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={openCreate}>
            <Plus size={14} /> Add Service
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {state.fixedServiceProfiles.map(p => (
            <div key={p.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px' }}>
              <div style={{ width: 4, height: 36, borderRadius: 2, background: 'var(--accent)', flexShrink: 0 }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontWeight: 700, fontSize: 14 }}>{p.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{pricingLabel(p)}</div>
              </div>
              <span className="badge badge-orange">{p.pricingType.replace('_', ' ')}</span>
              <div style={{ display: 'flex', gap: 4 }}>
                <button className="btn btn-icon btn-ghost" onClick={() => openEdit(p)}><Edit2 size={13} /></button>
                <button className="btn btn-icon btn-danger" onClick={() => handleDelete(p.id)}><Trash2 size={13} /></button>
              </div>
            </div>
          ))}
        </div>
      )}

      {open && (
        <FixedServiceModal
          initial={editing ?? undefined}
          onSave={handleSave}
          onClose={close}
        />
      )}
    </div>
  )
}

function FixedServiceModal({ initial, onSave, onClose }: {
  initial?: FixedServiceProfile
  onSave: (data: Omit<FixedServiceProfile, 'id'>) => void
  onClose: () => void
}) {
  const [form, setForm] = useState<Omit<FixedServiceProfile, 'id'>>(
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

  const amountLabel = () => {
    switch (form.pricingType) {
      case 'fixed':    return 'Amount (Rs)'
      case 'per_item': return 'Amount per item (Rs)'
      case 'per_m2':   return 'Amount per m² (Rs)'
    }
  }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 480 }}>
        <div className="modal-header">
          <h2>{initial ? 'Edit Service' : 'New Fixed Service'}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div className="form-group">
            <label className="form-label">Service Name *</label>
            <input
              type="text"
              value={form.name}
              onChange={e => set({ name: e.target.value })}
              placeholder="e.g. Powder Coating, Installation, Delivery"
            />
            {errors.name && <div className="field-error">{errors.name}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Pricing Type</label>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {PRICING_TYPES.map(({ value, label, desc }) => (
                <label key={value} style={{ display: 'flex', gap: 10, cursor: 'pointer', padding: '10px 12px', borderRadius: 'var(--radius)', border: `1.5px solid ${form.pricingType === value ? 'var(--accent)' : 'var(--border)'}`, background: form.pricingType === value ? 'var(--accent-light)' : 'transparent', transition: 'all 0.15s' }}>
                  <input type="radio" name="pricingType" checked={form.pricingType === value} onChange={() => set({ pricingType: value })} style={{ accentColor: 'var(--accent)', minHeight: 'unset', width: 15, height: 15, marginTop: 2 }} />
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: form.pricingType === value ? 'var(--accent)' : 'var(--text)' }}>{label}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>{desc}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">{amountLabel()}</label>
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
          <button className="btn btn-primary" onClick={() => { if (validate()) onSave(form) }}>
            {initial ? 'Update' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
