import { useState } from 'react'
import { useApp, useAppActions } from '../../store/AppStore'
import type { BarProfile, BarRole, BarDirection, ApplicableTo } from '../../types'
import { STANDARD_BAR_LENGTHS } from '../../types'
import { Plus, Edit2, Trash2, X, Info, Layers3, ChevronDown, ChevronUp } from 'lucide-react'
import { v4 as uuid } from 'uuid'

const ROLES: { value: BarRole; label: string; desc: string }[] = [
  { value: 'frame',  label: 'Frame',  desc: 'Outer perimeter of the window / door' },
  { value: 'panel',  label: 'Panel',  desc: 'Internal dividers between panels' },
  { value: 'rail',   label: 'Rail',   desc: 'Sliding track rails' },
]

const DIRECTIONS: { value: BarDirection; label: string; hint: string }[] = [
  { value: 'horizontal_both', label: 'Horizontal — both sides',  hint: 'Runs across top AND bottom' },
  { value: 'horizontal_one',  label: 'Horizontal — one side',    hint: 'Runs across top OR bottom only' },
  { value: 'vertical_both',   label: 'Vertical — both sides',    hint: 'Runs down left AND right' },
  { value: 'vertical_one',    label: 'Vertical — one side',      hint: 'Runs down left OR right only' },
  { value: 'all_around',      label: 'All around',               hint: 'Full perimeter — horizontal + vertical' },
]

const APPLY_OPTIONS: { value: ApplicableTo; label: string }[] = [
  { value: 'window', label: 'Window' },
  { value: 'door',   label: 'Door'   },
  { value: 'awning', label: 'Awning' },
]

const COMMON_WIDTHS = [1, 1.5, 2, 2.5, 3, 4, 5, 6]

function emptyProfile(): Omit<BarProfile, 'id'> {
  return {
    name: '',
    lengthM: 5,
    widthInches: 2,
    widthComponents: [],
    pricePerBar: 0,
    applicableTo: ['window', 'door'],
    role: 'frame',
    direction: 'horizontal_both',
    horizontalCount: 2,
    verticalCount: 2,
    railCounts: {
      panels2: 2,
      panels4_oneSide: 2, panels4_bothSides: 4,
      panels6_oneSide: 3, panels6_bothSides: 6,
      panels8_oneSide: 4, panels8_bothSides: 8,
    },
  }
}

export default function BarProfilesPage() {
  const { state } = useApp()
  const { addBarProfile, updateBarProfile, deleteBarProfile } = useAppActions()
  const [open, setOpen]       = useState(false)
  const [editing, setEditing] = useState<BarProfile | null>(null)

  const openCreate = () => { setEditing(null); setOpen(true) }
  const openEdit   = (p: BarProfile) => { setEditing(p); setOpen(true) }
  const closeModal = () => { setOpen(false); setEditing(null) }

  const handleSave = (data: Omit<BarProfile, 'id'>) => {
    if (editing) updateBarProfile({ ...data, id: editing.id })
    else         addBarProfile({ ...data, id: uuid() })
    closeModal()
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this bar profile?')) deleteBarProfile(id)
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Bar Profiles</h1>
          <p>Define aluminium bar sizes, prices and how they fit into frames</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Bar Profile
        </button>
      </div>

      {state.barProfiles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Layers3 size={22} /></div>
          <h3>No bar profiles yet</h3>
          <p>Add your first bar profile to start building window and door configurations.</p>
          <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={openCreate}>
            <Plus size={14} /> Add Bar Profile
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {state.barProfiles.map(p => (
            <BarProfileCard key={p.id} profile={p} onEdit={() => openEdit(p)} onDelete={() => handleDelete(p.id)} />
          ))}
        </div>
      )}

      {open && (
        <BarProfileModal initial={editing ?? undefined} onSave={handleSave} onClose={closeModal} />
      )}
    </div>
  )
}

function BarProfileCard({ profile, onEdit, onDelete }: { profile: BarProfile; onEdit: () => void; onDelete: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const needsGlue = profile.widthComponents.length > 1

  return (
    <div className="card">
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', cursor: 'pointer' }} onClick={() => setExpanded(e => !e)}>
        <div style={{ width: 4, height: 40, borderRadius: 2, background: 'var(--accent)', flexShrink: 0 }} />
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>{profile.name}</span>
            <span className={`badge badge-${profile.role === 'rail' ? 'blue' : profile.role === 'panel' ? 'orange' : 'gray'}`}>{profile.role}</span>
            {needsGlue && <span className="badge badge-yellow">glued</span>}
            {profile.applicableTo.map(a => <span key={a} className="badge badge-gray">{a}</span>)}
          </div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
            {profile.widthInches}" wide · {profile.lengthM}m bar · Rs {profile.pricePerBar.toLocaleString()} / bar
            {needsGlue && <span style={{ marginLeft: 8, color: 'var(--warning)' }}>({profile.widthComponents.join('" + ')}")</span>}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexShrink: 0 }} onClick={e => e.stopPropagation()}>
          <button className="btn btn-icon btn-ghost" onClick={onEdit}><Edit2 size={14} /></button>
          <button className="btn btn-icon btn-danger" onClick={onDelete}><Trash2 size={14} /></button>
        </div>
        {expanded ? <ChevronUp size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} /> : <ChevronDown size={16} style={{ color: 'var(--text-muted)', flexShrink: 0 }} />}
      </div>

      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '14px 18px', background: 'var(--bg)', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 12 }}>
          <Detail label="Direction" value={DIRECTIONS.find(d => d.value === profile.direction)?.label ?? profile.direction} />
          {profile.role !== 'rail' && <>
            {(profile.direction.startsWith('horizontal') || profile.direction === 'all_around') && <Detail label="Horizontal bars" value={String(profile.horizontalCount)} />}
            {(profile.direction.startsWith('vertical')   || profile.direction === 'all_around') && <Detail label="Vertical bars"   value={String(profile.verticalCount)} />}
          </>}
          {profile.role === 'rail' && profile.railCounts && <>
            <Detail label="2-panel rails"        value={String(profile.railCounts.panels2)} />
            <Detail label="4-panel (one side)"   value={String(profile.railCounts.panels4_oneSide)} />
            <Detail label="4-panel (both sides)" value={String(profile.railCounts.panels4_bothSides)} />
            <Detail label="6-panel (one side)"   value={String(profile.railCounts.panels6_oneSide)} />
            <Detail label="6-panel (both sides)" value={String(profile.railCounts.panels6_bothSides)} />
          </>}
        </div>
      )}
    </div>
  )
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', color: 'var(--text-muted)', marginBottom: 3 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>{value}</div>
    </div>
  )
}

function BarProfileModal({ initial, onSave, onClose }: {
  initial?: BarProfile
  onSave: (data: Omit<BarProfile, 'id'>) => void
  onClose: () => void
}) {
  const [form, setForm]           = useState<Omit<BarProfile, 'id'>>(initial ? { ...initial } : emptyProfile())
  const [newComponent, setNewComponent] = useState<number>(2)
  const [errors, setErrors]       = useState<Record<string, string>>({})

  const set = (patch: Partial<typeof form>) => setForm(prev => ({ ...prev, ...patch }))

  const needsGlue    = form.widthInches > 3
  const componentSum = form.widthComponents.reduce((s, c) => s + c, 0)
  const glueValid    = !needsGlue || (form.widthComponents.length > 0 && Math.abs(componentSum - form.widthInches) < 0.01)

  const toggleApplicable = (a: ApplicableTo) => {
    const cur = form.applicableTo
    if (cur.includes(a)) { if (cur.length === 1) return; set({ applicableTo: cur.filter(x => x !== a) }) }
    else set({ applicableTo: [...cur, a] })
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim())  e.name  = 'Name is required'
    if (form.pricePerBar <= 0) e.price = 'Price must be greater than 0'
    if (form.widthInches <= 0) e.width = 'Width must be greater than 0'
    if (needsGlue && !glueValid) e.glue = `Components (${componentSum}") must total ${form.widthInches}"`
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    const finalForm = { ...form }
    if (!needsGlue) finalForm.widthComponents = []
    onSave(finalForm)
  }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 640 }}>
        <div className="modal-header">
          <h2>{initial ? 'Edit Bar Profile' : 'New Bar Profile'}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

          <Section title="Basic Information">
            <div className="form-group">
              <label className="form-label">Bar Name *</label>
              <input type="text" value={form.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. 2-inch Frame Bar, Top Rail" />
              {errors.name && <div className="field-error">{errors.name}</div>}
            </div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Bar Length</label>
                <div style={{ display: 'flex', gap: 8 }}>
                  {STANDARD_BAR_LENGTHS.map(l => (
                    <button key={l} className={`btn ${form.lengthM === l ? 'btn-primary' : 'btn-ghost'}`} style={{ flex: 1 }} onClick={() => set({ lengthM: l })}>{l}m</button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Price per Bar (Rs)</label>
                <input type="number" min={0} step={50} value={form.pricePerBar || ''} onChange={e => set({ pricePerBar: Number(e.target.value) })} placeholder="0" />
                {errors.price && <div className="field-error">{errors.price}</div>}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Width (inches)</label>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 10 }}>
                {COMMON_WIDTHS.map(w => (
                  <button key={w} className={`btn btn-sm ${form.widthInches === w ? 'btn-primary' : 'btn-ghost'}`}
                    onClick={() => set({ widthInches: w, widthComponents: [] })}>{w}"</button>
                ))}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="number" min={0.5} step={0.5} value={form.widthInches || ''} onChange={e => set({ widthInches: Number(e.target.value), widthComponents: [] })} style={{ maxWidth: 100 }} placeholder="e.g. 2.5" />
                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>inches</span>
              </div>
              {errors.width && <div className="field-error">{errors.width}</div>}
            </div>

            {needsGlue && (
              <div style={{ background: 'var(--warning-bg)', border: '1px solid var(--warning)', borderRadius: 'var(--radius)', padding: 14 }}>
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', marginBottom: 10 }}>
                  <Info size={14} style={{ color: 'var(--warning)', flexShrink: 0 }} />
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--warning)' }}>{form.widthInches}" bar — must specify glue combination</span>
                </div>
                <p style={{ fontSize: 12, color: 'var(--text-2)', marginBottom: 12 }}>Add the widths of the sub-bars below — they must sum to {form.widthInches}".</p>
                {form.widthComponents.length > 0 && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                    {form.widthComponents.map((c, i) => (
                      <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 6, padding: '4px 10px', fontSize: 13, fontWeight: 600 }}>
                        {c}"
                        <button onClick={() => set({ widthComponents: form.widthComponents.filter((_, idx) => idx !== i) })} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}><X size={11} /></button>
                      </span>
                    ))}
                    {form.widthComponents.length > 1 && (
                      <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                        = {componentSum}"
                        {glueValid ? <span style={{ color: 'var(--success)', marginLeft: 6 }}>✓</span> : <span style={{ color: 'var(--danger)', marginLeft: 6 }}>≠ {form.widthInches}"</span>}
                      </span>
                    )}
                  </div>
                )}
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {[1, 1.5, 2, 2.5, 3].map(w => (
                      <button key={w} className="btn btn-sm btn-ghost" onClick={() => setNewComponent(w)} style={{ borderColor: newComponent === w ? 'var(--accent)' : undefined }}>{w}"</button>
                    ))}
                  </div>
                  <input type="number" min={0.5} step={0.5} value={newComponent} onChange={e => setNewComponent(Number(e.target.value))} style={{ width: 70, minHeight: 32 }} />
                  <button className="btn btn-secondary btn-sm" onClick={() => set({ widthComponents: [...form.widthComponents, newComponent] })}>+ Add</button>
                </div>
                {errors.glue && <div className="field-error" style={{ marginTop: 8 }}>{errors.glue}</div>}
              </div>
            )}
          </Section>

          <Section title="Usage">
            <div className="form-group">
              <label className="form-label">Applicable To</label>
              <div style={{ display: 'flex', gap: 10 }}>
                {APPLY_OPTIONS.map(({ value, label }) => (
                  <button key={value} className={`btn ${form.applicableTo.includes(value) ? 'btn-primary' : 'btn-ghost'}`} onClick={() => toggleApplicable(value)}>{label}</button>
                ))}
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Role in Structure</label>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {ROLES.map(({ value, label, desc }) => (
                  <label key={value} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', padding: '10px 12px', borderRadius: 'var(--radius)', border: `1.5px solid ${form.role === value ? 'var(--accent)' : 'var(--border)'}`, background: form.role === value ? 'var(--accent-light)' : 'transparent', transition: 'all 0.15s' }}>
                    <input type="radio" name="role" value={value} checked={form.role === value} onChange={() => set({ role: value })} style={{ marginTop: 2, accentColor: 'var(--accent)', minHeight: 'unset', width: 16, height: 16 }} />
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: form.role === value ? 'var(--accent)' : 'var(--text)' }}>{label}</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{desc}</div>
                    </div>
                  </label>
                ))}
              </div>
            </div>
          </Section>

          {form.role !== 'rail' && (
            <Section title="Placement in Frame">
              <div className="form-group">
                <label className="form-label">Direction</label>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {DIRECTIONS.map(({ value, label, hint }) => (
                    <label key={value} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, cursor: 'pointer', padding: '9px 12px', borderRadius: 'var(--radius)', border: `1.5px solid ${form.direction === value ? 'var(--accent)' : 'var(--border)'}`, background: form.direction === value ? 'var(--accent-light)' : 'transparent', transition: 'all 0.15s' }}>
                      <input type="radio" name="direction" value={value} checked={form.direction === value} onChange={() => set({ direction: value })} style={{ marginTop: 2, accentColor: 'var(--accent)', minHeight: 'unset', width: 16, height: 16 }} />
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 700, color: form.direction === value ? 'var(--accent)' : 'var(--text)' }}>{label}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>{hint}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
              <div className="grid-2">
                {(form.direction.startsWith('horizontal') || form.direction === 'all_around') && (
                  <div className="form-group">
                    <label className="form-label">Horizontal bar count</label>
                    <input type="number" min={1} max={20} value={form.horizontalCount} onChange={e => set({ horizontalCount: Number(e.target.value) })} />
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Total bars running horizontally per frame</p>
                  </div>
                )}
                {(form.direction.startsWith('vertical') || form.direction === 'all_around') && (
                  <div className="form-group">
                    <label className="form-label">Vertical bar count</label>
                    <input type="number" min={1} max={20} value={form.verticalCount} onChange={e => set({ verticalCount: Number(e.target.value) })} />
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>Total bars running vertically per frame</p>
                  </div>
                )}
              </div>
            </Section>
          )}

          {form.role === 'rail' && (
            <Section title="Rail Count by Sliding Configuration">
              <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 14 }}>Specify how many rail tracks are needed for each panel configuration.</p>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', alignItems: 'center', gap: '8px 16px' }}>
                {([
                  { key: 'panels2',           label: '2-panel sliding' },
                  { key: 'panels4_oneSide',   label: '4-panel — all to one side' },
                  { key: 'panels4_bothSides', label: '4-panel — split both sides' },
                  { key: 'panels6_oneSide',   label: '6-panel — all to one side' },
                  { key: 'panels6_bothSides', label: '6-panel — split both sides' },
                  { key: 'panels8_oneSide',   label: '8-panel — all to one side' },
                  { key: 'panels8_bothSides', label: '8-panel — split both sides' },
                ] as { key: keyof NonNullable<BarProfile['railCounts']>; label: string }[]).map(({ key, label }) => (
                  <>
                    <label key={`l-${key}`} style={{ fontSize: 13, color: 'var(--text-2)', fontWeight: 500 }}>{label}</label>
                    <input key={`i-${key}`} type="number" min={1} max={20} value={form.railCounts?.[key] ?? 2}
                      onChange={e => set({ railCounts: { ...form.railCounts!, [key]: Number(e.target.value) } })}
                      style={{ width: 70, textAlign: 'center' }} />
                  </>
                ))}
              </div>
            </Section>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit}>{initial ? 'Update Profile' : 'Save Profile'}</button>
        </div>
      </div>
    </div>
  )
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
        <div style={{ width: 3, height: 16, borderRadius: 2, background: 'var(--accent)', flexShrink: 0 }} />
        <span style={{ fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text-muted)' }}>{title}</span>
      </div>
      <div>{children}</div>
    </div>
  )
}
