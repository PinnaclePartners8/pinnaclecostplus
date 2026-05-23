import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { Quotation, Invoice, CompanyInfo } from '../types'

// ── Colour helpers ──────────────────────────────────────────────────────────
function hexToRgb(hex: string): [number, number, number] {
  const r = parseInt(hex.slice(1,3),16)
  const g = parseInt(hex.slice(3,5),16)
  const b = parseInt(hex.slice(5,7),16)
  return [r, g, b]
}

// ── Header block ────────────────────────────────────────────────────────────
function drawHeader(
  doc: jsPDF,
  company: CompanyInfo,
  docType: 'QUOTATION' | 'INVOICE',
  docNumber: string,
  docDate: string,
  validOrDue?: string,
  validOrDueLabel?: string,
) {
  const accentColor = company.templateColor || '#F97316'
  const [ar,ag,ab]  = hexToRgb(accentColor)
  const pageW       = doc.internal.pageSize.getWidth()

  // Accent header bar
  doc.setFillColor(ar, ag, ab)
  doc.rect(0, 0, pageW, 28, 'F')

  // Logo (if available)
  let logoEndX = 14
  if (company.logo) {
    try {
      const size = Math.round(((company.logoSize || 50) / 100) * 22)
      doc.addImage(company.logo, 'PNG', 8, 3, size, size)
      logoEndX = 8 + size + 6
    } catch { /* ignore logo errors */ }
  }

  // Company name in header
  doc.setTextColor(255, 255, 255)
  doc.setFontSize(13)
  doc.setFont('helvetica', 'bold')
  doc.text(company.name || 'PinnacleCostPlus', logoEndX, 12)
  if (company.tagline) {
    doc.setFontSize(7)
    doc.setFont('helvetica', 'normal')
    doc.text(company.tagline, logoEndX, 18)
  }

  // Doc type + number (right side of header)
  doc.setFontSize(18)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(255, 255, 255)
  const typeW = doc.getTextWidth(docType)
  doc.text(docType, pageW - 14 - typeW, 13)
  doc.setFontSize(9)
  doc.setFont('helvetica', 'normal')
  const numW = doc.getTextWidth(docNumber)
  doc.text(docNumber, pageW - 14 - numW, 21)

  // ── From / To block ──────────────────────────────────────────────────────
  const col1 = 14, col2 = pageW / 2 + 6, col3 = pageW - 80
  let y = 36

  // FROM
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(ar, ag, ab)
  doc.text('FROM', col1, y)
  doc.setTextColor(60, 60, 60)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  y += 4
  if (company.name)    { doc.text(company.name, col1, y); y += 4 }
  if (company.address) {
    const lines = doc.splitTextToSize(company.address, 80)
    doc.text(lines, col1, y); y += lines.length * 4
  }
  if (company.email)   { doc.text(company.email, col1, y); y += 4 }
  if (company.phone)   { doc.text(company.phone, col1, y); y += 4 }
  if (company.brn)     { doc.text(`BRN: ${company.brn}`, col1, y); y += 4 }

  // TO (client)
  return { col2, col3, baseY: 36 }
}

// ── Shared document builder ────────────────────────────────────────────────
function buildDocument(
  doc: jsPDF,
  company: CompanyInfo,
  docType: 'QUOTATION' | 'INVOICE',
  docNumber: string,
  docDate: string,
  client: Quotation['client'],
  items: Quotation['items'],
  fixedServices: Quotation['fixedServices'],
  grandTotal: number,
  depositPct: number,
  termsAndConditions: string,
  extraMeta: { label: string; value: string }[],
) {
  const cur    = company.currency || 'Rs'
  const pageW  = doc.internal.pageSize.getWidth()
  const accentColor = company.templateColor || '#F97316'
  const [ar,ag,ab]  = hexToRgb(accentColor)

  const { col2, col3, baseY } = drawHeader(doc, company, docType, docNumber, docDate)

  // Client block (TO)
  let ty = baseY
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(ar, ag, ab)
  doc.text('TO', col2, ty)
  doc.setTextColor(60,60,60)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(8.5)
  ty += 4
  doc.text(client.name, col2, ty); ty += 4
  if (client.company) { doc.text(client.company, col2, ty); ty += 4 }
  if (client.phone)   { doc.text(client.phone,   col2, ty); ty += 4 }
  if (client.email)   { doc.text(client.email,   col2, ty); ty += 4 }
  if (client.address) {
    const lines = doc.splitTextToSize(client.address, 70)
    doc.text(lines, col2, ty); ty += lines.length * 4
  }

  // Meta block (Date, Valid Until / Due Date)
  let my = baseY
  doc.setFontSize(7)
  doc.setFont('helvetica', 'bold')
  doc.setTextColor(ar, ag, ab)
  doc.text('DATE', col3, my); my += 4
  doc.setFont('helvetica', 'normal')
  doc.setTextColor(60,60,60)
  doc.setFontSize(8.5)
  doc.text(docDate, col3, my); my += 7
  extraMeta.forEach(({ label, value }) => {
    doc.setFontSize(7)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(ar, ag, ab)
    doc.text(label.toUpperCase(), col3, my); my += 4
    doc.setFont('helvetica', 'normal')
    doc.setTextColor(60,60,60)
    doc.setFontSize(8.5)
    doc.text(value, col3, my); my += 7
  })

  // ── Items table ────────────────────────────────────────────────────────
  const tableStartY = Math.max(ty, my) + 8

  const tableBody = items.map((item, i) => {
    const unitPrice = item.unitPriceAfterDiscount
    const lineTotal = item.lineGrandTotal
    const discountLine = item.discount.enabled && item.discount.value > 0
      ? (item.discount.type === 'percentage' ? `Discount: ${item.discount.value}%` : `Discount: ${cur} ${item.discount.value}`)
      : ''
    return [
      String(i + 1),
      `${item.serviceDescription}${discountLine ? `\n${discountLine}` : ''}`,
      `${item.widthCm} × ${item.heightCm} cm`,
      String(item.quantity),
      `${cur} ${unitPrice.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`,
      `${cur} ${lineTotal.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`,
    ]
  })

  fixedServices.forEach(fs => {
    tableBody.push([
      '',
      fs.serviceName,
      '',
      '',
      '',
      `${cur} ${fs.computedAmount.toLocaleString('en-MU',{minimumFractionDigits:2,maximumFractionDigits:2})}`,
    ])
  })

  autoTable(doc, {
    startY: tableStartY,
    head: [['#', 'Description', 'Dimensions', 'Qty', 'Unit Price', 'Total']],
    body: tableBody,
    theme: 'grid',
    headStyles: {
      fillColor: [ar, ag, ab],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 8,
    },
    bodyStyles: { fontSize: 8, textColor: [40,40,40] },
    columnStyles: {
      0: { cellWidth: 8,  halign: 'center' },
      2: { cellWidth: 28, halign: 'center' },
      3: { cellWidth: 12, halign: 'center' },
      4: { cellWidth: 32, halign: 'right' },
      5: { cellWidth: 32, halign: 'right' },
    },
    alternateRowStyles: { fillColor: [252, 252, 252] },
    margin: { left: 14, right: 14 },
  })

  // ── Totals block ─────────────────────────────────────────────────────────
  const finalY = (doc as any).lastAutoTable.finalY + 4
  const totalsX = pageW - 80

  const deposit     = grandTotal * (depositPct / 100)
  const balance     = grandTotal - deposit
  const totalLines  = [
    { label: 'TOTAL', value: `${cur} ${grandTotal.toLocaleString('en-MU',{minimumFractionDigits:2})}`, bold: true },
    ...(depositPct > 0 ? [
      { label: `Deposit (${depositPct}%)`, value: `${cur} ${deposit.toLocaleString('en-MU',{minimumFractionDigits:2})}`, bold: false },
      { label: 'Balance Due',              value: `${cur} ${balance.toLocaleString('en-MU',{minimumFractionDigits:2})}`, bold: false },
    ] : []),
  ]

  let ty2 = finalY
  totalLines.forEach(({ label, value, bold }) => {
    doc.setFontSize(bold ? 10 : 8.5)
    doc.setFont('helvetica', bold ? 'bold' : 'normal')
    doc.setTextColor(bold ? ar : 80, bold ? ag : 80, bold ? ab : 80)
    doc.text(label, totalsX, ty2)
    const vw = doc.getTextWidth(value)
    doc.text(value, pageW - 14 - vw, ty2)
    ty2 += bold ? 7 : 5
  })

  // ── Terms ─────────────────────────────────────────────────────────────────
  if (termsAndConditions) {
    let termsY = ty2 + 10
    if (termsY > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage()
      termsY = 20
    }
    doc.setFontSize(8)
    doc.setFont('helvetica', 'bold')
    doc.setTextColor(ar, ag, ab)
    doc.text('TERMS & CONDITIONS', 14, termsY)
    termsY += 5
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(7.5)
    doc.setTextColor(80, 80, 80)
    const termLines = doc.splitTextToSize(termsAndConditions, pageW - 28)
    doc.text(termLines, 14, termsY)
  }
}

// ── Public: Generate Quotation PDF ──────────────────────────────────────────
export function generateQuotationPDF(quotation: Quotation, company: CompanyInfo) {
  const doc = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' })
  buildDocument(
    doc, company, 'QUOTATION',
    quotation.number, quotation.date,
    quotation.client,
    quotation.items,
    quotation.fixedServices,
    quotation.grandTotal,
    quotation.depositPercentage,
    quotation.termsAndConditions,
    [
      ...(quotation.validUntil ? [{ label: 'Valid Until', value: quotation.validUntil }] : []),
      { label: 'Fab. Days', value: String(quotation.totalFabricationDays) },
    ]
  )
  doc.save(`${quotation.number}.pdf`)
}

// ── Public: Generate Invoice PDF ────────────────────────────────────────────
export function generateInvoicePDF(invoice: Invoice, company: CompanyInfo) {
  const doc = new jsPDF({ orientation:'portrait', unit:'mm', format:'a4' })
  buildDocument(
    doc, company, 'INVOICE',
    invoice.invoiceNumber, invoice.invoiceDate,
    invoice.client,
    invoice.items,
    invoice.fixedServices,
    invoice.grandTotal,
    invoice.depositPercentage,
    invoice.termsAndConditions,
    [
      ...(invoice.dueDate ? [{ label: 'Due Date', value: invoice.dueDate }] : []),
      { label: 'Amount Paid', value: `${company.currency||'Rs'} ${invoice.amountPaid.toLocaleString('en-MU',{minimumFractionDigits:2})}` },
      { label: 'Balance',     value: `${company.currency||'Rs'} ${(invoice.grandTotal - invoice.amountPaid).toLocaleString('en-MU',{minimumFractionDigits:2})}` },
    ]
  )
  doc.save(`${invoice.invoiceNumber}.pdf`)
}
