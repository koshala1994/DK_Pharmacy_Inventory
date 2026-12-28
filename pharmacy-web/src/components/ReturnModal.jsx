import { useState } from 'react'
import { X } from 'lucide-react'
import api from '../api/client'

const money = (n) => 'Rs. ' + Number(n || 0).toFixed(2)

export default function ReturnModal({ sale, onClose, onDone }) {
  const [qty, setQty] = useState({})
  const [reason, setReason] = useState('')
  const [restock, setRestock] = useState(true)
  const [method, setMethod] = useState(
    sale.customer_id ? 'account' : sale.payment_method === 'credit' ? 'cash' : sale.payment_method
  )
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const pct = Number(sale.bill_discount_percent) || 0
  const left = (i) => i.qty - (i.returned_qty || 0)
  // server එකේ ගණනටම සමානයි (item discount + bill discount අඩු කරලා)
  const refundOf = (i, n) => Math.round((Number(i.line_total) / i.qty) * n * (1 - pct / 100) * 100) / 100
  const total = sale.items.reduce((a, i) => a + refundOf(i, Number(qty[i.id]) || 0), 0)

  const setItemQty = (i, v) =>
    setQty({ ...qty, [i.id]: Math.min(Math.max(0, Number(v) || 0), left(i)) })

  async function submit() {
    setErr('')
    const items = sale.items.filter((i) => Number(qty[i.id]) > 0)
      .map((i) => ({ sale_item_id: i.id, qty: Number(qty[i.id]) }))
    if (!items.length) return setErr('Return කරන්න item එකක් තෝරන්න.')
    if (!reason.trim()) return setErr('Return කරන හේතුව දාන්න.')

    setBusy(true)
    try {
      const { data } = await api.post(`/sales/${sale.id}/return`, { items, reason, restock, refund_method: method })
      onDone(data)
    } catch (ex) {
      const e2 = ex.response?.data?.errors
      setErr(e2 ? Object.values(e2).flat().join(' ') : ex.response?.data?.message || 'Return කරන්න බැරි වුණා.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black/50 z-[70] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between p-4 border-b sticky top-0 bg-white">
          <h3 className="font-bold text-lg">Return items · {sale.invoice_no}</h3>
          <button onClick={onClose}><X /></button>
        </div>

        <div className="p-4 space-y-4 text-sm">
          <table className="w-full">
            <thead className="bg-slate-50 text-slate-600">
              <tr>{['Item', 'Sold', 'Returned', 'Return qty', 'Refund'].map((h) => (
                <th key={h} className="text-left p-2 font-semibold">{h}</th>))}</tr>
            </thead>
            <tbody>
              {sale.items.map((i) => (
                <tr key={i.id} className="border-t">
                  <td className="p-2">
                    <div className="font-medium">{i.product_name} {i.strength}</div>
                    <div className="text-xs text-slate-500">Batch {i.batch_no}</div>
                  </td>
                  <td className="p-2">{i.qty}</td>
                  <td className="p-2">{i.returned_qty || 0}</td>
                  <td className="p-2">
                    <input type="number" min="0" max={left(i)} disabled={left(i) === 0}
                           value={qty[i.id] ?? ''} placeholder="0"
                           onChange={(e) => setItemQty(i, e.target.value)}
                           className="w-20 border rounded-lg p-1.5 disabled:bg-slate-100" />
                    <div className="text-[11px] text-slate-400">max {left(i)}</div>
                  </td>
                  <td className="p-2">{money(refundOf(i, Number(qty[i.id]) || 0))}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="grid md:grid-cols-2 gap-3">
            <label className="block">Return හේතුව *
              <input value={reason} onChange={(e) => setReason(e.target.value)}
                     className="w-full border rounded-lg p-2 mt-1" placeholder="e.g. Wrong item, doctor changed..." />
            </label>
            <label className="block">Refund method
              <select value={method} onChange={(e) => setMethod(e.target.value)} className="w-full border rounded-lg p-2 mt-1">
                <option value="cash">Cash</option>
                <option value="card">Card</option>
                <option value="bank">Bank</option>
                <option value="other">Other</option>
                  {sale.customer_id && 
                  <option value="account">Customer account (හිඟය අඩු කරන්න)</option>}
              </select>
            </label>
          </div>

          <label className="flex items-start gap-2 cursor-pointer bg-slate-50 rounded-lg p-3">
            <input type="checkbox" checked={restock} onChange={(e) => setRestock(e.target.checked)} className="mt-1" />
            <span>
              Items stock එකට ආපහු එකතු කරන්න (Restock).
              <span className="block text-xs text-slate-500">
                විවෘත කරපු / හානි වුණ / ආපහු විකුණන්න බැරි ඒවා නම් tick එක අයින් කරන්න.
              </span>
            </span>
          </label>

          {err && <div className="bg-red-50 text-red-700 rounded-lg p-2">{err}</div>}

          <div className="flex items-center justify-between border-t pt-3">
            <div className="text-lg">Total refund: <b>{money(total)}</b></div>
            <div className="flex gap-2">
              <button onClick={onClose} className="px-4 py-2">Cancel</button>
              <button onClick={submit} disabled={busy}
                className="bg-blue-700 hover:bg-blue-800 disabled:bg-slate-300 text-white rounded-lg px-5 py-2 font-semibold">
                {busy ? 'Saving...' : 'Confirm return'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}