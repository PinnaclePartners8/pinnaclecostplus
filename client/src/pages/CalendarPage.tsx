import { useState, useMemo } from 'react'
import { useApp, useAppActions } from '../store/AppStore'
import type { CalendarEvent, CalendarEventType } from '../types'
import { Plus, ChevronLeft, ChevronRight, X, Calendar, ExternalLink } from 'lucide-react'
import { v4 as uuid } from 'uuid'

// ── Event type config ──────────────────────────────────────────────────────
const EVENT_TYPES: { value: CalendarEventType; label: string; bg: string; color: string }[] = [
  { value: 'site_visit',        label: 'Site Visit',       bg: 'var(--info-bg)',     color: 'var(--info)'       },
  { value: 'installation',      label: 'Installation',     bg: 'var(--accent-light)',color: 'var(--accent)'     },
  { value: 'fabrication_start', label: 'Fabrication',      bg: 'var(--success-bg)', color: 'var(--success)'    },
  { value: 'other',             label: 'Other',            bg: 'var(--bg-input)',   color: 'var(--text-muted)' },
]
const typeConfig = (t: CalendarEventType) => EVENT_TYPES.find(e => e.value === t) ?? EVENT_TYPES[3]

// ── Date helpers ───────────────────────────────────────────────────────────
const DAYS   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat']
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']
function toKey(d: Date) { return d.toISOString().split('T')[0] }
function today()        { return toKey(new Date()) }

// ── Main page ──────────────────────────────────────────────────────────────
export default function CalendarPage() {
  const { state } = useApp()
  const { addCalendarEvent, updateCalendarEvent, deleteCalendarEvent } = useAppActions()

  const now = new Date()
  const [viewYear,  setViewYear]  = useState(now.getFullYear())
  const [viewMonth, setViewMonth] = useState(now.getMonth())
  const [selected,  setSelected]  = useState(today())
  const [showModal, setShowModal] = useState(false)
  const [editing,   setEditing]   = useState<CalendarEvent | null>(null)
  const [showGoogleInfo, setShowGoogleInfo] = useState(false)

  // ── Calendar grid ────────────────────────────────────────────────────────
  const cells = useMemo(() => {
    const first  = new Date(viewYear, viewMonth, 1)
    const result: (Date | null)[] = []
    // pad start
    for (let i = 0; i < first.getDay(); i++) result.push(null)
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate()
    for (let d = 1; d <= daysInMonth; d++) result.push(new Date(viewYear, viewMonth, d))
    // pad end to complete grid
    while (result.length % 7 !== 0) result.push(null)
    return result
  }, [viewYear, viewMonth])

  // ── Events grouped by date ───────────────────────────────────────────────
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {}
    state.calendarEvents.forEach(e => {
      if (!map[e.date]) map[e.date] = []
      map[e.date].push(e)
    })
    return map
  }, [state.calendarEvents])

  // ── Upcoming events (next 14 days) ────────────────────────────────────────
  const upcoming = useMemo(() => {
    const t = today()
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() + 14)
    const cutKey = toKey(cutoff)
    return state.calendarEvents
      .filter(e => e.date >= t && e.date <= cutKey)
      .sort((a,b) => a.date.localeCompare(b.date))
  }, [state.calendarEvents])

  const selectedEvents = eventsByDate[selected] ?? []

  const prevMonth = () => {
    if (viewMonth === 0) { setViewYear(y => y-1); setViewMonth(11) }
    else setViewMonth(m => m-1)
  }
  const nextMonth = () => {
    if (viewMonth === 11) { setViewYear(y => y+1); setViewMonth(0) }
    else setViewMonth(m => m+1)
  }

  const handleSave = (ev: Omit<CalendarEvent,'id'> | CalendarEvent) => {
    if ('id' in ev) updateCalendarEvent(ev as CalendarEvent)
    else            addCalendarEvent({ ...ev, id: uuid() })
    setShowModal(false)
    setEditing(null)
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this event?')) deleteCalendarEvent(id)
  }

  // ── Client / quotation lookup ─────────────────────────────────────────────
  const getClient    = (id?: string) => state.clients.find(c => c.id === id)
  const getQuotation = (id?: string) => state.quotations.find(q => q.id === id)

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Calendar</h1>
          <p>Schedule site visits, installations and fabrication starts</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-ghost" onClick={() => setShowGoogleInfo(g=>!g)}>
            <ExternalLink size={14}/> Google Calendar
          </button>
          <button className="btn btn-primary" onClick={() => { setEditing(null); setShowModal(true) }}>
            <Plus size={15}/> Add Event
          </button>
        </div>
      </div>

      {/* Google Calendar info panel */}
      {showGoogleInfo && (
        <div className="card card-p" style={{ marginBottom:16, border:'1px solid var(--info)', background:'var(--info-bg)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
            <div style={{ fontWeight:700, color:'var(--info)', fontSize:14 }}>🔗 Google Calendar Sync</div>
            <button className="btn btn-icon btn-ghost btn-sm" onClick={() => setShowGoogleInfo(false)}><X size={13}/></button>
          </div>
          <div style={{ fontSize:13, color:'var(--text-2)', lineHeight:1.8 }}>
            To sync with Google Calendar, you need to set up Google OAuth in the server.<br/>
            <strong>Steps:</strong><br/>
            1. Go to <a href="https://console.cloud.google.com" target="_blank" rel="noreferrer" style={{ color:'var(--info)' }}>Google Cloud Console</a> → Create a project → Enable the <strong>Google Calendar API</strong><br/>
            2. Create OAuth 2.0 credentials → Add <code style={{ background:'var(--bg)', padding:'1px 5px', borderRadius:3 }}>http://localhost:3001/auth/google/callback</code> as redirect URI<br/>
            3. Add <code style={{ background:'var(--bg)', padding:'1px 5px', borderRadius:3 }}>GOOGLE_CLIENT_ID</code> and <code style={{ background:'var(--bg)', padding:'1px 5px', borderRadius:3 }}>GOOGLE_CLIENT_SECRET</code> to your <code style={{ background:'var(--bg)', padding:'1px 5px', borderRadius:3 }}>.env</code><br/>
            4. Install: <code style={{ background:'var(--bg)', padding:'1px 5px', borderRadius:3 }}>npm install googleapis passport passport-google-oauth20</code> in the server folder<br/>
            5. Events created here will push to Google Calendar automatically once connected.
          </div>
        </div>
      )}

      <div style={{ display:'grid', gridTemplateColumns:'1fr 280px', gap:16, alignItems:'start' }}>
        {/* ── Calendar grid ──────────────────────────────────────── */}
        <div className="card">
          {/* Month navigation */}
          <div style={{ display:'flex', alignItems:'center', justifyContent:'space-between', padding:'14px 18px', borderBottom:'1px solid var(--border)' }}>
            <button className="btn btn-icon btn-ghost" onClick={prevMonth}><ChevronLeft size={16}/></button>
            <div style={{ fontWeight:800, fontSize:16 }}>{MONTHS[viewMonth]} {viewYear}</div>
            <button className="btn btn-icon btn-ghost" onClick={nextMonth}><ChevronRight size={16}/></button>
          </div>

          {/* Day headers */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', borderBottom:'1px solid var(--border)' }}>
            {DAYS.map(d => (
              <div key={d} style={{ textAlign:'center', padding:'8px 0', fontSize:11, fontWeight:700, color:'var(--text-muted)', textTransform:'uppercase', letterSpacing:'0.5px' }}>{d}</div>
            ))}
          </div>

          {/* Day cells */}
          <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)' }}>
            {cells.map((date, i) => {
              if (!date) return <div key={`empty-${i}`} style={{ minHeight:80, borderBottom:'1px solid var(--border)', borderRight: i%7!==6?'1px solid var(--border)':'' }}/>
              const key      = toKey(date)
              const isToday  = key === today()
              const isSel    = key === selected
              const dayEvts  = eventsByDate[key] ?? []
              const isOtherMonth = date.getMonth() !== viewMonth

              return (
                <div key={key}
                  onClick={() => setSelected(key)}
                  style={{
                    minHeight: 80,
                    padding: '6px 8px',
                    borderBottom: '1px solid var(--border)',
                    borderRight: i%7!==6 ? '1px solid var(--border)' : '',
                    cursor: 'pointer',
                    background: isSel ? 'var(--accent-light)' : 'transparent',
                    transition: 'background 0.1s',
                  }}
                  onMouseEnter={e => { if(!isSel) (e.currentTarget as HTMLElement).style.background='var(--bg)' }}
                  onMouseLeave={e => { if(!isSel) (e.currentTarget as HTMLElement).style.background='transparent' }}
                >
                  <div style={{
                    width: 26, height: 26,
                    borderRadius: '50%',
                    background: isToday ? 'var(--accent)' : 'transparent',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: isToday||isSel ? 800 : 500,
                    color: isToday ? '#fff' : isOtherMonth ? 'var(--text-muted)' : 'var(--text)',
                    marginBottom: 4,
                  }}>{date.getDate()}</div>

                  {dayEvts.slice(0,3).map(ev => {
                    const cfg = typeConfig(ev.type)
                    return (
                      <div key={ev.id} style={{ fontSize:10, fontWeight:600, padding:'1px 5px', borderRadius:3, background:cfg.bg, color:cfg.color, marginBottom:2, whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
                        {ev.title}
                      </div>
                    )
                  })}
                  {dayEvts.length > 3 && (
                    <div style={{ fontSize:10, color:'var(--text-muted)', fontWeight:600 }}>+{dayEvts.length-3} more</div>
                  )}
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Right sidebar ──────────────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:12, position:'sticky', top:20 }}>

          {/* Selected day */}
          <div className="card card-p">
            <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
              <div style={{ fontWeight:700, fontSize:14 }}>
                {new Date(selected+'T12:00:00').toLocaleDateString('en-MU',{ weekday:'long', month:'long', day:'numeric' })}
              </div>
              <button className="btn btn-primary btn-sm"
                onClick={() => { setEditing({ id:'', title:'', type:'site_visit', date:selected, googleEventId:undefined }); setShowModal(true) }}>
                <Plus size={12}/>
              </button>
            </div>

            {selectedEvents.length === 0 ? (
              <p style={{ fontSize:12, color:'var(--text-muted)', textAlign:'center', padding:'12px 0' }}>No events</p>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                {selectedEvents.map(ev => {
                  const cfg    = typeConfig(ev.type)
                  const client = getClient(ev.clientId)
                  const quot   = getQuotation(ev.quotationId)
                  return (
                    <div key={ev.id} style={{ padding:'9px 10px', borderRadius:'var(--radius)', background:cfg.bg, border:`1px solid ${cfg.color}30` }}>
                      <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                        <div style={{ fontSize:12, fontWeight:700, color:cfg.color }}>{ev.title}</div>
                        <div style={{ display:'flex', gap:3 }}>
                          <button className="btn btn-icon btn-ghost btn-sm" style={{ width:22, height:22 }}
                            onClick={() => { setEditing(ev); setShowModal(true) }}>
                            ✎
                          </button>
                          <button className="btn btn-icon btn-danger btn-sm" style={{ width:22, height:22 }}
                            onClick={() => handleDelete(ev.id)}>
                            <X size={10}/>
                          </button>
                        </div>
                      </div>
                      {ev.time && <div style={{ fontSize:11, color:cfg.color, opacity:0.8, marginTop:2 }}>🕐 {ev.time}</div>}
                      {client && <div style={{ fontSize:11, color:'var(--text-2)', marginTop:2 }}>👤 {client.name}</div>}
                      {quot   && <div style={{ fontSize:11, color:'var(--text-2)', marginTop:1 }}>📋 {quot.number}</div>}
                      {ev.notes && <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:4, lineHeight:1.4 }}>{ev.notes}</div>}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Upcoming events */}
          <div className="card card-p">
            <div style={{ fontWeight:700, fontSize:13, marginBottom:10 }}>Upcoming — 14 days</div>
            {upcoming.length === 0 ? (
              <p style={{ fontSize:12, color:'var(--text-muted)' }}>Nothing scheduled</p>
            ) : (
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                {upcoming.map(ev => {
                  const cfg = typeConfig(ev.type)
                  return (
                    <div key={ev.id} style={{ display:'flex', gap:8, alignItems:'flex-start', cursor:'pointer', padding:'4px 0' }}
                      onClick={() => setSelected(ev.date)}>
                      <div style={{ width:3, borderRadius:2, background:cfg.color, alignSelf:'stretch', flexShrink:0 }}/>
                      <div style={{ flex:1, minWidth:0 }}>
                        <div style={{ fontSize:12, fontWeight:700, color:'var(--text)' }}>{ev.title}</div>
                        <div style={{ fontSize:11, color:'var(--text-muted)' }}>
                          {new Date(ev.date+'T12:00:00').toLocaleDateString('en-MU',{ month:'short', day:'numeric' })}
                          {ev.time ? ` at ${ev.time}` : ''}
                        </div>
                      </div>
                      <span style={{ fontSize:10, fontWeight:700, padding:'2px 6px', borderRadius:10, background:cfg.bg, color:cfg.color, flexShrink:0 }}>
                        {cfg.label}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Event modal ────────────────────────────────────────────── */}
      {showModal && (
        <EventModal
          initial={editing ?? undefined}
          defaultDate={selected}
          clients={state.clients}
          quotations={state.quotations}
          onSave={handleSave}
          onClose={() => { setShowModal(false); setEditing(null) }}
        />
      )}
    </div>
  )
}

// ── Event Modal ────────────────────────────────────────────────────────────
function EventModal({ initial, defaultDate, clients, quotations, onSave, onClose }: {
  initial?: Partial<CalendarEvent>
  defaultDate: string
  clients: any[]
  quotations: any[]
  onSave: (ev: Omit<CalendarEvent,'id'> | CalendarEvent) => void
  onClose: () => void
}) {
  const [form, setForm] = useState({
    title:       initial?.title       ?? '',
    type:        initial?.type        ?? 'site_visit' as CalendarEventType,
    date:        initial?.date        ?? defaultDate,
    time:        initial?.time        ?? '',
    endDate:     initial?.endDate     ?? '',
    clientId:    initial?.clientId    ?? '',
    quotationId: initial?.quotationId ?? '',
    notes:       initial?.notes       ?? '',
  })
  const [err, setErr] = useState('')
  const set = (p: Partial<typeof form>) => setForm(prev => ({...prev,...p}))

  const save = () => {
    if (!form.title.trim()) { setErr('Title is required'); return }
    if (!form.date)         { setErr('Date is required');  return }
    const ev = {
      ...(initial?.id ? { id: initial.id } : {}),
      title:       form.title,
      type:        form.type,
      date:        form.date,
      time:        form.time   || undefined,
      endDate:     form.endDate|| undefined,
      clientId:    form.clientId    || undefined,
      quotationId: form.quotationId || undefined,
      notes:       form.notes  || undefined,
    }
    onSave(ev as any)
  }

  return (
    <div className="overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:480 }}>
        <div className="modal-header">
          <h2>{initial?.id ? 'Edit Event' : 'New Event'}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:14 }}>

          <div className="form-group">
            <label className="form-label">Event Type</label>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
              {EVENT_TYPES.map(et => (
                <button key={et.value}
                  className={`btn btn-sm ${form.type===et.value?'btn-primary':'btn-ghost'}`}
                  style={{ justifyContent:'flex-start', gap:7, ...(form.type===et.value?{}:{ borderColor: et.color+'60', color: et.color }) }}
                  onClick={() => set({ type: et.value })}>
                  <span style={{ width:8, height:8, borderRadius:'50%', background: form.type===et.value?'rgba(255,255,255,0.8)':et.color, flexShrink:0 }}/>
                  {et.label}
                </button>
              ))}
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Title *</label>
            <input type="text" value={form.title} onChange={e => set({ title:e.target.value })}
              placeholder="e.g. Site visit — Johnson residence"/>
            {err && <div className="field-error">{err}</div>}
          </div>

          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Date *</label>
              <input type="date" value={form.date} onChange={e => set({ date:e.target.value })}/>
            </div>
            <div className="form-group">
              <label className="form-label">Time</label>
              <input type="time" value={form.time} onChange={e => set({ time:e.target.value })}/>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">End Date <span style={{ fontWeight:400, color:'var(--text-muted)' }}>(optional — for multi-day)</span></label>
            <input type="date" value={form.endDate} onChange={e => set({ endDate:e.target.value })}/>
          </div>

          <div className="form-group">
            <label className="form-label">Client <span style={{ fontWeight:400, color:'var(--text-muted)' }}>(optional)</span></label>
            <select value={form.clientId} onChange={e => set({ clientId:e.target.value })}>
              <option value="">— No client —</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.name}{c.company?` (${c.company})`:''}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Quotation <span style={{ fontWeight:400, color:'var(--text-muted)' }}>(optional)</span></label>
            <select value={form.quotationId} onChange={e => set({ quotationId:e.target.value })}>
              <option value="">— No quotation —</option>
              {quotations.map(q => <option key={q.id} value={q.id}>{q.number} — {q.client.name}</option>)}
            </select>
          </div>

          <div className="form-group">
            <label className="form-label">Notes</label>
            <textarea value={form.notes} onChange={e => set({ notes:e.target.value })} rows={2} placeholder="Any details about this event..."/>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>
            <Calendar size={14}/> {initial?.id ? 'Update' : 'Add Event'}
          </button>
        </div>
      </div>
    </div>
  )
}
