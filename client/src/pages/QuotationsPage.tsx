import { useState } from 'react'
import { useApp, useAppActions } from '../store/AppStore'
import { generateQuotationPDF } from '../lib/pdfGenerator'
import QuotationBuilder from '../components/QuotationBuilder'
import type { Quotation, QuotationStatus } from '../types'
import { Plus, FileText, Edit2, Trash2, Download } from 'lucide-react'

const STATUS_CLASS: Record<QuotationStatus, string> = {
  draft:    'badge-gray',
  sent:     'badge-blue',
  accepted: 'badge-green',
  declined: 'badge-red',
  invoiced: 'badge-orange',
}
const ALL_STATUSES: QuotationStatus[] = ['draft','sent','accepted','declined','invoiced']

export default function QuotationsPage() {
  const { state } = useApp()
  const { deleteQuotation, updateQuotation } = useAppActions()
  const [view, setView]           = useState<'list'|'create'|'edit'>('list')
  const [editingId, setEditingId] = useState<string|null>(null)

  if (view !== 'list') {
    const existing = editingId ? state.quotations.find(q => q.id === editingId) : undefined
    return (
      <QuotationBuilder
        existingQuotation={existing}
        onBack={() => { setView('list'); setEditingId(null) }}
      />
    )
  }

  const cur = state.companyInfo.currency || 'Rs'
  const fmt = (n: number) => `${cur} ${n.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Quotations</h1>
          <p>Create and manage your aluminium fabrication quotations</p>
        </div>
        <button className="btn btn-primary" onClick={() => setView('create')}>
          <Plus size={15}/> New Quotation
        </button>
      </div>

      {state.quotations.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><FileText size={22}/></div>
          <h3>No quotations yet</h3>
          <p>Create your first quotation. Make sure bar profiles and window/door profiles are set up first.</p>
          <button className="btn btn-primary" style={{marginTop:8}} onClick={() => setView('create')}>
            <Plus size={14}/> Create Quotation
          </button>
        </div>
      ) : (
        <div className="card">
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Number</th><th>Client</th><th>Date</th>
                  <th>Items</th><th>Total</th><th>Status</th>
                  <th style={{textAlign:'right'}}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {[...state.quotations].reverse().map(q => (
                  <tr key={q.id}>
                    <td><span style={{fontWeight:700,fontFamily:'var(--font-mono)',fontSize:13}}>{q.number}</span></td>
                    <td>
                      <div style={{fontWeight:600}}>{q.client.name}</div>
                      {q.client.company && <div style={{fontSize:12,color:'var(--text-muted)'}}>{q.client.company}</div>}
                    </td>
                    <td style={{color:'var(--text-muted)',fontSize:13}}>{q.date}</td>
                    <td style={{fontWeight:600,textAlign:'center'}}>{q.items.length}</td>
                    <td style={{fontWeight:700}}>{fmt(q.grandTotal)}</td>
                    <td>
                      <select
                        value={q.status}
                        onChange={e => updateQuotation({...q, status: e.target.value as QuotationStatus})}
                        className={`badge ${STATUS_CLASS[q.status]}`}
                        style={{border:'none',cursor:'pointer',fontFamily:'var(--font)',fontWeight:700,fontSize:11,appearance:'none',background:'inherit',color:'inherit',minHeight:'unset',width:'auto',padding:'3px 8px'}}
                      >
                        {ALL_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </td>
                    <td>
                      <div style={{display:'flex',gap:4,justifyContent:'flex-end'}}>
                        <button className="btn btn-icon btn-ghost" title="Edit"
                          onClick={() => { setEditingId(q.id); setView('edit') }}>
                          <Edit2 size={13}/>
                        </button>
                        <button className="btn btn-icon btn-ghost" title="Download PDF"
                          onClick={() => generateQuotationPDF(q, state.companyInfo)}>
                          <Download size={13}/>
                        </button>
                        <button className="btn btn-icon btn-danger" title="Delete"
                          onClick={() => { if(window.confirm('Delete this quotation?')) deleteQuotation(q.id) }}>
                          <Trash2 size={13}/>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
