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
// Stock adjustment note
export function adjustmentDoc(a) {
  const REASON = {
    count: 'Stock take correction', damaged: 'Damaged', expired: 'Expired write-off',
    lost: 'Lost / Theft', found: 'Found / Surplus', sample: 'Free sample / Internal use', other: 'Other',
  }
  const sign = (n) => (n > 0 ? `+${n}` : String(n))

  return {
    title: 'STOCK ADJUSTMENT NOTE',
    number: a.adj_no,
    location: a.branch?.name,
    meta: [
      ['Reason', REASON[a.reason] || a.reason],
      ['Mode', a.mode === 'count' ? 'Stock take count' : 'Change (+/-)'],
      ['Notes', a.notes || '-'],
    ],
    meta2: [['Date', dt(a.created_at)], ['By', a.user?.name || '-']],
    columns: [
      { label: '#' }, { label: 'Item' }, { label: 'Batch' },
      { label: 'Before', align: 'right' }, { label: 'After', align: 'right' }, { label: 'Diff', align: 'right' },
    ],
    rows: a.items.map((i, idx) => ({
      cells: [
        idx + 1,
        `${i.product_name} ${i.strength || ''}`.trim(),
        i.batch_no,
        i.qty_before,
        i.qty_after,
        sign(i.qty_diff),
      ],
      narrow: {
        title: `${i.product_name} ${i.strength || ''}`.trim(),
        detail: `Batch ${i.batch_no} · ${i.qty_before} → ${i.qty_after}`,
        amount: sign(i.qty_diff),
      },
    })),
    totals: [['Value impact (cost)', `Rs. ${money(a.value_impact)}`, true]],
    notes: null,
    signatures: ['Prepared by', 'Approved by'],
  }
}
// Customer payment receipt
export function paymentDoc(p) {
  return {
    title: 'PAYMENT RECEIPT',
    number: p.receipt_no,
    location: p.branch?.name,
    meta: [
      ['Customer', `${p.customer?.name || '-'} (${p.customer?.code || ''})`],
      ['Phone', p.customer?.phone || '-'],
      ['Method', p.method],
      ['Reference', p.reference || '-'],
    ],
    meta2: [['Date', dt(p.created_at)], ['Received by', p.user?.name || '-']],
    columns: [{ label: 'Description' }, { label: 'Amount', align: 'right' }],
    rows: [{
      cells: ['Payment received on account', money(p.amount)],
      narrow: { title: 'Payment received on account', detail: p.method, amount: money(p.amount) },
    }],
    totals: [
      ['Paid', `Rs. ${money(p.amount)}`, true],
      ['Balance due', `Rs. ${money(p.balance_after)}`],
    ],
    notes: p.notes || null,
    signatures: ['Received by', 'Customer'],
  }
}
// ---- Distribution ----
export function distInvoiceDoc(o) {
  return {
    title: 'DISTRIBUTION INVOICE',
    number: o.invoice_no || o.order_no,
    location: o.branch?.name,
    meta: [
      ['Customer', `${o.customer?.name || '-'} (${o.customer?.code || ''})`],
      ['Phone', o.customer?.phone || '-'],
      ['Address', o.customer?.address || '-'],
      ['Order', o.order_no],
    ],
    meta2: [
      ['Date', dt(o.dispatched_at || o.created_at)],
      ['Payment', o.payment_type === 'credit' ? 'Credit' : 'Cash on delivery'],
      ['Route', o.route?.name || '-'],
      ['Vehicle', o.vehicle?.reg_no || '-'],
    ],
    columns: [
      { label: '#' }, { label: 'Item' }, { label: 'Qty', align: 'right' },
      { label: 'Price', align: 'right' }, { label: 'Disc %', align: 'right' }, { label: 'Amount', align: 'right' },
    ],
    rows: o.items.map((i, idx) => ({
      cells: [
        idx + 1, `${i.product_name} ${i.strength || ''}`.trim(), i.qty,
        money(i.unit_price), Number(i.disc_percent) || 0, money(i.line_total),
      ],
      narrow: {
        title: `${i.product_name} ${i.strength || ''}`.trim(),
        detail: `${i.qty} × ${money(i.unit_price)}${Number(i.disc_percent) ? ` (-${Number(i.disc_percent)}%)` : ''}`,
        amount: money(i.line_total),
      },
    })),
    totals: [
      ['Subtotal', money(o.subtotal)],
      ['Discount', money(o.discount_total)],
      ['Total', `Rs. ${money(o.total)}`, true],
    ],
    notes: o.notes || null,
    signatures: ['Issued by', 'Received by (name / signature)'],
  }
}

export function deliveryNoteDoc(o) {
  const rows = o.dispatch_items || []
  return {
    title: 'DELIVERY NOTE',
    number: o.invoice_no || o.order_no,
    location: o.branch?.name,
    meta: [
      ['Customer', `${o.customer?.name || '-'} (${o.customer?.code || ''})`],
      ['Phone', o.customer?.phone || '-'],
      ['Address', o.customer?.address || '-'],
    ],
    meta2: [
      ['Date', dt(o.dispatched_at || o.created_at)],
      ['Route', o.route?.name || '-'],
      ['Vehicle', o.vehicle?.reg_no || '-'],
      ['Driver', o.driver_name || o.vehicle?.driver_name || '-'],
    ],
    columns: [
      { label: '#' }, { label: 'Item' }, { label: 'Batch' }, { label: 'Expiry' }, { label: 'Qty', align: 'right' },
    ],
    rows: rows.map((i, idx) => ({
      cells: [idx + 1, `${i.product_name} ${i.strength || ''}`.trim(), i.batch_no, i.expiry_date, i.qty],
      narrow: {
        title: `${i.product_name} ${i.strength || ''}`.trim(),
        detail: `Batch ${i.batch_no} · Exp ${i.expiry_date}`,
        amount: String(i.qty),
      },
    })),
    totals: [['Total qty', String(rows.reduce((a, i) => a + Number(i.qty), 0)), true]],
    notes: o.payment_type === 'cash' ? `Collect Rs. ${money(o.total)} on delivery.` : null,
    signatures: ['Driver', 'Received by (name / signature)'],
  }
}
export function deliverySheetDoc(rows, label) {
  const total = rows.reduce((a, r) => a + Number(r.total), 0)
  return {
    title: 'DELIVERY SHEET',
    number: label || '',
    location: '',
    meta: [['Orders', String(rows.length)]],
    meta2: [['Printed', dt(new Date().toISOString())]],
    columns: [
      { label: '#' }, { label: 'Invoice' }, { label: 'Customer' }, { label: 'Address / Phone' },
      { label: 'Amount', align: 'right' }, { label: 'Receiver sign' },
    ],
    rows: rows.map((r, idx) => ({
      cells: [
        idx + 1, r.invoice_no || r.order_no, r.customer?.name || '-',
        `${r.customer?.address || ''} ${r.customer?.phone || ''}`.trim() || '-',
        money(r.total), '',
      ],
      narrow: {
        title: `${r.invoice_no || r.order_no} · ${r.customer?.name || '-'}`,
        detail: `${r.customer?.address || ''} ${r.customer?.phone || ''}`.trim(),
        amount: money(r.total),
      },
    })),
    totals: [['Total', `Rs. ${money(total)}`, true]],
    notes: null,
    signatures: ['Dispatched by', 'Driver'],
  }
}
// ---- Accounts ----
export function supplierPaymentDoc(p) {
  return {
    title: 'SUPPLIER PAYMENT VOUCHER',
    number: p.payment_no,
    location: p.branch?.name,
    meta: [
      ['Supplier', p.supplier?.name || '-'],
      ['Method', p.method],
      ['Reference', p.reference || '-'],
      ['Paid from', p.account?.name || '-'],
    ],
    meta2: [['Date', p.paid_date], ['Prepared by', p.user?.name || '-']],
    columns: [{ label: '#' }, { label: 'GRN' }, { label: 'Supplier invoice' }, { label: 'Paid', align: 'right' }],
    rows: (p.items || []).map((i, idx) => ({
      cells: [idx + 1, i.grn_no, i.invoice_no || '-', money(i.amount)],
      narrow: { title: i.grn_no, detail: i.invoice_no || '', amount: money(i.amount) },
    })),
    totals: [
      ['Total paid', `Rs. ${money(p.amount)}`, true],
      ['Balance owed to supplier', `Rs. ${money(p.outstanding_after)}`],
    ],
    notes: p.notes || null,
    signatures: ['Prepared by', 'Received by'],
  }
}

export function dayEndDoc(d) {
  const line = (label, v, sign = '') => ({
    cells: [label, `${sign}${money(v)}`],
    narrow: { title: label, detail: '', amount: `${sign}${money(v)}` },
  })
  return {
    title: 'DAY END / CASH UP',
    number: d.close_no,
    location: d.branch?.name,
    meta: [
      ['Period from', dt(d.period_from)],
      ['Period to', dt(d.period_to)],
      ['Cash account', d.cash_account?.name || '-'],
      ['Bank account', d.bank_account?.name || '-'],
    ],
    meta2: [['Date', d.business_date], ['Closed by', d.closer?.name || '-']],
    columns: [{ label: 'Description' }, { label: 'Amount', align: 'right' }],
    rows: [
      line('Cash sales', d.cash_sales, '+ '),
      line('Customer payments (cash)', d.customer_cash, '+ '),
      line('Voided sales (cash)', d.void_cash, '− '),
      line('Refunds (cash)', d.cash_refunds, '− '),
      line('Card sales', d.card_sales),
      line('Bank sales', d.bank_sales),
      line('Other sales', d.other_sales),
      line('Credit sales (not cash)', d.credit_sales),
      line('Customer payments (card / bank)', d.customer_other),
      line('Card / bank net (posted to bank account)', d.bank_net),
    ],
    totals: [
      ['Cash balance before', money(d.cash_balance_before)],
      ['Net cash this period', money(d.expected_cash)],
      ['Counted cash', money(d.counted_cash)],
      ['Variance (over + / short −)', money(d.variance), true],
    ],
    notes: d.notes || null,
    signatures: ['Cashier', 'Manager'],
  }
}

// ---- HR ----
export function payslipDoc(l, run) {
  const row = (label, earn, ded) => ({
    cells: [label, earn == null ? '' : money(earn), ded == null ? '' : money(ded)],
    narrow: { title: label, detail: earn != null ? 'Earning' : 'Deduction', amount: money(earn ?? ded) },
  })
  const n = (v) => Number(v) || 0
  const rows = [row('Basic salary', l.basic, null)]
  if (n(l.allowance)) rows.push(row('Fixed allowance', l.allowance, null))
  if (n(l.ot_amount)) rows.push(row(`Overtime (${n(l.ot_hours)} h)`, l.ot_amount, null))
  if (n(l.extra_allowance)) rows.push(row('Other additions', l.extra_allowance, null))
  if (n(l.no_pay_deduction)) rows.push(row(`No-pay (${n(l.no_pay_days)} days)`, null, l.no_pay_deduction))
  if (n(l.epf_employee)) rows.push(row('EPF (employee 8%)', null, l.epf_employee))
  if (n(l.advance_deduction)) rows.push(row('Salary advance recovery', null, l.advance_deduction))
  if (n(l.other_deductions)) rows.push(row('Other deductions', null, l.other_deductions))

  const earnings = n(l.basic) + n(l.allowance) + n(l.ot_amount) + n(l.extra_allowance)
  const deductions = n(l.no_pay_deduction) + n(l.epf_employee) + n(l.advance_deduction) + n(l.other_deductions)

  return {
    title: 'PAY SLIP',
    number: `${run.month} · ${l.emp_code}`,
    location: run.branch?.name,
    meta: [
      ['Employee', l.emp_name], ['Designation', l.designation || '-'],
      ['EPF no', l.epf_no || '-'], ['Payroll', run.run_no],
    ],
    meta2: [['Month', run.month], ['Status', run.status]],
    columns: [{ label: 'Description' }, { label: 'Earnings', align: 'right' }, { label: 'Deductions', align: 'right' }],
    rows,
    totals: [
      ['Total earnings', money(earnings)],
      ['Total deductions', money(deductions)],
      ['NET PAY', `Rs. ${money(l.net)}`, true],
    ],
    notes: l.epf_applicable
      ? `Employer contributions (not deducted): EPF 12% Rs. ${money(l.epf_employer)} · ETF 3% Rs. ${money(l.etf)}`
      : null,
    signatures: ['Prepared by', 'Employee'],
  }
}

export function payrollSheetDoc(run) {
  return {
    title: 'PAYROLL SHEET',
    number: `${run.month} · ${run.run_no}`,
    location: run.branch?.name,
    meta: [['Employees', String(run.lines.length)], ['Status', run.status]],
    meta2: [['Month', run.month]],
    columns: [
      { label: '#' }, { label: 'Employee' }, { label: 'Gross', align: 'right' }, { label: 'EPF 8%', align: 'right' },
      { label: 'Advance', align: 'right' }, { label: 'Other', align: 'right' }, { label: 'Net', align: 'right' }, { label: 'Signature' },
    ],
    rows: run.lines.map((l, i) => ({
      cells: [i + 1, `${l.emp_name} (${l.emp_code})`, money(l.gross), money(l.epf_employee),
        money(l.advance_deduction), money(l.other_deductions), money(l.net), ''],
      narrow: { title: `${l.emp_name} (${l.emp_code})`, detail: `Gross ${money(l.gross)}`, amount: money(l.net) },
    })),
    totals: [
      ['Total gross', money(run.gross_total)],
      ['Total EPF 8%', money(run.epf_employee_total)],
      ['Total net pay', `Rs. ${money(run.net_total)}`, true],
      ['Employer EPF 12% + ETF 3%', money(Number(run.epf_employer_total) + Number(run.etf_total))],
    ],
    notes: null,
    signatures: ['Prepared by', 'Approved by'],
  }
}