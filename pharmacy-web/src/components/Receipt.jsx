import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, X, Ban } from 'lucide-react'
import { loadSettings, saveSettings, resolveProfile, isWide, printCss } from '../config/printProfiles'
import PrintSettings from './PrintSettings'

const money = (n) => Number(n || 0).toFixed(2)
const METHOD = { cash: 'Cash', card: 'Card', bank: 'Bank transfer', other: 'Other' }

function Row({ l, r, bold }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, fontWeight: bold ? 700 : 400 }}>
      <span>{l}</span><span>{r}</span>
    </div>
  )
}
const Line = () => <div style={{ borderTop: '1px dashed #000', margin: '5px 0' }} />

// ඉඩ පටු (POS roll) layout
function NarrowBody({ sale, fs }) {
  const itemDisc = Number(sale.item_discount_total)
  const billDisc = Number(sale.bill_discount_amount)
  return (
    <div style={{ fontFamily: 'monospace', fontSize: fs, color: '#000', lineHeight: 1.35 }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: fs + 4, fontWeight: 700 }}>DK Pharmacy</div>
        <div>{sale.branch?.name}</div>
        {sale.branch?.address && <div>{sale.branch.address}</div>}
        {sale.branch?.phone && <div>Tel: {sale.branch.phone}</div>}
      </div>
      <Line />
      {sale.status === 'voided' && <div style={{ textAlign: 'center', fontWeight: 700 }}>*** VOIDED ***</div>}
      <Row l="Invoice" r={sale.invoice_no} />
      <Row l="Date" r={new Date(sale.created_at).toLocaleString()} />
      <Row l="Cashier" r={sale.cashier?.name || '-'} />
      <Line />
      {sale.items.map((i) => (
        <div key={i.id} style={{ marginBottom: 4 }}>
          <div>{i.product_name} {i.strength}</div>
          <Row l={`  ${i.qty} x ${money(i.unit_price)}`} r={money(Number(i.qty) * Number(i.unit_price))} />
          {Number(i.discount_amount) > 0 && <Row l="  Discount" r={`-${money(i.discount_amount)}`} />}
        </div>
      ))}
      <Line />
      <Row l="Subtotal" r={money(sale.subtotal)} />
      {itemDisc > 0 && <Row l="Item discounts" r={`-${money(itemDisc)}`} />}
      {billDisc > 0 && <Row l={`Bill discount (${Number(sale.bill_discount_percent)}%)`} r={`-${money(billDisc)}`} />}
      <Row l="TOTAL" r={`Rs. ${money(sale.total)}`} bold />
      <Line />
      <Row l="Payment" r={METHOD[sale.payment_method] || sale.payment_method} />
      {sale.payment_ref && <Row l="Ref" r={sale.payment_ref} />}
      <Row l="Received" r={money(sale.received_amount)} />
      <Row l="Change" r={money(sale.change_amount)} />
      <Line />
      <div style={{ textAlign: 'center' }}>Thank you! Get well soon.</div>
    </div>
  )
}

// පළල (LQ-310 14×14, A5, A4) table layout
function WideBody({ sale, fs }) {
  const itemDisc = Number(sale.item_discount_total)
  const billDisc = Number(sale.bill_discount_amount)
  const th = { textAlign: 'left', borderBottom: '1px solid #000', padding: '1mm', fontWeight: 700 }
  const td = { padding: '0.8mm 1mm', verticalAlign: 'top' }
  const r = { textAlign: 'right' }

  return (
    <div style={{ fontFamily: 'monospace', fontSize: fs, color: '#000', lineHeight: 1.3 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: fs + 5, fontWeight: 700 }}>DK Pharmacy</div>
          <div>{sale.branch?.name}</div>
          {sale.branch?.address && <div>{sale.branch.address}</div>}
          {sale.branch?.phone && <div>Tel: {sale.branch.phone}</div>}
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontWeight: 700 }}>INVOICE {sale.invoice_no}</div>
          <div>{new Date(sale.created_at).toLocaleString()}</div>
          <div>Cashier: {sale.cashier?.name || '-'}</div>
          {sale.status === 'voided' && <div style={{ fontWeight: 700 }}>*** VOIDED ***</div>}
        </div>
      </div>

      <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '3mm' }}>
        <thead style={{ display: 'table-header-group' }}>
          <tr>
            <th style={th}>#</th><th style={th}>Item</th><th style={th}>Batch</th>
            <th style={{ ...th, ...r }}>Qty</th><th style={{ ...th, ...r }}>Price</th>
            <th style={{ ...th, ...r }}>Disc</th><th style={{ ...th, ...r }}>Amount</th>
          </tr>
        </thead>
        <tbody>
          {sale.items.map((i, idx) => (
            <tr key={i.id} style={{ breakInside: 'avoid' }}>
              <td style={td}>{idx + 1}</td>
              <td style={td}>{i.product_name} {i.strength}</td>
              <td style={td}>{i.batch_no}</td>
              <td style={{ ...td, ...r }}>{i.qty}</td>
              <td style={{ ...td, ...r }}>{money(i.unit_price)}</td>
              <td style={{ ...td, ...r }}>{Number(i.discount_amount) > 0 ? money(i.discount_amount) : ''}</td>
              <td style={{ ...td, ...r }}>{money(i.line_total)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div style={{ breakInside: 'avoid', display: 'flex', justifyContent: 'space-between', marginTop: '3mm', borderTop: '1px solid #000', paddingTop: '2mm' }}>
        <div>
          <div>Payment: <b>{METHOD[sale.payment_method] || sale.payment_method}</b>{sale.payment_ref ? ` (${sale.payment_ref})` : ''}</div>
          <div>Received: {money(sale.received_amount)}</div>
          <div>Change: {money(sale.change_amount)}</div>
          <div style={{ marginTop: '3mm' }}>Thank you! Get well soon.</div>
        </div>
        <div style={{ minWidth: '45%' }}>
          <Row l="Subtotal" r={money(sale.subtotal)} />
          {itemDisc > 0 && <Row l="Item discounts" r={`-${money(itemDisc)}`} />}
          {billDisc > 0 && <Row l={`Bill discount (${Number(sale.bill_discount_percent)}%)`} r={`-${money(billDisc)}`} />}
          <Row l="TOTAL" r={`Rs. ${money(sale.total)}`} bold />
        </div>
      </div>
    </div>
  )
}

// onVoid දුන්නොත් "Void" බොත්තම පෙනෙනවා
export default function Receipt({ sale, onClose, onVoid, onReturn }) {
  const [settings, setSettings] = useState(loadSettings)
  const profile = resolveProfile(settings)
  const wide = isWide(profile)

  const update = (patch) => {
    const next = { ...settings, ...patch }
    setSettings(next)
    saveSettings(next)
  }

  const body = wide
    ? <WideBody sale={sale} fs={profile.fontSize} />
    : <NarrowBody sale={sale} fs={profile.fontSize} />

  return (
    <>
      <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
        <div className={`bg-slate-100 rounded-2xl w-full max-h-[94vh] flex flex-col ${wide ? 'max-w-3xl' : 'max-w-sm'}`}>
          <div className="flex items-center justify-between p-3 border-b bg-white rounded-t-2xl">
            <div className="font-bold">{sale.invoice_no}</div>
            <button onClick={onClose}><X /></button>
          </div>

          <PrintSettings settings={settings} onChange={update} />

          <div className="p-4 overflow-y-auto">
            <div className="bg-white shadow rounded p-3 mx-auto"
                 style={{ width: `${profile.contentWidth}mm`, minHeight: profile.kind === 'page' ? `${profile.height - 2 * profile.margin}mm` : undefined }}>
              {body}
            </div>
          </div>

          <div className="flex gap-2 p-3 border-t bg-white rounded-b-2xl">
            <button onClick={() => window.print()}
              className="flex-1 flex items-center justify-center gap-2 bg-[#08A65A] hover:bg-[#067A43] text-white rounded-xl py-2.5 font-semibold">
              <Printer size={18} /> Print
            </button>
            {onVoid && sale.status === 'completed' && (
              <button onClick={() => onVoid(sale)}
                className="flex items-center gap-2 border border-red-300 text-red-600 rounded-xl px-4 font-semibold">
                <Ban size={16} /> Void
              </button>
            )}
                        {onReturn && sale.status === 'completed' && (
              <button onClick={() => onReturn(sale)}
                className="flex items-center gap-2 border rounded-xl px-4 font-semibold text-slate-700">
                Return
              </button>
            )}
            <button onClick={onClose} className="border rounded-xl px-4">Close</button>
          </div>
        </div>
      </div>

      {/* Print කරද්දී පෙනෙන්නේ මේක විතරයි; page size එක මෙතනින්ම set වෙනවා */}
      {createPortal(
        <div id="receipt-print">
          <style>{printCss(profile)}</style>
          {body}
        </div>,
        document.body
      )}
    </>
  )
}