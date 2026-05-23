import { useState } from 'react'
import { useApp, useAppActions } from '../../store/AppStore'
import type {
  AluminiumProfile, ProfileType, AnySubtype,
  OpenDirection, SlidingDirection, ProfileBarEntry,
} from '../../types'
import { PROFILE_SUBTYPES } from '../../types'
import { Plus, Edit2, Trash2, X, ChevronDown, ChevronUp } from 'lucide-react'
import { v4 as uuid } from 'uuid'

// ── Colours used in diagrams ────────────────────────────────────────────────
const G = '#D4ECFF'   // glass fill
const G2 = '#C2E0F4'  // glass alt panel
const FR = '#334155'  // frame stroke
const AR = '#F97316'  // arrow / hinge orange
const DS = '#94A3B8'  // dashed lines

// ═══════════════════════════════════════════════════════════════
//  DIAGRAM COMPONENT
// ═══════════════════════════════════════════════════════════════
interface DiagramProps {
  type: ProfileType
  subtype: AnySubtype
  openDirection?: OpenDirection
  slidingDirection?: SlidingDirection
  width?: number
  height?: number
}

export function ProfileDiagram({ type, subtype, openDirection = 'left', slidingDirection = 'both_sides', width = 220, height = 150 }: DiagramProps) {
  const isDoor = type === 'door'
  const isAwning = type === 'awning'

  // Use portrait for doors
  const W = isDoor ? 140 : width
  const H = isDoor ? 200 : isAwning ? 110 : height

  const p = 14    // padding
  const fw = W - p * 2
  const fh = H - p * 2
  const fx = p, fy = p

  // panel count from subtype string
  const panelMatch = subtype.match(/(\d+)$/)
  const panelCount = panelMatch ? Number(panelMatch[1]) : 1
  const isSliding  = subtype.startsWith('sliding')
  const isOpening  = subtype.startsWith('opening')
  const isFixed    = subtype.startsWith('fixed')
  const isRemovable = subtype.startsWith('removable')
  const hasFrame   = !subtype.endsWith('no_frame')

  // ── Sliding diagram ───────────────────────────────────────────
  if (isSliding) {
    const pw = fw / panelCount
    const bothSides = slidingDirection === 'both_sides'

    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        {/* Frame */}
        <rect x={fx} y={fy} width={fw} height={fh} fill="none" stroke={FR} strokeWidth="2.5" rx="2" />
        {/* Panels */}
        {Array.from({ length: panelCount }).map((_, i) => {
          const x = fx + i * pw
          const goRight = bothSides ? i < panelCount / 2 : true
          const alt = i % 2 === 1
          return (
            <g key={i}>
              <rect x={x + 1} y={fy + 1} width={pw - 1} height={fh - 2} fill={alt ? G2 : G} opacity={0.9} />
              {/* Panel divider */}
              {i > 0 && <line x1={x} y1={fy} x2={x} y2={fy + fh} stroke={FR} strokeWidth="1.5" />}
              {/* Arrow */}
              <Arrow
                x={x + pw / 2} y={fy + fh / 2}
                dir={goRight ? 'right' : 'left'}
                color={AR}
              />
              {/* Panel number */}
              <text x={x + pw / 2} y={fy + fh - 8} textAnchor="middle" fontSize="9" fill={FR} opacity={0.5} fontFamily="system-ui">P{i + 1}</text>
            </g>
          )
        })}
        {/* Direction label */}
        <text x={W / 2} y={H - 3} textAnchor="middle" fontSize="8" fill={DS} fontFamily="system-ui">
          {bothSides ? 'slides both sides' : 'all panels slide one side'}
        </text>
      </svg>
    )
  }

  // ── Opening diagram ───────────────────────────────────────────
  if (isOpening) {
    const twoPanel = panelCount === 2
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        {/* Frame */}
        {hasFrame && <rect x={fx} y={fy} width={fw} height={fh} fill="none" stroke={FR} strokeWidth="2.5" rx="2" />}

        {twoPanel ? (
          <>
            {/* Left panel */}
            <rect x={fx + 1} y={fy + 1} width={fw / 2 - 1} height={fh - 2} fill={G} opacity={0.9} />
            <line x1={fx + fw / 2} y1={fy} x2={fx + fw / 2} y2={fy + fh} stroke={FR} strokeWidth="1.5" />
            {/* Right panel */}
            <rect x={fx + fw / 2 + 1} y={fy + 1} width={fw / 2 - 2} height={fh - 2} fill={G2} opacity={0.9} />
            {/* Left hinges */}
            <Hinges x={fx + 4} y1={fy + fh * 0.25} y2={fy + fh * 0.75} />
            {/* Right hinges */}
            <Hinges x={fx + fw - 4} y1={fy + fh * 0.25} y2={fy + fh * 0.75} />
            {/* Swing arcs */}
            <path d={arcPath(fx + 1, fy + 1, fh - 2, 'left')} fill="none" stroke={AR} strokeWidth="1" strokeDasharray="4 3" opacity={0.7} />
            <path d={arcPath(fx + fw - 1, fy + 1, fh - 2, 'right')} fill="none" stroke={AR} strokeWidth="1" strokeDasharray="4 3" opacity={0.7} />
          </>
        ) : (
          <>
            {/* Single panel */}
            <rect x={fx + 1} y={fy + 1} width={fw - 2} height={fh - 2} fill={G} opacity={0.9} />
            {/* Hinge side */}
            <Hinges
              x={openDirection === 'right' ? fx + fw - 4 : fx + 4}
              y1={fy + fh * 0.2} y2={fy + fh * 0.8}
            />
            {/* Swing arc */}
            <path
              d={arcPath(
                openDirection === 'right' ? fx + fw - 1 : fx + 1,
                fy + 1, fh - 2,
                openDirection === 'right' ? 'right' : 'left'
              )}
              fill="none" stroke={AR} strokeWidth="1.2" strokeDasharray="4 3" opacity={0.8}
            />
          </>
        )}
        <text x={W / 2} y={H - 3} textAnchor="middle" fontSize="8" fill={DS} fontFamily="system-ui">
          opens {twoPanel ? 'both sides' : openDirection}
        </text>
      </svg>
    )
  }

  // ── Awning opening (top-hinged) ───────────────────────────────
  if (isAwning && isOpening) {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        <rect x={fx} y={fy} width={fw} height={fh} fill="none" stroke={FR} strokeWidth="2.5" rx="2" />
        <rect x={fx + 1} y={fy + 1} width={fw - 2} height={fh - 2} fill={G} opacity={0.9} />
        {/* Top hinges */}
        {[0.25, 0.5, 0.75].map(r => (
          <circle key={r} cx={fx + fw * r} cy={fy + 5} r={3} fill={AR} />
        ))}
        {/* Bottom opens outward arc */}
        <path
          d={`M ${fx + 4} ${fy + fh} Q ${fx + fw / 2} ${fy + fh + 28} ${fx + fw - 4} ${fy + fh}`}
          fill="none" stroke={AR} strokeWidth="1.2" strokeDasharray="4 3" opacity={0.8}
        />
        <text x={W / 2} y={H - 2} textAnchor="middle" fontSize="8" fill={DS} fontFamily="system-ui">top-hinged, opens outward</text>
      </svg>
    )
  }

  // ── Fixed / Removable ─────────────────────────────────────────
  if (isFixed || isRemovable) {
    return (
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ display: 'block' }}>
        {hasFrame && (
          <rect x={fx} y={fy} width={fw} height={fh} fill="none" stroke={FR} strokeWidth="2.5" rx="2" />
        )}
        <rect
          x={fx + (hasFrame ? 1 : 0)} y={fy + (hasFrame ? 1 : 0)}
          width={fw - (hasFrame ? 2 : 0)} height={fh - (hasFrame ? 2 : 0)}
          fill={G} opacity={0.9}
          stroke={isRemovable ? AR : 'none'}
          strokeWidth={isRemovable ? '1.5' : '0'}
          strokeDasharray={isRemovable ? '6 4' : '0'}
          rx="1"
        />
        {!hasFrame && (
          <text x={W / 2} y={H - 3} textAnchor="middle" fontSize="8" fill={DS} fontFamily="system-ui">no frame</text>
        )}
        {isRemovable && (
          <text x={W / 2} y={H - 3} textAnchor="middle" fontSize="8" fill={AR} fontFamily="system-ui">removable panel</text>
        )}
      </svg>
    )
  }

  return <svg viewBox={`0 0 ${W} ${H}`} width="100%"><text x={W / 2} y={H / 2} textAnchor="middle" fontSize="11" fill={DS}>Select a type</text></svg>
}

// ── SVG Helpers ─────────────────────────────────────────────────
function Arrow({ x, y, dir, color }: { x: number; y: number; dir: 'left' | 'right'; color: string }) {
  const l = 16
  const hx = dir === 'right' ? x + l / 2 : x - l / 2
  const tx = dir === 'right' ? x - l / 2 : x + l / 2
  return (
    <g>
      <line x1={tx} y1={y} x2={hx} y2={y} stroke={color} strokeWidth="1.5" />
      {dir === 'right'
        ? <polygon points={`${hx},${y} ${hx - 5},${y - 3} ${hx - 5},${y + 3}`} fill={color} />
        : <polygon points={`${hx},${y} ${hx + 5},${y - 3} ${hx + 5},${y + 3}`} fill={color} />
      }
    </g>
  )
}

function Hinges({ x, y1, y2 }: { x: number; y1: number; y2: number }) {
  return (
    <>
      <circle cx={x} cy={y1} r={4} fill={AR} />
      <circle cx={x} cy={y2} r={4} fill={AR} />
    </>
  )
}

function arcPath(hx: number, fy: number, fh: number, side: 'left' | 'right') {
  const r = fh
  if (side === 'left') return `M ${hx} ${fy} A ${r} ${r} 0 0 0 ${hx + fh * 0.65} ${fy + fh}`
  return `M ${hx} ${fy} A ${r} ${r} 0 0 1 ${hx - fh * 0.65} ${fy + fh}`
}

// ═══════════════════════════════════════════════════════════════
//  MAIN PAGE
// ═══════════════════════════════════════════════════════════════
export default function AluminiumProfilesPage() {
  const { state } = useApp()
  const { addAluminiumProfile, updateAluminiumProfile, deleteAluminiumProfile } = useAppActions()
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<AluminiumProfile | null>(null)

  const openCreate = () => { setEditing(null); setOpen(true) }
  const openEdit   = (p: AluminiumProfile) => { setEditing(p); setOpen(true) }
  const closeModal = () => { setOpen(false); setEditing(null) }

  const handleSave = (data: Omit<AluminiumProfile, 'id'>) => {
    if (editing) updateAluminiumProfile({ ...data, id: editing.id })
    else          addAluminiumProfile({ ...data, id: uuid() })
    closeModal()
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this profile?')) deleteAluminiumProfile(id)
  }

  const byType = (t: ProfileType) => state.aluminiumProfiles.filter(p => p.type === t)

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Window & Door Profiles</h1>
          <p>Define sliding, opening, fixed and awning configurations</p>
        </div>
        <button className="btn btn-primary" onClick={openCreate}>
          <Plus size={15} /> Add Profile
        </button>
      </div>

      {state.aluminiumProfiles.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon">🪟</div>
          <h3>No profiles yet</h3>
          <p>Create your first window or door profile. Bar profiles must be set up first.</p>
          {state.barProfiles.length === 0 && (
            <p style={{ color: 'var(--warning)', fontSize: 13, marginTop: 4 }}>⚠ No bar profiles found — add bar profiles first.</p>
          )}
          <button className="btn btn-primary" style={{ marginTop: 8 }} onClick={openCreate}>
            <Plus size={14} /> Add Profile
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          {(['window', 'door', 'awning'] as ProfileType[]).map(t => {
            const profiles = byType(t)
            if (profiles.length === 0) return null
            return (
              <div key={t}>
                <div className="section-title" style={{ marginBottom: 10, textTransform: 'capitalize' }}>{t} profiles</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 12 }}>
                  {profiles.map(p => (
                    <ProfileCard key={p.id} profile={p} barProfiles={state.barProfiles} onEdit={() => openEdit(p)} onDelete={() => handleDelete(p.id)} />
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {open && (
        <AluminiumProfileModal
          initial={editing ?? undefined}
          barProfiles={state.barProfiles}
          onSave={handleSave}
          onClose={closeModal}
        />
      )}
    </div>
  )
}

// ── Profile card ────────────────────────────────────────────────
function ProfileCard({ profile, barProfiles, onEdit, onDelete }: {
  profile: AluminiumProfile
  barProfiles: any[]
  onEdit: () => void
  onDelete: () => void
}) {
  const [expanded, setExpanded] = useState(false)
  const subtypeLabel = PROFILE_SUBTYPES[profile.type]?.find(s => s.value === profile.subtype)?.label ?? profile.subtype
  const assignedBars = profile.bars.map(b => barProfiles.find(bp => bp.id === b.barProfileId)?.name).filter(Boolean)

  return (
    <div className="card">
      {/* Diagram */}
      <div style={{ background: 'var(--bg)', borderRadius: 'var(--radius-lg) var(--radius-lg) 0 0', padding: 16, borderBottom: '1px solid var(--border)' }}>
        <ProfileDiagram
          type={profile.type}
          subtype={profile.subtype}
          openDirection={profile.openDirection}
          slidingDirection={profile.slidingDirection}
        />
      </div>

      {/* Info */}
      <div style={{ padding: '12px 14px' }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 6 }}>
          <div>
            <div style={{ fontWeight: 700, fontSize: 14 }}>{profile.name}</div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{subtypeLabel}</div>
          </div>
          <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
            <button className="btn btn-icon btn-ghost" onClick={onEdit}><Edit2 size={13} /></button>
            <button className="btn btn-icon btn-danger" onClick={onDelete}><Trash2 size={13} /></button>
          </div>
        </div>

        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, lineHeight: 1.5 }}>
          {profile.serviceDescription || <span style={{ fontStyle: 'italic' }}>No service description</span>}
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
          <span style={{ color: 'var(--text-muted)' }}>Consumables</span>
          <span style={{ fontWeight: 600 }}>Rs {profile.consumablesPrice.toLocaleString()}</span>
        </div>

        {assignedBars.length > 0 && (
          <div style={{ marginTop: 8 }}>
            <button
              style={{ background: 'none', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'var(--text-muted)', padding: 0, fontFamily: 'var(--font)' }}
              onClick={() => setExpanded(e => !e)}
            >
              {expanded ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
              {assignedBars.length} bar profile{assignedBars.length > 1 ? 's' : ''} assigned
            </button>
            {expanded && (
              <div style={{ marginTop: 6, display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {assignedBars.map((name, i) => (
                  <span key={i} className="badge badge-orange" style={{ fontSize: 11 }}>{name}</span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

// ═══════════════════════════════════════════════════════════════
//  MODAL
// ═══════════════════════════════════════════════════════════════
function AluminiumProfileModal({ initial, barProfiles, onSave, onClose }: {
  initial?: AluminiumProfile
  barProfiles: any[]
  onSave: (data: Omit<AluminiumProfile, 'id'>) => void
  onClose: () => void
}) {
  const [form, setForm] = useState<Omit<AluminiumProfile, 'id'>>(initial ? { ...initial } : {
    name: '',
    type: 'window',
    subtype: 'sliding_2',
    openDirection: 'left',
    slidingDirection: 'both_sides',
    bars: [],
    consumablesPrice: 0,
    serviceDescription: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})

  const set = (patch: Partial<typeof form>) => setForm(prev => ({ ...prev, ...patch }))

  const isSliding  = form.subtype.startsWith('sliding')
  const isOpening  = form.subtype.startsWith('opening')

  // Filter bar profiles applicable to current type
  const availableBars = barProfiles.filter(b => b.applicableTo.includes(form.type))
  const byRole = (role: string) => availableBars.filter((b: any) => b.role === role)

  const toggleBar = (barId: string) => {
    const cur = form.bars
    if (cur.find(b => b.barProfileId === barId)) {
      set({ bars: cur.filter(b => b.barProfileId !== barId) })
    } else {
      set({ bars: [...cur, { barProfileId: barId }] })
    }
  }

  const isBarSelected = (barId: string) => form.bars.some(b => b.barProfileId === barId)

  // When type changes, reset subtype to first option for that type
  const handleTypeChange = (t: ProfileType) => {
    const firstSubtype = PROFILE_SUBTYPES[t][0].value
    set({ type: t, subtype: firstSubtype, bars: [] })
  }

  const validate = () => {
    const e: Record<string, string> = {}
    if (!form.name.trim()) e.name = 'Name is required'
    if (!form.serviceDescription.trim()) e.desc = 'Service description is required'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  const handleSubmit = () => {
    if (!validate()) return
    onSave(form)
  }

  return (
    <div className="overlay" onClick={e => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth: 760 }}>
        <div className="modal-header">
          <h2>{initial ? 'Edit Profile' : 'New Window / Door / Awning Profile'}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="modal-body" style={{ display: 'grid', gridTemplateColumns: '1fr 220px', gap: 24 }}>

          {/* ── Left column: form ──────────────────────────────── */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>

            {/* Basic info */}
            <Section title="Basic Information">
              <div className="form-group">
                <label className="form-label">Profile Name *</label>
                <input type="text" value={form.name} onChange={e => set({ name: e.target.value })} placeholder="e.g. Standard Sliding Window, Main Entrance Door" />
                {errors.name && <div className="field-error">{errors.name}</div>}
              </div>
              <div className="form-group">
                <label className="form-label">Service Description * <span style={{ fontWeight: 400, color: 'var(--text-muted)' }}>(shown on quotation)</span></label>
                <textarea
                  value={form.serviceDescription}
                  onChange={e => set({ serviceDescription: e.target.value })}
                  rows={3}
                  placeholder="e.g. Supply and installation of aluminium sliding window with insect mesh, including all hardware and fixings."
                />
                {errors.desc && <div className="field-error">{errors.desc}</div>}
              </div>
            </Section>

            {/* Type & Subtype */}
            <Section title="Type & Configuration">
              {/* Type tabs */}
              <div style={{ display: 'flex', gap: 6, marginBottom: 14 }}>
                {(['window', 'door', 'awning'] as ProfileType[]).map(t => (
                  <button
                    key={t}
                    className={`btn ${form.type === t ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ flex: 1, textTransform: 'capitalize' }}
                    onClick={() => handleTypeChange(t)}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Subtype grid */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                {PROFILE_SUBTYPES[form.type].map(({ value, label }) => (
                  <button
                    key={value}
                    className={`btn btn-sm ${form.subtype === value ? 'btn-primary' : 'btn-ghost'}`}
                    style={{ justifyContent: 'flex-start', textAlign: 'left' }}
                    onClick={() => set({ subtype: value })}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </Section>

            {/* Direction config */}
            {(isSliding || isOpening) && (
              <Section title={isSliding ? 'Sliding Direction' : 'Opening Direction'}>
                {isSliding && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {([
                      { value: 'both_sides', label: 'Panels split to both sides', desc: '4-panel: 2 left + 2 right' },
                      { value: 'one_side',   label: 'All panels slide to one side', desc: '4-panel: all 4 stack on one end' },
                    ] as { value: SlidingDirection; label: string; desc: string }[]).map(opt => (
                      <label key={opt.value} style={{ display: 'flex', gap: 10, cursor: 'pointer', padding: '9px 12px', borderRadius: 'var(--radius)', border: `1.5px solid ${form.slidingDirection === opt.value ? 'var(--accent)' : 'var(--border)'}`, background: form.slidingDirection === opt.value ? 'var(--accent-light)' : 'transparent', transition: 'all 0.15s' }}>
                        <input type="radio" name="slidingDir" value={opt.value} checked={form.slidingDirection === opt.value} onChange={() => set({ slidingDirection: opt.value })} style={{ accentColor: 'var(--accent)', minHeight: 'unset', width: 16, height: 16, marginTop: 2 }} />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: form.slidingDirection === opt.value ? 'var(--accent)' : 'var(--text)' }}>{opt.label}</div>
                          <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 2 }}>{opt.desc}</div>
                        </div>
                      </label>
                    ))}
                  </div>
                )}

                {isOpening && form.subtype !== 'opening_2' && (
                  <div>
                    <label className="form-label">Hinge side</label>
                    <div style={{ display: 'flex', gap: 8 }}>
                      {(['left', 'right'] as OpenDirection[]).map(dir => (
                        <button
                          key={dir}
                          className={`btn ${form.openDirection === dir ? 'btn-primary' : 'btn-ghost'}`}
                          style={{ flex: 1, textTransform: 'capitalize' }}
                          onClick={() => set({ openDirection: dir })}
                        >
                          {dir === 'left' ? '◀ Hinge Left' : 'Hinge Right ▶'}
                        </button>
                      ))}
                    </div>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 6 }}>Panel is hinged on this side and opens outward from the other side.</p>
                  </div>
                )}
              </Section>
            )}

            {/* Bar profile assignment */}
            <Section title="Assign Bar Profiles">
              {availableBars.length === 0 ? (
                <p style={{ fontSize: 13, color: 'var(--warning)' }}>⚠ No bar profiles found for {form.type}. Add bar profiles first and tick "{form.type}" in their usage settings.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                  {(['frame', 'panel', 'rail'] as const).map(role => {
                    const roleBars = byRole(role)
                    if (roleBars.length === 0) return null
                    return (
                      <div key={role}>
                        <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: 6 }}>{role} bars</div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                          {roleBars.map((bar: any) => (
                            <label key={bar.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 10px', borderRadius: 'var(--radius)', border: `1.5px solid ${isBarSelected(bar.id) ? 'var(--accent)' : 'var(--border)'}`, background: isBarSelected(bar.id) ? 'var(--accent-light)' : 'transparent', cursor: 'pointer', transition: 'all 0.15s' }}>
                              <input type="checkbox" checked={isBarSelected(bar.id)} onChange={() => toggleBar(bar.id)} style={{ accentColor: 'var(--accent)', minHeight: 'unset', width: 15, height: 15 }} />
                              <div style={{ flex: 1 }}>
                                <div style={{ fontSize: 13, fontWeight: 600, color: isBarSelected(bar.id) ? 'var(--accent)' : 'var(--text)' }}>{bar.name}</div>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{bar.widthInches}" · {bar.lengthM}m · Rs {bar.pricePerBar.toLocaleString()}/bar</div>
                              </div>
                            </label>
                          ))}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </Section>

            {/* Consumables */}
            <Section title="Consumables">
              <div className="form-group">
                <label className="form-label">Fixed consumables cost per unit (Rs)</label>
                <input
                  type="number" min={0} step={50}
                  value={form.consumablesPrice || ''}
                  onChange={e => set({ consumablesPrice: Number(e.target.value) })}
                  placeholder="0"
                  style={{ maxWidth: 180 }}
                />
                <p style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                  Screws, sealant, hinges, handles, locks — fixed amount added to every unit of this profile.
                </p>
              </div>
            </Section>
          </div>

          {/* ── Right column: live diagram ─────────────────────── */}
          <div style={{ position: 'sticky', top: 0, alignSelf: 'flex-start' }}>
            <div style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.5px', color: 'var(--text-muted)', marginBottom: 8 }}>Live Preview</div>
            <div style={{ background: 'var(--bg)', border: '1.5px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
              <ProfileDiagram
                type={form.type}
                subtype={form.subtype}
                openDirection={form.openDirection}
                slidingDirection={form.slidingDirection}
              />
            </div>
            <div style={{ marginTop: 10, fontSize: 12, color: 'var(--text-muted)', textAlign: 'center', lineHeight: 1.5 }}>
              {PROFILE_SUBTYPES[form.type].find(s => s.value === form.subtype)?.label}
            </div>
          </div>
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={handleSubmit}>
            {initial ? 'Update Profile' : 'Save Profile'}
          </button>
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
      {children}
    </div>
  )
}
