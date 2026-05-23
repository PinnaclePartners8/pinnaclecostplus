import { useState, useMemo } from 'react'
import { useApp, useAppActions } from '../store/AppStore'
import { generateInvoicePDF } from '../lib/pdfGenerator'
import type { AccountingEntry, EntrySubType } from '../types'
import {
  Plus, Trash2, X, Download, TrendingUp, TrendingDown,
  BookOpen, Filter,
} from 'lucide-react'
import { v4 as uuid } from 'uuid'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'

// ── Sub-type config ────────────────────────────────────────────────────────
const SUBTYPES: { value: EntrySubType; label: string; type: 'income'|'expense' }[] = [
  { value: 'cash_sale',      label: 'Cash Sale',      type: 'income'  },
  { value: 'invoice_payment',label: 'Invoice Payment',type: 'income'  },
  { value: 'other_income',   label: 'Other Income',   type: 'income'  },
  { value: 'expense',        label: 'Expense',        type: 'expense' },
  { value: 'purchase',       label: 'Purchase',       type: 'expense' },
]

type ActiveTab = 'cashbook' | 'income' | 'expenses' | 'statement'

function today() { return new Date().toISOString().split('T')[0] }

export default function AccountingPage() {
  const { state } = useApp()
  const { addEntry, deleteEntry } = useAppActions()
  const [tab, setTab]         = useState<ActiveTab>('cashbook')
  const [showModal, setModal] = useState(false)
  const [filterMonth, setFilterMonth] = useState('')
  const [form, setForm]       = useState({
    date: today(), description: '', category: '',
    amount: '' as number|'', subType: 'expense' as EntrySubType,
  })

  const cur = state.companyInfo.currency || 'Rs'
  const fmt = (n: number) => `${cur} ${n.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`
  const set = (p: Partial<typeof form>) => setForm(prev => ({...prev,...p}))

  // ── Filtered entries ───────────────────────────────────────────────────
  const filtered = useMemo(() => {
    let entries = [...state.entries].sort((a,b) => b.date.localeCompare(a.date))
    if (filterMonth) entries = entries.filter(e => e.date.startsWith(filterMonth))
    return entries
  }, [state.entries, filterMonth])

  const income   = filtered.filter(e => e.type === 'income')
  const expenses = filtered.filter(e => e.type === 'expense')

  const totalIncome   = income.reduce((s,e)=>s+e.amount,0)
  const totalExpenses = expenses.reduce((s,e)=>s+e.amount,0)
  const netIncome     = totalIncome - totalExpenses

  // ── Add entry ──────────────────────────────────────────────────────────
  const handleAdd = () => {
    if (!form.description.trim() || !form.amount || Number(form.amount) <= 0) return
    const sub = SUBTYPES.find(s => s.value === form.subType)!
    addEntry({
      id: uuid(),
      date:        form.date,
      description: form.description,
      category:    form.category,
      amount:      Number(form.amount),
      type:        sub.type,
      subType:     form.subType,
    })
    setForm({ date:today(), description:'', category:'', amount:'', subType:form.subType })
    setModal(false)
  }

  // ── Income statement PDF ────────────────────────────────────────────────
  const downloadStatement = () => {
    const doc    = new jsPDF()
    const color  = state.companyInfo.templateColor || '#F97316'
    const [r,g,b] = [parseInt(color.slice(1,3),16), parseInt(color.slice(3,5),16), parseInt(color.slice(5,7),16)]

    doc.setFontSize(16); doc.setFont('helvetica','bold')
    doc.setTextColor(r,g,b)
    doc.text('INCOME STATEMENT', 14, 18)
    doc.setFontSize(9); doc.setFont('helvetica','normal')
    doc.setTextColor(100,100,100)
    doc.text(`${state.companyInfo.name || 'PinnacleCostPlus'} · Generated ${today()}${filterMonth?` · ${filterMonth}`:''}`, 14, 25)

    autoTable(doc, {
      startY: 32,
      head: [['Date','Description','Category','Amount']],
      body: income.map(e => [e.date, e.description, e.category, fmt(e.amount)]),
      headStyles: { fillColor:[r,g,b], textColor:[255,255,255], fontSize:8 },
      bodyStyles: { fontSize:8 },
      foot: [['','','Total Income', fmt(totalIncome)]],
      footStyles: { fontStyle:'bold', fontSize:9 },
    })

    const y1 = (doc as any).lastAutoTable.finalY + 8
    autoTable(doc, {
      startY: y1,
      head: [['Date','Description','Category','Amount']],
      body: expenses.map(e => [e.date, e.description, e.category, fmt(e.amount)]),
      headStyles: { fillColor:[60,60,60], textColor:[255,255,255], fontSize:8 },
      bodyStyles: { fontSize:8 },
      foot: [['','','Total Expenses', fmt(totalExpenses)]],
      footStyles: { fontStyle:'bold', fontSize:9 },
    })

    const y2 = (doc as any).lastAutoTable.finalY + 6
    doc.setFontSize(12); doc.setFont('helvetica','bold')
    doc.setTextColor(netIncome>=0?r:200, netIncome>=0?g:50, netIncome>=0?b:50)
    doc.text(`Net Income: ${fmt(netIncome)}`, 14, y2)
    doc.save('Income_Statement.pdf')
  }

  // ── Entry table ─────────────────────────────────────────────────────────
  const EntryTable = ({ entries }: { entries: AccountingEntry[] }) => {
    if (entries.length === 0) return (
      <div className="empty-state" style={{ padding:'32px 0' }}>
        <div className="empty-state-icon"><BookOpen size={20}/></div>
        <p>No entries{filterMonth ? ` for ${filterMonth}` : ''}</p>
      </div>
    )
    const total = entries.reduce((s,e)=>s+e.amount,0)
    return (
      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Date</th><th>Description</th><th>Category</th>
              <th>Type</th><th style={{textAlign:'right'}}>Amount</th><th></th>
            </tr>
          </thead>
          <tbody>
            {entries.map(e => (
              <tr key={e.id}>
                <td style={{fontSize:12,color:'var(--text-muted)',whiteSpace:'nowrap'}}>{e.date}</td>
                <td style={{fontWeight:600}}>{e.description}</td>
                <td style={{fontSize:12,color:'var(--text-muted)'}}>{e.category || '—'}</td>
                <td>
                  <span className={`badge ${e.type==='income'?'badge-green':'badge-red'}`} style={{fontSize:10}}>
                    {e.subType.replace('_',' ')}
                  </span>
                </td>
                <td style={{textAlign:'right',fontWeight:700,color:e.type==='income'?'var(--success)':'var(--danger)'}}>
                  {e.type==='income'?'+':'-'} {fmt(e.amount)}
                </td>
                <td>
                  <button className="btn btn-icon btn-danger" style={{width:28,height:28}}
                    onClick={() => { if(window.confirm('Delete entry?')) deleteEntry(e.id) }}>
                    <Trash2 size={12}/>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr style={{borderTop:'2px solid var(--border)'}}>
              <td colSpan={4} style={{fontWeight:700,padding:'10px 14px'}}>Total</td>
              <td style={{textAlign:'right',fontWeight:800,fontSize:14,padding:'10px 14px'}}>{fmt(total)}</td>
              <td/>
            </tr>
          </tfoot>
        </table>
      </div>
    )
  }

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Accounting</h1>
          <p>Track income and expenses</p>
        </div>
        <div style={{ display:'flex', gap:8 }}>
          <button className="btn btn-ghost" onClick={downloadStatement}>
            <Download size={14}/> Income Statement
          </button>
          <button className="btn btn-primary" onClick={() => setModal(true)}>
            <Plus size={15}/> Add Entry
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid-3" style={{ marginBottom:20 }}>
        <div className="stat-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div className="stat-label">Total Income</div>
            <TrendingUp size={16} style={{ color:'var(--success)' }}/>
          </div>
          <div className="stat-value" style={{ color:'var(--success)', fontSize:22 }}>{fmt(totalIncome)}</div>
        </div>
        <div className="stat-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div className="stat-label">Total Expenses</div>
            <TrendingDown size={16} style={{ color:'var(--danger)' }}/>
          </div>
          <div className="stat-value" style={{ color:'var(--danger)', fontSize:22 }}>{fmt(totalExpenses)}</div>
        </div>
        <div className="stat-card">
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
            <div className="stat-label">Net Income</div>
            <BookOpen size={16} style={{ color:'var(--accent)' }}/>
          </div>
          <div className="stat-value" style={{ color: netIncome>=0?'var(--success)':'var(--danger)', fontSize:22 }}>
            {fmt(netIncome)}
          </div>
        </div>
      </div>

      {/* Month filter */}
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:16 }}>
        <Filter size={14} style={{ color:'var(--text-muted)' }}/>
        <input
          type="month" value={filterMonth}
          onChange={e => setFilterMonth(e.target.value)}
          style={{ width:160, minHeight:36, fontSize:13 }}
        />
        {filterMonth && (
          <button className="btn btn-ghost btn-sm" onClick={() => setFilterMonth('')}>
            <X size={12}/> Clear
          </button>
        )}
      </div>

      {/* Tabs */}
      <div className="tabs">
        {([
          { id:'cashbook',  label:'Cash Book'        },
          { id:'income',    label:'Income'            },
          { id:'expenses',  label:'Expenses'          },
          { id:'statement', label:'Income Statement'  },
        ] as { id:ActiveTab; label:string }[]).map(({ id, label }) => (
          <button key={id} className={`tab${tab===id?' active':''}`} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </div>

      <div className="card">
        {tab === 'cashbook'  && <EntryTable entries={filtered} />}
        {tab === 'income'    && <EntryTable entries={income} />}
        {tab === 'expenses'  && <EntryTable entries={expenses} />}
        {tab === 'statement' && (
          <div style={{ padding:20 }}>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontWeight:700, fontSize:14, marginBottom:12, display:'flex', alignItems:'center', gap:8 }}>
                <TrendingUp size={14} style={{ color:'var(--success)' }}/> Revenue
              </div>
              <EntryTable entries={income} />
            </div>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontWeight:700, fontSize:14, marginBottom:12, display:'flex', alignItems:'center', gap:8 }}>
                <TrendingDown size={14} style={{ color:'var(--danger)' }}/> Expenses
              </div>
              <EntryTable entries={expenses} />
            </div>
            <div style={{ borderTop:'2px solid var(--border)', paddingTop:16, display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span style={{ fontSize:18, fontWeight:800 }}>Net Income</span>
              <span style={{ fontSize:22, fontWeight:800, color: netIncome>=0?'var(--success)':'var(--danger)' }}>
                {fmt(netIncome)}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Add entry modal */}
      {showModal && (
        <div className="overlay" onClick={e => e.target===e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth:460 }}>
            <div className="modal-header">
              <h2>Add Entry</h2>
              <button className="btn btn-icon btn-ghost" onClick={() => setModal(false)}><X size={16}/></button>
            </div>
            <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:14 }}>
              <div className="form-group">
                <label className="form-label">Type</label>
                <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:6 }}>
                  {SUBTYPES.map(s => (
                    <button key={s.value}
                      className={`btn btn-sm ${form.subType===s.value?'btn-primary':'btn-ghost'}`}
                      style={{ justifyContent:'flex-start' }}
                      onClick={() => set({ subType:s.value })}>
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid-2">
                <div className="form-group">
                  <label className="form-label">Date</label>
                  <input type="date" value={form.date} onChange={e => set({ date:e.target.value })}/>
                </div>
                <div className="form-group">
                  <label className="form-label">Amount ({cur})</label>
                  <input type="number" min={0} step={0.01} value={form.amount}
                    onChange={e => set({ amount: e.target.value===''?'':Number(e.target.value) })}
                    placeholder="0.00"/>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Description *</label>
                <input type="text" value={form.description} onChange={e => set({ description:e.target.value })}
                  placeholder="What is this entry for?"/>
              </div>
              <div className="form-group">
                <label className="form-label">Category</label>
                <input type="text" value={form.category} onChange={e => set({ category:e.target.value })}
                  placeholder="e.g. Office, Transport, Materials"/>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
              <button className="btn btn-primary" onClick={handleAdd}>Add Entry</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
