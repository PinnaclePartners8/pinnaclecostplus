import { useState, useMemo } from 'react'
import { useApp, useAppActions } from '../store/AppStore'
import { generateInvoicePDF } from '../lib/pdfGenerator'
import type { Invoice, InvoiceStatus, Payment, Quotation } from '../types'
import { Plus, Receipt, Download, Trash2, X, CreditCard, CheckCircle2, Clock, AlertCircle } from 'lucide-react'
import { v4 as uuid } from 'uuid'

const STATUS_CLASS: Record<InvoiceStatus, string> = {
  unpaid:  'badge-red',
  partial: 'badge-yellow',
  paid:    'badge-green',
}
const STATUS_ICON: Record<InvoiceStatus, any> = {
  unpaid:  AlertCircle,
  partial: Clock,
  paid:    CheckCircle2,
}

function today()  { return new Date().toISOString().split('T')[0] }
function addDays(n: number) {
  const d = new Date(); d.setDate(d.getDate()+n)
  return d.toISOString().split('T')[0]
}
function genInvNumber(invoices: Invoice[]) {
  const y = new Date().getFullYear()
  const n = invoices.filter(i => i.invoiceNumber.startsWith(`INV-${y}`)).length + 1
  return `INV-${y}-${String(n).padStart(3,'0')}`
}
function quotationToInvoice(q: Quotation, invoices: Invoice[]): Invoice {
  return {
    ...q,
    invoiceNumber:           genInvNumber(invoices),
    invoiceDate:             today(),
    dueDate:                 addDays(30),
    status:                  'unpaid',
    amountPaid:              0,
    payments:                [],
    convertedFromQuotationId: q.id,
  }
}

export default function InvoicesPage() {
  const { state } = useApp()
  const { addInvoice, updateInvoice, deleteInvoice, updateQuotation } = useAppActions()
  const [payModal, setPayModal]     = useState<Invoice | null>(null)
  const [converting, setConverting] = useState<string | null>(null)

  const cur = state.companyInfo.currency || 'Rs'
  const fmt = (n: number) => `${cur} ${n.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`

  // Quotations not yet invoiced
  const uninvoiced = state.quotations.filter(q =>
    q.status === 'accepted' &&
    !state.invoices.find(i => i.convertedFromQuotationId === q.id)
  )

  const handleConvert = (q: Quotation) => {
    const inv = quotationToInvoice(q, state.invoices)
    addInvoice(inv)
    updateQuotation({ ...q, status: 'invoiced' })
    setConverting(null)
  }

  const handleAddPayment = (invoice: Invoice, amount: number, note: string) => {
    const payment: Payment = { id:uuid(), date:today(), amount, note }
    const payments  = [...invoice.payments, payment]
    const amountPaid = payments.reduce((s,p)=>s+p.amount, 0)
    const status: InvoiceStatus =
      amountPaid >= invoice.grandTotal ? 'paid' :
      amountPaid > 0                   ? 'partial' : 'unpaid'
    updateInvoice({ ...invoice, payments, amountPaid, status })
    setPayModal(null)
  }

  const handleDelete = (id: string) => {
    if (window.confirm('Delete this invoice?')) deleteInvoice(id)
  }

  const stats = useMemo(() => {
    const total   = state.invoices.reduce((s,i)=>s+i.grandTotal,0)
    const paid    = state.invoices.reduce((s,i)=>s+i.amountPaid,0)
    const outstanding = total - paid
    return { total, paid, outstanding }
  }, [state.invoices])

  return (
    <div>
      <div className="page-header">
        <div className="page-header-left">
          <h1>Invoices</h1>
          <p>Track payments and manage invoices</p>
        </div>
        {uninvoiced.length > 0 && (
          <button className="btn btn-primary" onClick={() => setConverting('pick')}>
            <Plus size={15}/> Convert Quotation
          </button>
        )}
      </div>

      {/* KPI row */}
      {state.invoices.length > 0 && (
        <div className="grid-3" style={{ marginBottom:20 }}>
          <div className="stat-card">
            <div className="stat-label">Total Invoiced</div>
            <div className="stat-value">{fmt(stats.total)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label" style={{color:'var(--success)'}}>Collected</div>
            <div className="stat-value" style={{color:'var(--success)'}}>{fmt(stats.paid)}</div>
          </div>
          <div className="stat-card">
            <div className="stat-label" style={{color:'var(--danger)'}}>Outstanding</div>
            <div className="stat-value" style={{color:stats.outstanding>0?'var(--danger)':'var(--text)'}}>{fmt(stats.outstanding)}</div>
          </div>
        </div>
      )}

      {/* Convert picker */}
      {converting === 'pick' && uninvoiced.length > 0 && (
        <div className="card card-p" style={{ marginBottom:16, border:'2px solid var(--accent)' }}>
          <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
            <div style={{ fontWeight:700 }}>Select quotation to convert</div>
            <button className="btn btn-icon btn-ghost" onClick={() => setConverting(null)}><X size={14}/></button>
          </div>
          <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
            {uninvoiced.map(q => (
              <div key={q.id} style={{ display:'flex', alignItems:'center', gap:12, padding:'10px 12px', background:'var(--bg)', borderRadius:'var(--radius)', border:'1px solid var(--border)' }}>
                <div style={{ flex:1 }}>
                  <span style={{ fontWeight:700, fontFamily:'var(--font-mono)', fontSize:13 }}>{q.number}</span>
                  <span style={{ marginLeft:10, color:'var(--text-muted)', fontSize:13 }}>{q.client.name}</span>
                </div>
                <span style={{ fontWeight:700 }}>{fmt(q.grandTotal)}</span>
                <button className="btn btn-primary btn-sm" onClick={() => handleConvert(q)}>
                  Convert → Invoice
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {state.invoices.length === 0 ? (
        <div className="empty-state">
          <div className="empty-state-icon"><Receipt size={22}/></div>
          <h3>No invoices yet</h3>
          <p>Convert an accepted quotation into an invoice to start tracking payments.</p>
          {uninvoiced.length > 0 && (
            <button className="btn btn-primary" style={{ marginTop:8 }} onClick={() => setConverting('pick')}>
              Convert a Quotation
            </button>
          )}
        </div>
      ) : (
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {[...state.invoices].reverse().map(inv => {
            const balance = inv.grandTotal - inv.amountPaid
            const StatusIcon = STATUS_ICON[inv.status]
            return (
              <div key={inv.id} className="card">
                <div style={{ display:'flex', alignItems:'center', gap:14, padding:'14px 18px' }}>
                  <StatusIcon size={20} style={{ color: inv.status==='paid'?'var(--success)':inv.status==='partial'?'var(--warning)':'var(--danger)', flexShrink:0 }}/>

                  <div style={{ flex:1, minWidth:0 }}>
                    <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                      <span style={{ fontWeight:700, fontFamily:'var(--font-mono)', fontSize:14 }}>{inv.invoiceNumber}</span>
                      <span className={`badge ${STATUS_CLASS[inv.status]}`}>{inv.status}</span>
                    </div>
                    <div style={{ fontSize:13, color:'var(--text-2)', marginTop:2 }}>{inv.client.name}{inv.client.company?` · ${inv.client.company}`:''}</div>
                    <div style={{ fontSize:12, color:'var(--text-muted)', marginTop:2 }}>
                      Issued {inv.invoiceDate}{inv.dueDate?` · Due ${inv.dueDate}`:''}
                      {inv.payments.length > 0 && ` · ${inv.payments.length} payment${inv.payments.length>1?'s':''}`}
                    </div>
                  </div>

                  <div style={{ textAlign:'right', flexShrink:0, marginRight:8 }}>
                    <div style={{ fontWeight:800, fontSize:16 }}>{fmt(inv.grandTotal)}</div>
                    {inv.amountPaid > 0 && (
                      <div style={{ fontSize:12, color:'var(--success)' }}>Paid: {fmt(inv.amountPaid)}</div>
                    )}
                    {balance > 0 && (
                      <div style={{ fontSize:12, color:'var(--danger)', fontWeight:600 }}>Due: {fmt(balance)}</div>
                    )}
                  </div>

                  <div style={{ display:'flex', gap:4, flexShrink:0 }}>
                    {inv.status !== 'paid' && (
                      <button className="btn btn-secondary btn-sm" onClick={() => setPayModal(inv)}>
                        <CreditCard size={13}/> Payment
                      </button>
                    )}
                    <button className="btn btn-icon btn-ghost" title="Download PDF"
                      onClick={() => generateInvoicePDF(inv, state.companyInfo)}>
                      <Download size={14}/>
                    </button>
                    <button className="btn btn-icon btn-danger" onClick={() => handleDelete(inv.id)}>
                      <Trash2 size={13}/>
                    </button>
                  </div>
                </div>

                {/* Payment history */}
                {inv.payments.length > 0 && (
                  <div style={{ borderTop:'1px solid var(--border)', padding:'10px 18px', background:'var(--bg)', display:'flex', flexWrap:'wrap', gap:8 }}>
                    {inv.payments.map(p => (
                      <div key={p.id} style={{ fontSize:12, background:'var(--success-bg)', color:'var(--success)', padding:'3px 10px', borderRadius:20, fontWeight:600 }}>
                        {fmt(p.amount)} on {p.date}{p.note?` — ${p.note}`:''}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      {/* Payment modal */}
      {payModal && (
        <PaymentModal
          invoice={payModal}
          currency={cur}
          onSave={(amount, note) => handleAddPayment(payModal, amount, note)}
          onClose={() => setPayModal(null)}
        />
      )}
    </div>
  )
}

// ── Payment Modal ──────────────────────────────────────────────────────────
function PaymentModal({ invoice, currency, onSave, onClose }: {
  invoice: Invoice
  currency: string
  onSave: (amount: number, note: string) => void
  onClose: () => void
}) {
  const balance = invoice.grandTotal - invoice.amountPaid
  const [amount, setAmount] = useState<number|''>(balance)
  const [note,   setNote  ] = useState('')
  const [err,    setErr   ] = useState('')
  const fmt = (n: number) => `${currency} ${n.toLocaleString('en-MU',{minimumFractionDigits:2})}`

  const save = () => {
    if (!amount || Number(amount) <= 0) { setErr('Enter a valid amount'); return }
    if (Number(amount) > balance + 0.01) { setErr(`Amount exceeds balance of ${fmt(balance)}`); return }
    onSave(Number(amount), note)
  }

  return (
    <div className="overlay" onClick={e => e.target===e.currentTarget && onClose()}>
      <div className="modal" style={{ maxWidth:420 }}>
        <div className="modal-header">
          <h2>Record Payment</h2>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16}/></button>
        </div>
        <div className="modal-body" style={{ display:'flex', flexDirection:'column', gap:14 }}>
          <div style={{ display:'flex', justifyContent:'space-between', padding:'10px 12px', background:'var(--bg)', borderRadius:'var(--radius)', fontSize:13 }}>
            <span style={{ color:'var(--text-muted)' }}>Invoice total</span>
            <span style={{ fontWeight:700 }}>{fmt(invoice.grandTotal)}</span>
          </div>
          {invoice.amountPaid > 0 && (
            <div style={{ display:'flex', justifyContent:'space-between', padding:'10px 12px', background:'var(--success-bg)', borderRadius:'var(--radius)', fontSize:13 }}>
              <span style={{ color:'var(--success)' }}>Already paid</span>
              <span style={{ fontWeight:700, color:'var(--success)' }}>{fmt(invoice.amountPaid)}</span>
            </div>
          )}
          <div style={{ display:'flex', justifyContent:'space-between', padding:'10px 12px', background:'var(--danger-bg)', borderRadius:'var(--radius)', fontSize:13 }}>
            <span style={{ color:'var(--danger)' }}>Balance due</span>
            <span style={{ fontWeight:700, color:'var(--danger)' }}>{fmt(balance)}</span>
          </div>

          <div className="form-group">
            <label className="form-label">Payment Amount ({currency})</label>
            <input type="number" min={0.01} step={0.01} value={amount} onChange={e => setAmount(e.target.value===''?'':Number(e.target.value))} placeholder="0.00"/>
            <div style={{ display:'flex', gap:6, marginTop:6 }}>
              {[25,50,75,100].map(pct => (
                <button key={pct} className="btn btn-ghost btn-sm" onClick={() => setAmount(Math.round(balance*(pct/100)*100)/100)}>
                  {pct}%
                </button>
              ))}
            </div>
            {err && <div className="field-error">{err}</div>}
          </div>

          <div className="form-group">
            <label className="form-label">Note <span style={{ fontWeight:400, color:'var(--text-muted)' }}>(optional)</span></label>
            <input type="text" value={note} onChange={e => setNote(e.target.value)} placeholder="e.g. Cash, Bank transfer, Cheque"/>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" onClick={save}>
            <CreditCard size={14}/> Record Payment
          </button>
        </div>
      </div>
    </div>
  )
}
