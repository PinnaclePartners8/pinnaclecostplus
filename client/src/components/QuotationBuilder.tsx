import { useState, useMemo } from 'react'
import { useApp, useAppActions } from '../store/AppStore'
import { calculateItem, applyDiscount, allocateHiddenCosts, resolveTermsVariables } from '../lib/calculations'
import { ProfileDiagram } from '../pages/profiles/AluminiumProfilesPage'
import type {
  Quotation, QuotationStatus, QuotationItem, Client,
  ProfileType, FillingConfig, ItemDiscount, ItemCalculation,
  AluminiumProfile, HiddenCostProfile, FixedServiceProfile,
} from '../types'
import { PROFILE_SUBTYPES } from '../types'
import {
  ArrowLeft, Plus, Trash2, Edit2, X, ChevronDown, ChevronUp,
  User, Save, Send, Tag, Calendar,
} from 'lucide-react'
import { v4 as uuid } from 'uuid'

// ── Helpers ────────────────────────────────────────────────────────────────
function genNumber(quotations: Quotation[]) {
  const y = new Date().getFullYear()
  const n = quotations.filter(q => q.number.startsWith(`QT-${y}`)).length + 1
  return `QT-${y}-${String(n).padStart(3,'0')}`
}
function today() { return new Date().toISOString().split('T')[0] }
function addDays(d: Date, n: number) {
  const r = new Date(d); r.setDate(r.getDate()+n); return r.toISOString().split('T')[0]
}

// ── Draft state ────────────────────────────────────────────────────────────
interface DraftState {
  client: Client | null
  items: QuotationItem[]
  selectedHiddenIds: string[]
  selectedFixedIds: string[]
  depositPct: number
  validDays: number
  notes: string
  commencementDate: string
}
function initDraft(existing?: Quotation): DraftState {
  if (existing) return {
    client: existing.client,
    items: existing.items,
    selectedHiddenIds: existing.hiddenCostProfiles.map(h=>h.id),
    selectedFixedIds:  existing.fixedServices.map(f=>f.serviceProfileId),
    depositPct:        existing.depositPercentage,
    validDays:         30,
    notes:             existing.notes ?? '',
    commencementDate:  existing.fabricationCommencementDate ?? '',
  }
  return { client:null, items:[], selectedHiddenIds:[], selectedFixedIds:[], depositPct:50, validDays:30, notes:'', commencementDate:'' }
}

// ── Modal item state ───────────────────────────────────────────────────────
interface ModalState {
  step: 'profile'|'config'
  profileType: ProfileType
  profileId: string
  widthCm: number|''
  heightCm: number|''
  quantity: number
  filling: FillingConfig
  labourDays: number|''
  profitMarginPct: number
  discount: ItemDiscount
  serviceDescription: string
  editingItemId: string|null
}
function initModal(defaultMargin: number, editingItem?: QuotationItem): ModalState {
  if (editingItem) return {
    step: 'config',
    profileType:       editingItem.profileType,
    profileId:         editingItem.profileId,
    widthCm:           editingItem.widthCm,
    heightCm:          editingItem.heightCm,
    quantity:          editingItem.quantity,
    filling:           editingItem.filling,
    labourDays:        editingItem.labourDays,
    profitMarginPct:   editingItem.profitMarginPct,
    discount:          editingItem.discount,
    serviceDescription:editingItem.serviceDescription,
    editingItemId:     editingItem.id,
  }
  return {
    step:'profile', profileType:'window', profileId:'',
    widthCm:'', heightCm:'', quantity:1,
    filling:{ type:'none', pricePerUnit:0, unit:'m2' },
    labourDays:'', profitMarginPct:defaultMargin,
    discount:{ enabled:false, type:'percentage', value:0 },
    serviceDescription:'', editingItemId:null,
  }
}

// ══════════════════════════════════════════════════════════════════════════
//  MAIN BUILDER
// ══════════════════════════════════════════════════════════════════════════
interface Props {
  existingQuotation?: Quotation
  onBack: () => void
}

export default function QuotationBuilder({ existingQuotation, onBack }: Props) {
  const { state } = useApp()
  const { addQuotation, updateQuotation, addClient, addCalendarEvent } = useAppActions()
  const { companyInfo, barProfiles, aluminiumProfiles, hiddenCostProfiles, fixedServiceProfiles, clients, quotations } = state

  const [draft, setDraft]               = useState<DraftState>(() => initDraft(existingQuotation))
  const [showItemModal, setShowItemModal]= useState(false)
  const [editingItem, setEditingItem]   = useState<QuotationItem|undefined>()
  const [showClientModal, setShowClientModal] = useState(false)
  const [showClientSearch, setShowClientSearch] = useState(false)
  const [clientQ, setClientQ]           = useState('')
  const [termsExpanded, setTermsExpanded] = useState(false)
  const [saved, setSaved]               = useState(false)

  const setD = (p: Partial<DraftState>) => setDraft(prev => ({...prev,...p}))
  const cur  = companyInfo.currency || 'Rs'
  const fmt  = (n: number) => `${cur} ${n.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`

  // ── Totals (memo) ─────────────────────────────────────────────────────
  const totals = useMemo(() => {
    const hcProfiles = hiddenCostProfiles.filter(h => draft.selectedHiddenIds.includes(h.id))
    const totalFabDays = draft.items.reduce((s,i) => s + i.labourDays * i.quantity, 0)
    const shares = allocateHiddenCosts(draft.items, hcProfiles, totalFabDays)

    const itemsWithHidden = draft.items.map((item,i) => ({
      ...item,
      hiddenCostShare: shares[i],
      lineGrandTotal: item.lineTotalBeforeHidden + shares[i],
    }))

    const totalHidden = hcProfiles.reduce((s,hc) => {
      return s + (hc.rateType==='per_day' ? hc.amount*totalFabDays : hc.amount)
    }, 0)

    const totalArea = draft.items.reduce((s,i) => s + (i.widthCm/100)*(i.heightCm/100)*i.quantity, 0)
    const selFixed = fixedServiceProfiles.filter(f => draft.selectedFixedIds.includes(f.id)).map(f => {
      let amt = f.amount
      if (f.pricingType==='per_item') amt = f.amount * draft.items.reduce((s,i)=>s+i.quantity,0)
      if (f.pricingType==='per_m2')   amt = f.amount * totalArea
      return { serviceProfileId:f.id, serviceName:f.name, computedAmount:amt }
    })

    const totalFixed = selFixed.reduce((s,f)=>s+f.computedAmount,0)
    const itemsSubtotal = itemsWithHidden.reduce((s,i)=>s+i.lineGrandTotal,0)
    const grandTotal = itemsSubtotal + totalFixed

    return { itemsWithHidden, totalFabDays, totalHidden, selFixed, totalFixed, itemsSubtotal, grandTotal }
  }, [draft.items, draft.selectedHiddenIds, draft.selectedFixedIds, hiddenCostProfiles, fixedServiceProfiles])

  // ── Resolved T&C ──────────────────────────────────────────────────────
  const resolvedTerms = useMemo(() =>
    resolveTermsVariables(companyInfo.termsTemplate || '', totals.totalFabDays, draft.depositPct),
    [companyInfo.termsTemplate, totals.totalFabDays, draft.depositPct]
  )

  // ── Add / update item ──────────────────────────────────────────────────
  const handleAddItem = (item: QuotationItem) => {
    if (editingItem) {
      setD({ items: draft.items.map(i => i.id===item.id ? item : i) })
    } else {
      setD({ items: [...draft.items, item] })
    }
    setShowItemModal(false)
    setEditingItem(undefined)
  }

  const removeItem = (id: string) => setD({ items: draft.items.filter(i=>i.id!==id) })

  const updateDiscount = (itemId: string, discount: ItemDiscount) => {
    setD({ items: draft.items.map(i => {
      if (i.id !== itemId) return i
      const unitAfter = applyDiscount(i.unitFinalPrice, discount)
      return { ...i, discount, unitPriceAfterDiscount:unitAfter, lineTotalBeforeHidden:unitAfter*i.quantity }
    })})
  }

  // ── Save ───────────────────────────────────────────────────────────────
  const handleSave = (status: QuotationStatus = 'draft') => {
    if (!draft.client) { alert('Please select a client'); return }
    if (draft.items.length === 0) { alert('Please add at least one item'); return }

    const hcProfiles = hiddenCostProfiles.filter(h => draft.selectedHiddenIds.includes(h.id))
    const shares = allocateHiddenCosts(draft.items, hcProfiles, totals.totalFabDays)
    const finalItems = draft.items.map((item,i) => ({
      ...item,
      hiddenCostShare: shares[i],
      lineGrandTotal: item.lineTotalBeforeHidden + shares[i],
    }))

    const q: Quotation = {
      id:                    existingQuotation?.id ?? uuid(),
      number:                existingQuotation?.number ?? genNumber(quotations),
      client:                draft.client,
      date:                  today(),
      validUntil:            addDays(new Date(), draft.validDays),
      status,
      items:                 finalItems,
      fixedServices:         totals.selFixed,
      hiddenCostProfiles:    hcProfiles,
      depositPercentage:     draft.depositPct,
      totalFabricationDays:  totals.totalFabDays,
      totalMaterialCost:     finalItems.reduce((s,i)=>s+i.calculation.totalMaterialCost*i.quantity,0),
      totalLabourCost:       finalItems.reduce((s,i)=>s+i.calculation.labourCost*i.quantity,0),
      totalHiddenCosts:      totals.totalHidden,
      totalFixedServices:    totals.totalFixed,
      grandTotal:            totals.grandTotal,
      termsAndConditions:    resolvedTerms,
      notes:                 draft.notes,
      fabricationCommencementDate: draft.commencementDate || undefined,
    }

    if (existingQuotation) updateQuotation(q)
    else addQuotation(q)

    // Auto-add fabrication start to calendar if date set
    if (draft.commencementDate) {
      const existing = state.calendarEvents.find(e =>
        e.quotationId === q.id && e.type === 'fabrication_start'
      )
      if (!existing) {
        addCalendarEvent({
          id:          uuid(),
          title:       `Fabrication Start — ${q.number}`,
          type:        'fabrication_start',
          date:        draft.commencementDate,
          clientId:    draft.client?.id,
          quotationId: q.id,
          notes:       `${totals.totalFabDays} working day${totals.totalFabDays!==1?'s':''}`,
        })
      }
    }
    setSaved(true)
    setTimeout(() => { setSaved(false); onBack() }, 800)
  }

  const filteredClients = clients.filter(c =>
    c.name.toLowerCase().includes(clientQ.toLowerCase()) ||
    (c.company||'').toLowerCase().includes(clientQ.toLowerCase())
  )

  return (
    <div>
      {/* ── Header ──────────────────────────────────────────────── */}
      <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:24 }}>
        <button className="btn btn-ghost btn-sm" onClick={onBack}><ArrowLeft size={14}/> Back</button>
        <div style={{ flex:1 }}>
          <h1 style={{ fontSize:22, fontWeight:800, letterSpacing:'-0.4px' }}>
            {existingQuotation ? `Edit ${existingQuotation.number}` : 'New Quotation'}
          </h1>
        </div>
        <button className="btn btn-ghost" onClick={() => handleSave('draft')} disabled={saved}>
          <Save size={14}/> {saved ? 'Saved ✓' : 'Save Draft'}
        </button>
        <button className="btn btn-primary" onClick={() => handleSave('sent')} disabled={saved}>
          <Send size={14}/> Save & Send
        </button>
      </div>

      <div style={{ display:'grid', gridTemplateColumns:'1fr 300px', gap:20, alignItems:'start' }}>
        {/* ── Left column ───────────────────────────────────────── */}
        <div style={{ display:'flex', flexDirection:'column', gap:16 }}>

          {/* Client */}
          <div className="card card-p">
            <div className="section-title" style={{ marginBottom:12 }}>Client</div>
            {draft.client ? (
              <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ width:36, height:36, background:'var(--accent-light)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                  <User size={16} style={{ color:'var(--accent)' }}/>
                </div>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700 }}>{draft.client.name}</div>
                  <div style={{ fontSize:12, color:'var(--text-muted)' }}>
                    {[draft.client.company, draft.client.phone, draft.client.email].filter(Boolean).join(' · ')}
                  </div>
                </div>
                <button className="btn btn-ghost btn-sm" onClick={() => setD({ client:null })}>Change</button>
              </div>
            ) : (
              <div style={{ display:'flex', gap:8 }}>
                <div style={{ flex:1, position:'relative' }}>
                  <input
                    type="text"
                    placeholder="Search existing clients..."
                    value={clientQ}
                    onChange={e => { setClientQ(e.target.value); setShowClientSearch(true) }}
                    onFocus={() => setShowClientSearch(true)}
                  />
                  {showClientSearch && clientQ.length > 0 && (
                    <div style={{ position:'absolute', top:'100%', left:0, right:0, background:'var(--bg-card)', border:'1px solid var(--border)', borderRadius:'var(--radius)', boxShadow:'var(--shadow)', zIndex:10, maxHeight:200, overflowY:'auto' }}>
                      {filteredClients.length === 0 ? (
                        <div style={{ padding:'10px 14px', fontSize:13, color:'var(--text-muted)' }}>No clients found</div>
                      ) : filteredClients.map(c => (
                        <div key={c.id} style={{ padding:'10px 14px', cursor:'pointer', fontSize:13, borderBottom:'1px solid var(--border)' }}
                          onMouseDown={() => { setD({ client:c }); setShowClientSearch(false); setClientQ('') }}>
                          <div style={{ fontWeight:600 }}>{c.name}</div>
                          {c.company && <div style={{ fontSize:11, color:'var(--text-muted)' }}>{c.company}</div>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <button className="btn btn-secondary" onClick={() => setShowClientModal(true)}>
                  <Plus size={13}/> New Client
                </button>
              </div>
            )}
          </div>

          {/* Items */}
          <div className="card">
            <div className="card-header">
              <span>Items</span>
              <span style={{ marginLeft:'auto', fontSize:12, color:'var(--text-muted)' }}>{draft.items.length} item{draft.items.length!==1?'s':''}</span>
            </div>
            <div>
              {draft.items.length === 0 ? (
                <div style={{ padding:'28px 20px', textAlign:'center', color:'var(--text-muted)', fontSize:13 }}>
                  No items yet. Click "Add Item" below.
                </div>
              ) : (
                totals.itemsWithHidden.map((item, idx) => (
                  <ItemCard
                    key={item.id}
                    item={item}
                    index={idx+1}
                    currency={cur}
                    onEdit={() => { setEditingItem(draft.items.find(i=>i.id===item.id)); setShowItemModal(true) }}
                    onRemove={() => removeItem(item.id)}
                    onDiscountChange={d => updateDiscount(item.id, d)}
                  />
                ))
              )}
            </div>
            <div style={{ padding:'12px 18px', borderTop: draft.items.length > 0 ? '1px solid var(--border)' : 'none' }}>
              <button className="btn btn-secondary" style={{ width:'100%' }} onClick={() => { setEditingItem(undefined); setShowItemModal(true) }}>
                <Plus size={14}/> Add Item
              </button>
            </div>
          </div>

          {/* Hidden costs — only when items > 2 */}
          {draft.items.length > 2 && hiddenCostProfiles.length > 0 && (
            <div className="card card-p">
              <div className="section-title" style={{ marginBottom:12 }}>
                Hidden Costs
                <span style={{ marginLeft:8, fontSize:11, color:'var(--text-muted)', textTransform:'none', fontWeight:400 }}>
                  — divided equally across {draft.items.length} items
                </span>
              </div>
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                {hiddenCostProfiles.map(hc => {
                  const amt = hc.rateType==='per_day' ? hc.amount*totals.totalFabDays : hc.amount
                  const share = draft.selectedHiddenIds.includes(hc.id) ? amt/draft.items.length : 0
                  return (
                    <label key={hc.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:'var(--radius)', border:`1.5px solid ${draft.selectedHiddenIds.includes(hc.id)?'var(--accent)':'var(--border)'}`, background: draft.selectedHiddenIds.includes(hc.id)?'var(--accent-light)':'transparent', cursor:'pointer', transition:'all 0.15s' }}>
                      <input type="checkbox" checked={draft.selectedHiddenIds.includes(hc.id)}
                        onChange={() => setD({ selectedHiddenIds: draft.selectedHiddenIds.includes(hc.id) ? draft.selectedHiddenIds.filter(id=>id!==hc.id) : [...draft.selectedHiddenIds, hc.id] })}
                        style={{ accentColor:'var(--accent)', minHeight:'unset', width:15, height:15 }}/>
                      <div style={{ flex:1 }}>
                        <span style={{ fontSize:13, fontWeight:600 }}>{hc.name}</span>
                        <span style={{ fontSize:12, color:'var(--text-muted)', marginLeft:8 }}>
                          {cur} {amt.toLocaleString()} {hc.rateType==='per_day'?`(${totals.totalFabDays} days)`:'fixed'}
                        </span>
                      </div>
                      {draft.selectedHiddenIds.includes(hc.id) && (
                        <span style={{ fontSize:12, fontWeight:700, color:'var(--accent)' }}>→ {cur} {share.toLocaleString()}/item</span>
                      )}
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {/* Fixed services */}
          {fixedServiceProfiles.length > 0 && (
            <div className="card card-p">
              <div className="section-title" style={{ marginBottom:12 }}>Fixed Services</div>
              <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                {fixedServiceProfiles.map(fs => {
                  const totalArea = draft.items.reduce((s,i)=>s+(i.widthCm/100)*(i.heightCm/100)*i.quantity,0)
                  const totalQty  = draft.items.reduce((s,i)=>s+i.quantity,0)
                  const amt = fs.pricingType==='per_item' ? fs.amount*totalQty : fs.pricingType==='per_m2' ? fs.amount*totalArea : fs.amount
                  return (
                    <label key={fs.id} style={{ display:'flex', alignItems:'center', gap:10, padding:'9px 12px', borderRadius:'var(--radius)', border:`1.5px solid ${draft.selectedFixedIds.includes(fs.id)?'var(--accent)':'var(--border)'}`, background: draft.selectedFixedIds.includes(fs.id)?'var(--accent-light)':'transparent', cursor:'pointer', transition:'all 0.15s' }}>
                      <input type="checkbox" checked={draft.selectedFixedIds.includes(fs.id)}
                        onChange={() => setD({ selectedFixedIds: draft.selectedFixedIds.includes(fs.id) ? draft.selectedFixedIds.filter(id=>id!==fs.id) : [...draft.selectedFixedIds, fs.id] })}
                        style={{ accentColor:'var(--accent)', minHeight:'unset', width:15, height:15 }}/>
                      <span style={{ flex:1, fontSize:13, fontWeight:600 }}>{fs.name}</span>
                      <span style={{ fontSize:13, fontWeight:700 }}>{cur} {amt.toLocaleString('en-MU',{minimumFractionDigits:2})}</span>
                    </label>
                  )
                })}
              </div>
            </div>
          )}

          {/* Quotation details */}
          <div className="card card-p">
            <div className="section-title" style={{ marginBottom:14 }}>Quotation Details</div>
            <div className="grid-2">
              <div className="form-group">
                <label className="form-label">Valid for (days)</label>
                <input type="number" min={1} value={draft.validDays} onChange={e => setD({ validDays:Number(e.target.value) })} style={{ maxWidth:100 }}/>
              </div>
              <div className="form-group">
                <label className="form-label">Deposit Required (%)</label>
                <input type="number" min={0} max={100} value={draft.depositPct} onChange={e => setD({ depositPct:Number(e.target.value) })} style={{ maxWidth:100 }}/>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">
                <Calendar size={12} style={{ display:'inline', marginRight:5, verticalAlign:-1 }}/>
                Fabrication Commencement Date
                <span style={{ fontWeight:400, color:'var(--text-muted)', marginLeft:6 }}>(auto-adds to calendar)</span>
              </label>
              <input type="date" value={draft.commencementDate} onChange={e => setD({ commencementDate:e.target.value })} style={{ maxWidth:200 }}/>
            </div>
            <div className="form-group">
              <label className="form-label">Notes <span style={{ fontWeight:400, color:'var(--text-muted)' }}>(internal only)</span></label>
              <textarea value={draft.notes} onChange={e => setD({ notes:e.target.value })} rows={2} placeholder="Any internal notes about this job..."/>
            </div>
          </div>

          {/* Terms */}
          <div className="card card-p">
            <button style={{ display:'flex', alignItems:'center', gap:8, background:'none', border:'none', cursor:'pointer', fontFamily:'var(--font)', width:'100%', padding:0 }}
              onClick={() => setTermsExpanded(e=>!e)}>
              <div className="section-title" style={{ margin:0, flex:1, textAlign:'left' }}>Terms & Conditions</div>
              {termsExpanded ? <ChevronUp size={14} style={{ color:'var(--text-muted)' }}/> : <ChevronDown size={14} style={{ color:'var(--text-muted)' }}/>}
            </button>
            {termsExpanded && (
              <div style={{ marginTop:14, fontSize:13, color:'var(--text-2)', lineHeight:1.8, whiteSpace:'pre-wrap', background:'var(--bg)', borderRadius:'var(--radius)', padding:12 }}>
                {resolvedTerms || 'No terms configured. Add them in Settings → Terms & Conditions.'}
              </div>
            )}
          </div>

          {/* Bottom save buttons */}
          <div style={{ display:'flex', gap:10, paddingBottom:40 }}>
            <button className="btn btn-ghost btn-lg" style={{ flex:1 }} onClick={() => handleSave('draft')}>
              <Save size={15}/> Save Draft
            </button>
            <button className="btn btn-primary btn-lg" style={{ flex:2 }} onClick={() => handleSave('sent')}>
              <Send size={15}/> Save & Mark as Sent
            </button>
          </div>
        </div>

        {/* ── Right column: summary (sticky) ──────────────────── */}
        <div style={{ position:'sticky', top:20, display:'flex', flexDirection:'column', gap:12 }}>
          <div className="card card-p">
            <div style={{ fontWeight:800, fontSize:15, marginBottom:14 }}>Summary</div>
            {draft.items.length === 0 ? (
              <p style={{ fontSize:13, color:'var(--text-muted)' }}>Add items to see the total</p>
            ) : (
              <>
                {totals.itemsWithHidden.map((item,i) => (
                  <div key={item.id} style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:6 }}>
                    <span style={{ color:'var(--text-2)' }} >{i+1}. {item.profileName}</span>
                    <span style={{ fontWeight:600 }}>{fmt(item.lineGrandTotal)}</span>
                  </div>
                ))}
                <div className="divider" style={{ margin:'10px 0' }}/>
                {totals.totalHidden > 0 && (
                  <div style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:6, color:'var(--text-muted)' }}>
                    <span>Hidden costs</span><span>{fmt(totals.totalHidden)}</span>
                  </div>
                )}
                {totals.selFixed.map(f => (
                  <div key={f.serviceProfileId} style={{ display:'flex', justifyContent:'space-between', fontSize:13, marginBottom:6, color:'var(--text-muted)' }}>
                    <span>{f.serviceName}</span><span>{fmt(f.computedAmount)}</span>
                  </div>
                ))}
                <div className="divider" style={{ margin:'10px 0' }}/>
                <div style={{ display:'flex', justifyContent:'space-between', fontWeight:800, fontSize:16 }}>
                  <span>Total</span><span style={{ color:'var(--accent)' }}>{fmt(totals.grandTotal)}</span>
                </div>
                {draft.depositPct > 0 && (
                  <>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--text-muted)', marginTop:8 }}>
                      <span>Deposit ({draft.depositPct}%)</span>
                      <span>{fmt(totals.grandTotal * draft.depositPct/100)}</span>
                    </div>
                    <div style={{ display:'flex', justifyContent:'space-between', fontSize:12, color:'var(--text-muted)' }}>
                      <span>Balance due</span>
                      <span>{fmt(totals.grandTotal * (1-draft.depositPct/100))}</span>
                    </div>
                  </>
                )}
                {totals.totalFabDays > 0 && (
                  <div style={{ marginTop:12, padding:'8px 10px', background:'var(--bg)', borderRadius:'var(--radius-sm)', fontSize:12, color:'var(--text-muted)' }}>
                    🔨 {totals.totalFabDays} fabrication day{totals.totalFabDays!==1?'s':''}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ── Item modal ─────────────────────────────────────────── */}
      {showItemModal && (
        <ItemModal
          defaultMargin={companyInfo.defaultProfitMargin}
          labourDayRate={companyInfo.labourDayRate}
          aluminiumProfiles={aluminiumProfiles}
          barProfiles={barProfiles}
          currency={cur}
          editingItem={editingItem}
          onAdd={handleAddItem}
          onClose={() => { setShowItemModal(false); setEditingItem(undefined) }}
        />
      )}

      {/* ── Client modal ───────────────────────────────────────── */}
      {showClientModal && (
        <ClientModal
          onSave={c => { addClient(c); setD({ client:c }); setShowClientModal(false) }}
          onClose={() => setShowClientModal(false)}
        />
      )}
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
//  ITEM CARD
// ══════════════════════════════════════════════════════════════════════════
function ItemCard({ item, index, currency, onEdit, onRemove, onDiscountChange }: {
  item: QuotationItem & { hiddenCostShare: number; lineGrandTotal: number }
  index: number
  currency: string
  onEdit: () => void
  onRemove: () => void
  onDiscountChange: (d: ItemDiscount) => void
}) {
  const [showDiscount, setShowDiscount] = useState(item.discount.enabled)
  const fmt = (n:number) => `${currency} ${n.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`

  return (
    <div style={{ padding:'14px 18px', borderBottom:'1px solid var(--border)' }}>
      <div style={{ display:'flex', alignItems:'flex-start', gap:10 }}>
        <div style={{ width:24, height:24, background:'var(--accent)', borderRadius:6, display:'flex', alignItems:'center', justifyContent:'center', color:'#fff', fontSize:11, fontWeight:800, flexShrink:0, marginTop:1 }}>{index}</div>
        <div style={{ flex:1, minWidth:0 }}>
          <div style={{ fontWeight:700, fontSize:14 }}>{item.profileName}</div>
          <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2, lineHeight:1.4 }}>{item.serviceDescription}</div>
          <div style={{ fontSize:12, color:'var(--text-2)', marginTop:4 }}>
            {item.widthCm} × {item.heightCm} cm
            {item.filling.type !== 'none' && <span> · {item.filling.type}</span>}
            · {item.labourDays} day{item.labourDays!==1?'s':''} · Qty: {item.quantity}
          </div>

          {/* Discount row */}
          {showDiscount && (
            <div style={{ display:'flex', alignItems:'center', gap:8, marginTop:8 }}>
              <Tag size={13} style={{ color:'var(--accent)' }}/>
              <select
                value={item.discount.type}
                onChange={e => onDiscountChange({ ...item.discount, type:e.target.value as any, enabled:true })}
                style={{ width:100, minHeight:'unset', padding:'4px 8px', fontSize:12 }}
              >
                <option value="percentage">%</option>
                <option value="fixed">Fixed {currency}</option>
              </select>
              <input type="number" min={0}
                value={item.discount.value||''}
                onChange={e => onDiscountChange({ ...item.discount, value:Number(e.target.value), enabled:Number(e.target.value)>0 })}
                style={{ width:80, minHeight:'unset', padding:'4px 8px', fontSize:12 }}
                placeholder="0"
              />
              <span style={{ fontSize:12, color:'var(--text-muted)' }}>
                {item.discount.enabled ? `− ${fmt(item.unitFinalPrice - item.unitPriceAfterDiscount)}` : ''}
              </span>
            </div>
          )}
        </div>

        <div style={{ textAlign:'right', flexShrink:0 }}>
          <div style={{ fontWeight:800, fontSize:15 }}>{fmt(item.lineGrandTotal)}</div>
          {item.quantity > 1 && <div style={{ fontSize:11, color:'var(--text-muted)' }}>{fmt(item.unitPriceAfterDiscount)} × {item.quantity}</div>}
          {item.hiddenCostShare > 0 && <div style={{ fontSize:11, color:'var(--warning)' }}>+{fmt(item.hiddenCostShare)} hidden</div>}
        </div>
      </div>

      <div style={{ display:'flex', gap:6, marginTop:10 }}>
        <button className="btn btn-ghost btn-sm" onClick={() => setShowDiscount(s=>!s)}>
          <Tag size={12}/> {showDiscount ? 'Hide Discount' : 'Discount'}
        </button>
        <button className="btn btn-ghost btn-sm" onClick={onEdit}><Edit2 size={12}/> Edit</button>
        <button className="btn btn-sm btn-danger" onClick={onRemove}><Trash2 size={12}/> Remove</button>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
//  ITEM MODAL
// ══════════════════════════════════════════════════════════════════════════
function ItemModal({ defaultMargin, labourDayRate, aluminiumProfiles, barProfiles, currency, editingItem, onAdd, onClose }: {
  defaultMargin: number
  labourDayRate: number
  aluminiumProfiles: AluminiumProfile[]
  barProfiles: any[]
  currency: string
  editingItem?: QuotationItem
  onAdd: (item: QuotationItem) => void
  onClose: () => void
}) {
  const [modal, setModal] = useState<ModalState>(() => initModal(defaultMargin, editingItem))
  const setM = (p: Partial<ModalState>) => setModal(prev => ({...prev,...p}))
  const fmt = (n:number) => `${currency} ${n.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`

  const selectedProfile = aluminiumProfiles.find(p => p.id === modal.profileId)
  const profilesForType = aluminiumProfiles.filter(p => p.type === modal.profileType)

  // Live calculation
  const calc = useMemo(() => {
    if (!selectedProfile || modal.widthCm==='' || modal.heightCm==='' || modal.labourDays==='') return null
    const w = Number(modal.widthCm), h = Number(modal.heightCm)
    if (w <= 0 || h <= 0) return null
    try {
      const c = calculateItem(selectedProfile, barProfiles, w, h, Number(modal.labourDays), labourDayRate, modal.profitMarginPct, modal.filling)
      const unitFinal  = c.finalUnitPrice
      const unitAfter  = applyDiscount(unitFinal, modal.discount)
      const lineTotal  = unitAfter * modal.quantity
      return { c, unitFinal, unitAfter, lineTotal }
    } catch { return null }
  }, [selectedProfile, modal.widthCm, modal.heightCm, modal.labourDays, modal.profitMarginPct, modal.filling, modal.discount, modal.quantity, barProfiles, labourDayRate])

  const handleConfirm = () => {
    if (!selectedProfile || !calc) { alert('Please complete all fields'); return }
    const item: QuotationItem = {
      id:                  editingItem?.id ?? uuid(),
      profileType:         modal.profileType,
      profileId:           modal.profileId,
      profileName:         selectedProfile.name,
      serviceDescription:  modal.serviceDescription || selectedProfile.serviceDescription,
      widthCm:             Number(modal.widthCm),
      heightCm:            Number(modal.heightCm),
      quantity:            modal.quantity,
      filling:             modal.filling,
      labourDays:          Number(modal.labourDays),
      profitMarginPct:     modal.profitMarginPct,
      calculation:         calc.c,
      discount:            modal.discount,
      unitFinalPrice:      calc.unitFinal,
      unitPriceAfterDiscount: calc.unitAfter,
      lineTotalBeforeHidden:  calc.lineTotal,
      hiddenCostShare:     0,
      lineGrandTotal:      calc.lineTotal,
    }
    onAdd(item)
  }

  return (
    <div className="overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:800, maxHeight:'92vh' }}>
        <div className="modal-header">
          <h2>{editingItem ? 'Edit Item' : 'Add Item'}</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16}/></button>
        </div>

        <div className="modal-body">
          {modal.step === 'profile' ? (
            /* ── Step 1: Profile selection ─────────────────────── */
            <div>
              {/* Type tabs */}
              <div style={{ display:'flex', gap:8, marginBottom:16 }}>
                {(['window','door','awning'] as ProfileType[]).map(t => (
                  <button key={t} className={`btn ${modal.profileType===t?'btn-primary':'btn-ghost'}`} style={{ flex:1, textTransform:'capitalize' }}
                    onClick={() => setM({ profileType:t, profileId:'' })}>
                    {t}
                  </button>
                ))}
              </div>

              {profilesForType.length === 0 ? (
                <div className="empty-state" style={{ padding:'32px 0' }}>
                  <h3>No {modal.profileType} profiles</h3>
                  <p>Create {modal.profileType} profiles in Profiles → Window & Door first.</p>
                </div>
              ) : (
                <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(180px,1fr))', gap:10 }}>
                  {profilesForType.map(p => {
                    const label = PROFILE_SUBTYPES[p.type]?.find(s=>s.value===p.subtype)?.label ?? p.subtype
                    return (
                      <button key={p.id}
                        style={{ background: modal.profileId===p.id ? 'var(--accent-light)' : 'var(--bg-card)', border:`2px solid ${modal.profileId===p.id?'var(--accent)':'var(--border)'}`, borderRadius:'var(--radius-lg)', padding:12, cursor:'pointer', textAlign:'left', transition:'all 0.15s' }}
                        onClick={() => {
                          setM({ profileId:p.id, serviceDescription:p.serviceDescription, step:'config' })
                        }}>
                        <ProfileDiagram type={p.type} subtype={p.subtype} openDirection={p.openDirection} slidingDirection={p.slidingDirection} width={160} height={100}/>
                        <div style={{ fontSize:12, fontWeight:700, marginTop:8, color: modal.profileId===p.id?'var(--accent)':'var(--text)' }}>{p.name}</div>
                        <div style={{ fontSize:11, color:'var(--text-muted)', marginTop:2 }}>{label}</div>
                      </button>
                    )
                  })}
                </div>
              )}
            </div>
          ) : (
            /* ── Step 2: Configuration ─────────────────────────── */
            <div style={{ display:'grid', gridTemplateColumns:'1fr 200px', gap:20 }}>
              <div style={{ display:'flex', flexDirection:'column', gap:14 }}>
                <button className="btn btn-ghost btn-sm" style={{ alignSelf:'flex-start' }}
                  onClick={() => setM({ step:'profile' })}>
                  ← Back to profiles
                </button>

                {selectedProfile && (
                  <div style={{ display:'flex', gap:10, alignItems:'center', padding:'10px 12px', background:'var(--accent-light)', borderRadius:'var(--radius)', border:'1px solid var(--accent)' }}>
                    <div style={{ fontSize:13, fontWeight:700, color:'var(--accent)' }}>{selectedProfile.name}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)' }}>{PROFILE_SUBTYPES[selectedProfile.type]?.find(s=>s.value===selectedProfile.subtype)?.label}</div>
                  </div>
                )}

                {/* Service description */}
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label className="form-label">Service Description</label>
                  <textarea value={modal.serviceDescription} onChange={e => setM({ serviceDescription:e.target.value })} rows={2} placeholder="Description shown on quotation"/>
                </div>

                {/* Dimensions */}
                <div className="grid-2">
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Width (cm)</label>
                    <input type="number" min={1} value={modal.widthCm} onChange={e => setM({ widthCm: e.target.value===''?'':Number(e.target.value) })} placeholder="e.g. 120"/>
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Height (cm)</label>
                    <input type="number" min={1} value={modal.heightCm} onChange={e => setM({ heightCm: e.target.value===''?'':Number(e.target.value) })} placeholder="e.g. 90"/>
                  </div>
                </div>

                {/* Filling */}
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label className="form-label">Filling</label>
                  <div style={{ display:'flex', gap:6 }}>
                    {(['none','mesh','glass'] as const).map(f => (
                      <button key={f} className={`btn btn-sm ${modal.filling.type===f?'btn-primary':'btn-ghost'}`} style={{ flex:1, textTransform:'capitalize' }}
                        onClick={() => setM({ filling:{...modal.filling, type:f} })}>
                        {f}
                      </button>
                    ))}
                  </div>
                  {modal.filling.type !== 'none' && (
                    <div style={{ display:'flex', gap:8, marginTop:8, alignItems:'center' }}>
                      <input type="number" min={0} step={100} value={modal.filling.pricePerUnit||''}
                        onChange={e => setM({ filling:{...modal.filling, pricePerUnit:Number(e.target.value)} })}
                        placeholder="Price per unit" style={{ flex:1 }}/>
                      <select value={modal.filling.unit} onChange={e => setM({ filling:{...modal.filling, unit:e.target.value as any} })} style={{ width:70 }}>
                        <option value="m2">m²</option>
                        <option value="ft2">ft²</option>
                      </select>
                    </div>
                  )}
                </div>

                {/* Labour + margin */}
                <div className="grid-2">
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Fabrication Days</label>
                    <input type="number" min={0} step={0.5} value={modal.labourDays} onChange={e => setM({ labourDays: e.target.value===''?'':Number(e.target.value) })} placeholder="1"/>
                  </div>
                  <div className="form-group" style={{ marginBottom:0 }}>
                    <label className="form-label">Profit Margin (%)</label>
                    <input type="number" min={0} max={100} value={modal.profitMarginPct} onChange={e => setM({ profitMarginPct:Number(e.target.value) })}/>
                  </div>
                </div>

                {/* Quantity */}
                <div className="form-group" style={{ marginBottom:0 }}>
                  <label className="form-label">Quantity</label>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setM({ quantity:Math.max(1,modal.quantity-1) })}>−</button>
                    <span style={{ fontWeight:700, fontSize:16, minWidth:30, textAlign:'center' }}>{modal.quantity}</span>
                    <button className="btn btn-ghost btn-sm" onClick={() => setM({ quantity:modal.quantity+1 })}>+</button>
                  </div>
                </div>
              </div>

              {/* Live price preview */}
              <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
                {selectedProfile && (
                  <div style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:12 }}>
                    <ProfileDiagram type={selectedProfile.type} subtype={selectedProfile.subtype} openDirection={selectedProfile.openDirection} slidingDirection={selectedProfile.slidingDirection} width={180} height={120}/>
                  </div>
                )}
                {calc ? (
                  <div style={{ background:'var(--accent-light)', border:'1px solid var(--accent)', borderRadius:'var(--radius)', padding:12 }}>
                    <div style={{ fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:'0.5px', color:'var(--accent)', marginBottom:8 }}>Price Preview</div>
                    <div style={{ fontSize:11, color:'var(--text-muted)', marginBottom:4 }}>Unit price</div>
                    <div style={{ fontSize:20, fontWeight:800, color:'var(--text)' }}>{fmt(calc.unitFinal)}</div>
                    {modal.quantity > 1 && (
                      <div style={{ fontSize:13, color:'var(--accent)', fontWeight:700, marginTop:6 }}>
                        × {modal.quantity} = {fmt(calc.lineTotal)}
                      </div>
                    )}
                    <div className="divider" style={{ margin:'10px 0' }}/>
                    <div style={{ fontSize:11, color:'var(--text-muted)' }}>Material: {fmt(calc.c.totalMaterialCost)}</div>
                    <div style={{ fontSize:11, color:'var(--text-muted)' }}>Labour: {fmt(calc.c.labourCost)}</div>
                    <div style={{ fontSize:11, color:'var(--text-muted)' }}>Margin ({modal.profitMarginPct}%): {fmt(calc.c.profitAmount)}</div>
                  </div>
                ) : (
                  <div style={{ background:'var(--bg)', border:'1px solid var(--border)', borderRadius:'var(--radius)', padding:12, fontSize:12, color:'var(--text-muted)', textAlign:'center' }}>
                    Enter dimensions to see price
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          {modal.step === 'config' && (
            <button className="btn btn-primary" onClick={handleConfirm} disabled={!calc}>
              {editingItem ? 'Update Item' : 'Add to Quotation'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

// ══════════════════════════════════════════════════════════════════════════
//  CLIENT MODAL
// ══════════════════════════════════════════════════════════════════════════
function ClientModal({ onSave, onClose }: {
  onSave: (c: Client) => void
  onClose: () => void
}) {
  const [form, setForm] = useState({ name:'', company:'', email:'', phone:'', address:'' })
  const [err, setErr]   = useState('')
  const set = (p: Partial<typeof form>) => setForm(prev => ({...prev,...p}))

  const save = () => {
    if (!form.name.trim()) { setErr('Name is required'); return }
    onSave({ ...form, id:uuid(), createdAt:today() })
  }

  return (
    <div className="overlay" onClick={e => e.target===e.currentTarget && onClose()} style={{ zIndex:200 }}>
      <div className="modal" style={{ maxWidth:460 }}>
        <div className="modal-header">
          <h2>New Client</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:12 }}>
          <div className="form-group">
            <label className="form-label">Name *</label>
            <input type="text" value={form.name} onChange={e => set({ name:e.target.value })} placeholder="Client full name"/>
            {err && <div className="field-error">{err}</div>}
          </div>
          <div className="form-group">
            <label className="form-label">Company</label>
            <input type="text" value={form.company} onChange={e => set({ company:e.target.value })} placeholder="Company name (optional)"/>
          </div>
          <div className="grid-2">
            <div className="form-group">
              <label className="form-label">Phone</label>
              <input type="tel" value={form.phone} onChange={e => set({ phone:e.target.value })} placeholder="+230 5xxx xxxx"/>
            </div>
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" value={form.email} onChange={e => set({ email:e.target.value })} placeholder="email@example.com"/>
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Address</label>
            <textarea value={form.address} onChange={e => set({ address:e.target.value })} rows={2} placeholder="Street, City"/>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>Save Client</button>
        </div>
      </div>
    </div>
  )
}
