const money = (n) => Number(n || 0).toFixed(2)
const dt = (d) => (d ? new Date(d).toLocaleString() : '-')
const nm = (p) => `${p?.name || ''} ${p?.strength || ''}`.trim()

// GRN (Purchase)
export function grnDoc(p, locationName) {
  return {
    title: 'GOODS RECEIVED NOTE (GRN)',
    number: p.grn_no,
    location: locationName,
    meta: [
      ['Supplier', p.supplier?.name || 'Opening stock'],
      ['Invoice no', p.invoice_no || '-'],
      ['Payment', p.payment_type === 'credit' ? `Credit · ${p.credit_period_days} days` : 'Cash'],
    ],
    meta2: [['Date', p.purchase_date], ...(p.due_date ? [['Due date', p.due_date]] : [])],
    columns: [
      { label: '#' }, { label: 'Item' }, { label: 'Batch' }, { label: 'Expiry' },
      { label: 'Qty', align: 'right' }, { label: 'Cost', align: 'right' },
      { label: 'Selling', align: 'right' }, { label: 'Amount', align: 'right' },
    ],
    rows: p.items.map((i, idx) => ({
      cells: [idx + 1, nm(i.product), i.batch_no, i.expiry_date, i.qty,
        money(i.cost_price), money(i.selling_price), money(i.line_total)],
      narrow: {
        title: nm(i.product),
        detail: `${i.batch_no} · exp ${i.expiry_date} · ${i.qty} x ${money(i.cost_price)}`,
        amount: money(i.line_total),
      },
    })),
    totals: [
      ['Total', `Rs. ${money(p.total)}`, true],
      ['Paid', `Rs. ${money(p.paid_amount)}`],
    ],
    notes: p.notes,
    signatures: ['Prepared by', 'Checked by', 'Authorised by'],
  }
}

// TGN (Warehouse → Showroom) සහ Item Transfer (Showroom ↔ Showroom)
export function transferDoc(t) {
  const isTgn = t.kind === 'tgn'
  const qty = t.items.reduce((a, i) => a + Number(i.qty), 0)
  const done = ['rejected', 'cancelled'].includes(t.status)

  return {
    title: isTgn ? 'TRANSFER GOODS NOTE (TGN)' : 'ITEM TRANSFER NOTE',
    number: t.tgn_no,
    location: t.from_branch?.name,
    status: done ? t.status.toUpperCase() : null,
    meta: [
      ['From', t.from_branch?.name || '-'],
      ['To', t.to_branch?.name || '-'],
      ['Status', t.status],
    ],
    meta2: [['Date', dt(t.created_at)]],
    columns: [
      { label: '#' }, { label: 'Item' }, { label: 'Batch' }, { label: 'Expiry' },
      { label: 'Qty', align: 'right' }, { label: 'Selling', align: 'right' },
    ],
    rows: t.items.map((i, idx) => ({
      cells: [idx + 1, nm(i.product), i.batch_no, i.expiry_date, i.qty, money(i.selling_price)],
      narrow: {
        title: nm(i.product),
        detail: `${i.batch_no} · exp ${i.expiry_date} · @ ${money(i.selling_price)}`,
        amount: `x ${i.qty}`,
      },
    })),
    totals: [['Total qty', String(qty), true]],
    notes: t.notes,
    signatures: isTgn
      ? ['Issued by (Warehouse)', 'Received by (Showroom)']
      : ['Issued by (Sender)', 'Received by (Receiver)'],
  }
}

// Sale return note
export function returnDoc(r) {
  return {
    title: 'SALE RETURN NOTE',
    number: r.return_no,
    location: r.branch?.name,
    meta: [
      ['Invoice', r.sale?.invoice_no || '-'],
      ['Reason', r.reason],
      ['Refund via', r.refund_method],
      ['Stock', r.restock ? 'Added back' : 'Not restocked'],
    ],
    meta2: [['Date', dt(r.created_at)], ['By', r.cashier?.name || '-']],
    columns: [
      { label: '#' }, { label: 'Item' },
      { label: 'Qty', align: 'right' }, { label: 'Refund', align: 'right' },
    ],
    rows: r.items.map((i, idx) => ({
      cells: [idx + 1, `${i.product_name} ${i.strength || ''}`.trim(), i.qty, money(i.refund_amount)],
      narrow: {
        title: `${i.product_name} ${i.strength || ''}`.trim(),
        detail: `${i.qty} returned`,
        amount: money(i.refund_amount),
      },
    })),
    totals: [['Total refund', `Rs. ${money(r.refund_total)}`, true]],
    notes: null,
    signatures: ['Cashier', 'Customer'],
  }
}